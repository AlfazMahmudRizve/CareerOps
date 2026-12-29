import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { tailor } from '@/lib/tailor';
import { GuardrailError } from '@/lib/guardrail';
import {
  enforceJsonContentType,
  getTrustedClientIp,
  isEmbedContext,
  verifyAllowedOrigin,
} from '@/lib/http';
import { enforceRateLimit } from '@/lib/ratelimit';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const TailorBodySchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(20, 'Resume text is too short to tailor.')
    .max(20_000, 'Resume text exceeds 20,000 characters.'),
  jdText: z
    .string()
    .trim()
    .min(20, 'Job description is too short to tailor.')
    .max(20_000, 'Job description exceeds 20,000 characters.'),
  missingKeywords: z
    .array(z.string().trim().min(1).max(60))
    .max(50)
    .optional(),
});

export async function POST(req: NextRequest) {
  if (isEmbedContext(req)) {
    return NextResponse.json(
      { error: 'Tailoring is disabled in embedded checker mode.' },
      { status: 403 },
    );
  }

  const originErr = verifyAllowedOrigin(req);
  if (originErr) return originErr;

  const ctErr = enforceJsonContentType(req);
  if (ctErr) return ctErr;

  const ip = getTrustedClientIp(req);
  const limit = await enforceRateLimit(ip, 'tailor');
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Tailor rate limit reached. Please wait a minute before trying again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec ?? 15) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = TailorBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid input.' },
      { status: 400 },
    );
  }

  // Optional BYOK Groq API key passed strictly via header (never logged or stored)
  const rawByok = req.headers.get('x-groq-api-key')?.trim();
  const userGroqApiKey =
    rawByok && /^gsk_[A-Za-z0-9_-]{20,200}$/.test(rawByok) ? rawByok : undefined;

  try {
    const result = await tailor({
      resumeText: parsed.data.resumeText,
      jdText: parsed.data.jdText,
      missingKeywords: parsed.data.missingKeywords,
      userGroqApiKey,
      signal: req.signal,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GuardrailError || (err instanceof Error && err.message.startsWith('GUARDRAIL_BLOCKED'))) {
      const cleanMsg = err.message.replace(/^GUARDRAIL_BLOCKED:\s*/i, '');
      return NextResponse.json(
        { error: cleanMsg || 'Please provide a valid resume and job description.' },
        { status: 422 },
      );
    }
    const msg = err instanceof Error ? err.message : 'Tailoring failed';
    if (userGroqApiKey && msg.startsWith('Your Groq API key')) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error('[api/tailor] tailor failed:', msg);
    return NextResponse.json(
      { error: 'AI resume tailoring failed. Please try again shortly.' },
      { status: 500 },
    );
  }
}
