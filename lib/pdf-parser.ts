/**
 * Client-side PDF Upload & Extraction Helper
 *
 * Calls POST /api/parse-pdf (layout-aware @firecrawl/pdf-inspector + pdf-parse fallback)
 * with explicit AbortSignal support and surfaces actionable 413/415/422 errors
 * (such as image-only scanned PDFs) cleanly to the UI.
 */

const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function parsePdfFile(
  file: File,
  signal?: AbortSignal,
): Promise<string> {
  if (!file) {
    throw new Error('No PDF file selected.');
  }
  if (file.size === 0) {
    throw new Error('The selected PDF file is empty.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF exceeds the 5 MB limit. Please upload a smaller resume.');
  }
  const nameLower = file.name.toLowerCase();
  if (!nameLower.endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error('Please upload a valid .pdf file.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/parse-pdf', {
    method: 'POST',
    body: formData,
    signal,
  });

  let payload: { text?: string; error?: string } | null = null;
  try {
    payload = (await response.json()) as { text?: string; error?: string };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error(
        'The resume checker service is temporarily unavailable. Please try again in a moment.',
      );
    }
    throw new Error(
      payload?.error || `Failed to parse PDF (HTTP ${response.status}).`,
    );
  }

  const text = payload?.text?.trim() || '';
  if (text.length < 15) {
    throw new Error(
      'Could not extract enough text from this PDF. Please verify it contains selectable text (not an image-only scan).',
    );
  }

  return text;
}
