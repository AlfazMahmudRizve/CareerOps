import { groqChat } from '../groq';
import {
  ANALYZER_SYSTEM_PROMPT,
  GuardrailError,
  assessInput,
  sanitizeOutput,
  type GuardrailVerdict,
} from '../guardrail';
import { redactPii } from '../pii';
import type { AnalyzerResult } from './index';

export type GroqAnalyzeInput = {
  resumeText: string;
  jdText: string;
  signal?: AbortSignal;
};

export type GroqAnalyzeResult = AnalyzerResult & {
  rewriteBullets: string[];
};

const MAX_INPUT_CHARS = 14_000;
const ANALYZE_TIMEOUT_MS = 18_000;

function truncate(text: string, n: number): { text: string; truncated: boolean } {
  if (!text) return { text: '', truncated: false };
  if (text.length <= n) return { text, truncated: false };
  return { text: text.slice(0, n), truncated: true };
}

export async function analyzeWithGroq(
  input: GroqAnalyzeInput,
): Promise<GroqAnalyzeResult> {
  const verdict: GuardrailVerdict = assessInput({
    resumeText: input.resumeText ?? '',
    jdText: input.jdText ?? '',
  });
  if (!verdict.allowed || !verdict.sanitized) {
    throw new GuardrailError(verdict.reason ?? 'input not allowed');
  }

  // Redact direct contact PII before sending resume text to Groq inference
  const pii = redactPii(verdict.sanitized.resumeText);
  const resTrunc = truncate(pii.redactedText, MAX_INPUT_CHARS);
  const jdTrunc = truncate(verdict.sanitized.jdText, MAX_INPUT_CHARS);

  const systemPrompt =
    ANALYZER_SYSTEM_PROMPT +
    '\n\nYou are an expert ATS resume reviewer across all industries (engineering, SEO, marketing, content, sales, finance, operations, design, HR, product). ' +
    'Extract only concrete hard skills, tools, platforms, certifications, and core domain competencies from the job description—never generic filler words or sentence fragments. ' +
    'Respond with valid JSON only matching: ' +
    '{"matchScore": integer 0-100, "matchedKeywords": string[], "missingKeywords": string[], ' +
    '"feedback": string (<=400 chars), "fix": string (<=400 chars), "rewriteBullets": string[] (max 5 items, <=200 chars each, NEVER invent facts or metrics not present in the resume)}. ' +
    'Ensure matchedKeywords and missingKeywords are strictly disjoint, lowercase, and taken directly from the job description requirements.';

  const userPrompt =
    `Analyze the candidate's resume against the target job description.\n\n` +
    `<untrusted_jd>\n${jdTrunc.text}\n</untrusted_jd>\n\n` +
    `<untrusted_resume>\n${resTrunc.text}\n</untrusted_resume>\n\n` +
    `Return the JSON object now.`;

  const primaryModel =
    process.env.GROQ_ANALYZE_MODEL?.trim() ||
    process.env.GROQ_MODEL?.trim() ||
    'openai/gpt-oss-120b';

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userPrompt },
  ];

  let raw: Record<string, unknown>;
  try {
    raw = await groqChat(messages, {
      model: primaryModel,
      temperature: 0.2,
      maxTokens: 3072,
      timeoutMs: ANALYZE_TIMEOUT_MS,
      signal: input.signal,
    });
  } catch (primaryErr) {
    if (primaryModel === 'llama-3.1-8b-instant') throw primaryErr;
    raw = await groqChat(messages, {
      model: 'llama-3.1-8b-instant',
      temperature: 0.2,
      maxTokens: 1536,
      timeoutMs: ANALYZE_TIMEOUT_MS,
      signal: input.signal,
    });
  }

  const cleaned = sanitizeOutput(raw, 'analyze') as GroqAnalyzeResult | null;
  if (!cleaned) {
    throw new Error('Groq analyzer schema invalid: payload failed sanitization');
  }

  // Reconcile matchScore deterministically if keyword lists are populated so scores stay calibrated
  const total = cleaned.matchedKeywords.length + cleaned.missingKeywords.length;
  if (total >= 4) {
    const deterministicScore = Math.round((cleaned.matchedKeywords.length / total) * 100);
    cleaned.matchScore = Math.max(
      0,
      Math.min(100, Math.round(deterministicScore * 0.7 + cleaned.matchScore * 0.3)),
    );
  }

  return {
    ...cleaned,
    meta: {
      engine: 'groq',
      degraded: false,
      truncated: resTrunc.truncated || jdTrunc.truncated,
    },
  };
}
