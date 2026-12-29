import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse';
import { getTrustedClientIp, verifyAllowedOrigin } from '@/lib/http';
import { enforceRateLimit } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB hard cap
const MAX_PDF_PAGES = 20; // 20-page hard cap
const MAX_EXTRACTED_CHARS = 100_000; // Decompression-bomb extracted-text safety cap
const PDF_MAGIC = '%PDF-';

type PdfInspectorResult = {
  pdfType?: string;
  markdown?: string;
  pageCount?: number;
  totalPages?: number;
  pages?: unknown[];
  pagesNeedingOcr?: number[];
  pagesWithColumns?: number[];
};

type PdfInspectorModule = {
  processPdf?: (buffer: Buffer) => PdfInspectorResult;
  extractText?: (buffer: Buffer) => string;
};

async function loadPdfInspector(): Promise<PdfInspectorModule | null> {
  try {
    const mod = (await import('@firecrawl/pdf-inspector')) as unknown as PdfInspectorModule & {
      default?: PdfInspectorModule;
    };
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

function estimateRawPageCount(buffer: Buffer): number {
  const raw = buffer.toString('latin1');
  const matches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

export async function POST(req: NextRequest) {
  const originErr = verifyAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getTrustedClientIp(req);
  const limit = await enforceRateLimit(ip, 'parse-pdf');
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many upload requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec ?? 5) } },
    );
  }

  try {
    const contentType = (req.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Request must use multipart/form-data with a PDF file.' },
        { status: 415 },
      );
    }

    const formData = await req.formData();
    const entry = formData.get('file');

    if (!(entry instanceof File)) {
      return NextResponse.json({ error: 'No PDF file uploaded.' }, { status: 400 });
    }

    if (entry.size === 0) {
      return NextResponse.json({ error: 'Uploaded file is empty.' }, { status: 400 });
    }

    if (entry.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: 'PDF file exceeds the 5 MB size limit.' },
        { status: 413 },
      );
    }

    const nameLower = entry.name.toLowerCase();
    const mimeLower = (entry.type || '').toLowerCase();
    if (!nameLower.endsWith('.pdf') && mimeLower !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only .pdf files are supported.' },
        { status: 415 },
      );
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Verify authentic PDF header magic bytes before invoking any native/JS parser
    if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== PDF_MAGIC) {
      return NextResponse.json(
        { error: 'Invalid PDF file header. Please upload a valid PDF document.' },
        { status: 400 },
      );
    }

    // Fast pre-parse page count guard
    const roughPages = estimateRawPageCount(buffer);
    if (roughPages > MAX_PDF_PAGES) {
      return NextResponse.json(
        { error: `PDF exceeds the ${MAX_PDF_PAGES}-page limit. Please upload a shorter resume.` },
        { status: 413 },
      );
    }

    let extractedText = '';
    let detectedScanned = false;
    let parserUsed: 'pdf-inspector' | 'pdf-parse' = 'pdf-parse';
    let hasMultiColumn = false;

    // 1. Primary Strategy: Layout-aware Rust @firecrawl/pdf-inspector (preserves 2-column reading order & detects scans)
    const inspector = await loadPdfInspector();
    if (inspector?.processPdf) {
      try {
        const res = inspector.processPdf(buffer);
        if (res) {
          const inspectorPages =
            res.pageCount ?? res.totalPages ?? (Array.isArray(res.pages) ? res.pages.length : 0);
          if (inspectorPages > MAX_PDF_PAGES) {
            return NextResponse.json(
              {
                error: `PDF exceeds the ${MAX_PDF_PAGES}-page limit. Please upload a shorter resume.`,
              },
              { status: 413 },
            );
          }

          hasMultiColumn = Boolean(res.pagesWithColumns && res.pagesWithColumns.length > 0);
          if (res.pdfType === 'Scanned' || res.pdfType === 'ImageBased') {
            detectedScanned = true;
          }
          const md = typeof res.markdown === 'string' ? res.markdown.trim() : '';
          if (md.length >= 25) {
            extractedText = md;
            parserUsed = 'pdf-inspector';
          } else if (typeof inspector.extractText === 'function') {
            const rawTxt = inspector.extractText(buffer)?.trim() || '';
            if (rawTxt.length >= 25) {
              extractedText = rawTxt;
              parserUsed = 'pdf-inspector';
            }
          }
        }
      } catch (err) {
        console.warn(
          '[parse-pdf] pdf-inspector fallback triggered:',
          err instanceof Error ? err.message : 'parser error',
        );
      }
    }

    // 2. Secondary Strategy: pdf-parse (pure JS fallback) with strict page cap
    if (!extractedText) {
      try {
        const data = await pdfParse(buffer, { max: MAX_PDF_PAGES });
        if (typeof data?.numpages === 'number' && data.numpages > MAX_PDF_PAGES) {
          return NextResponse.json(
            {
              error: `PDF exceeds the ${MAX_PDF_PAGES}-page limit. Please upload a shorter resume.`,
            },
            { status: 413 },
          );
        }
        const text = data?.text?.trim() || '';
        if (text.length >= 25) {
          extractedText = text;
          parserUsed = 'pdf-parse';
        }
      } catch (err) {
        console.warn(
          '[parse-pdf] pdf-parse error:',
          err instanceof Error ? err.message : 'parser error',
        );
      }
    }

    if (extractedText.length > MAX_EXTRACTED_CHARS) {
      return NextResponse.json(
        {
          error:
            'Extracted PDF text exceeds the 100,000-character safety limit. Please upload a standard resume PDF.',
        },
        { status: 413 },
      );
    }

    if (!extractedText) {
      const msg = detectedScanned
        ? 'This PDF appears to be an image-only scan with no selectable text layer. Export your resume as a text-based PDF (from Google Docs, Word, or LaTeX) so ATS scanners can read it.'
        : 'Could not extract readable text from this PDF. It may be image-only, password-protected, or corrupted.';
      return NextResponse.json({ error: msg, scanned: detectedScanned }, { status: 422 });
    }

    return NextResponse.json({
      text: extractedText,
      meta: {
        parser: parserUsed,
        hasMultiColumn,
        charCount: extractedText.length,
      },
    });
  } catch (err) {
    console.error(
      '[parse-pdf] unexpected error:',
      err instanceof Error ? err.message : 'unknown error',
    );
    return NextResponse.json(
      { error: 'Failed to process PDF. Please try another file.' },
      { status: 500 },
    );
  }
}
