import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { analyze } from '@/lib/analyzer';
import {
  enforceJsonContentType,
  getTrustedClientIp,
  isEmbedContext,
  verifyAllowedOrigin,
} from '@/lib/http';
import { enforceRateLimit } from '@/lib/ratelimit';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const AnalyzeBodySchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(10, 'Resume text must be at least 10 characters.')
    .max(20_000, 'Resume text exceeds 20,000 characters.'),
  jdText: z
    .string()
    .trim()
    .min(10, 'Job description must be at least 10 characters.')
    .max(20_000, 'Job description exceeds 20,000 characters.'),
  mode: z.enum(['deterministic', 'auto']).optional(),
});

export async function POST(req: NextRequest) {
  const originErr = verifyAllowedOrigin(req);
  if (originErr) return originErr;

  const ctErr = enforceJsonContentType(req);
  if (ctErr) return ctErr;

  const ip = getTrustedClientIp(req);
  const limit = await enforceRateLimit(ip, 'analyze');
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a moment before scanning again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec ?? 5) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = AnalyzeBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid input.' },
      { status: 400 },
    );
  }

  const forceDeterministic =
    parsed.data.mode === 'deterministic' || isEmbedContext(req);

  try {
    const result = await analyze({
      resumeText: parsed.data.resumeText,
      jdText: parsed.data.jdText,
      signal: req.signal,
      forceDeterministic,
    });
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown error';
    console.error('[api/analyze] analyze failed:', msg);
    return NextResponse.json(
      { error: 'Resume analysis failed. Please try again.' },
      { status: 500 },
    );
  }
}
