import { nim } from '../nim';
import {
  ANALYZER_SYSTEM_PROMPT,
  GuardrailError,
  assessInput,
  sanitizeOutput,
  type GuardrailVerdict,
} from '../guardrail';
import { redactPii } from '../pii';
import type { AnalyzerResult } from './index';

export type NimInput = {
  resumeText: string;
  jdText: string;
  signal?: AbortSignal;
};

export type NimResult = AnalyzerResult & {
  rewriteBullets: string[];
};

const MAX_INPUT_CHARS = 14_000;
const STAGE_TIMEOUT_MS = 16_000;

function truncate(text: string, n: number): { text: string; truncated: boolean } {
  if (!text) return { text: '', truncated: false };
  if (text.length <= n) return { text, truncated: false };
  return { text: text.slice(0, n), truncated: true };
}

async function extractKeywords(jdText: string, signal?: AbortSignal): Promise<string[]> {
  const userPrompt =
    `Extract the most important hard-skill, tool, and core responsibility keywords from the job description below (max 40 keywords).\n\n` +
    `<untrusted_jd>\n${jdText}\n</untrusted_jd>`;

  const systemPrompt =
    ANALYZER_SYSTEM_PROMPT +
    '\n\nOutput a single JSON object with one field: "keywords" (array of normalized lowercase strings, no duplicates, no stopwords).';

  const raw = await nim.chat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    {
      temperature: 0.2,
      topP: 0.7,
      maxTokens: 1024,
      timeoutMs: STAGE_TIMEOUT_MS,
      signal,
    },
  );

  const arr = (raw as { keywords?: unknown }).keywords;
  if (!Array.isArray(arr) || !arr.every((x) => typeof x === 'string')) {
    throw new Error('NIM schema invalid: extractKeywords payload malformed');
  }

  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr as string[]) {
    const k = item.toLowerCase().trim();
    if (k && k.length <= 60 && !seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
    if (out.length >= 40) break;
  }
  return out;
}

async function scoreAndAdvise(
  resumeText: string,
  jdText: string,
  jdKeywords: string[],
  signal?: AbortSignal,
): Promise<NimResult> {
  const systemPrompt =
    ANALYZER_SYSTEM_PROMPT +
    '\n\nYou are an expert ATS resume reviewer. Respond with valid JSON only matching: ' +
    '{"matchScore": integer 0-100, "matchedKeywords": string[], "missingKeywords": string[], ' +
    '"feedback": string (<=400 chars), "fix": string (<=400 chars), "rewriteBullets": string[] (max 5 items, <=200 chars each, NEVER invent metrics not present in the resume)}. ' +
    'Ensure matchedKeywords and missingKeywords are strictly disjoint.';

  const userPrompt =
    `Score the candidate's resume against the job description keywords.\n\n` +
    `TARGET KEYWORDS:\n${JSON.stringify(jdKeywords)}\n\n` +
    `<untrusted_jd>\n${jdText}\n</untrusted_jd>\n\n` +
    `<untrusted_resume>\n${resumeText}\n</untrusted_resume>\n\n` +
    `Return the JSON object now.`;

  const raw = await nim.chat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    {
      temperature: 0.2,
      topP: 0.7,
      maxTokens: 1536,
      timeoutMs: STAGE_TIMEOUT_MS,
      signal,
    },
  );

  const cleaned = sanitizeOutput(raw, 'analyze') as NimResult | null;
  if (!cleaned) {
    throw new Error('NIM schema invalid: scoreAndAdvise failed sanitization');
  }

  // Reconcile matchScore deterministically if keyword lists are populated and LLM drifted wildly
  const total = cleaned.matchedKeywords.length + cleaned.missingKeywords.length;
  if (total >= 4) {
    const deterministicScore = Math.round((cleaned.matchedKeywords.length / total) * 100);
    // Blend 70% deterministic keyword coverage + 30% semantic LLM judgment to keep scores calibrated
    cleaned.matchScore = Math.max(
      0,
      Math.min(100, Math.round(deterministicScore * 0.7 + cleaned.matchScore * 0.3)),
    );
  }

  return cleaned;
}

export async function analyzeWithNim(input: NimInput): Promise<NimResult> {
  const verdict: GuardrailVerdict = assessInput({
    resumeText: input.resumeText ?? '',
    jdText: input.jdText ?? '',
  });
  if (!verdict.allowed || !verdict.sanitized) {
    throw new GuardrailError(verdict.reason ?? 'input not allowed');
  }

  // Redact direct PII before sending resume text to third-party NIM inference
  const pii = redactPii(verdict.sanitized.resumeText);
  const resTrunc = truncate(pii.redactedText, MAX_INPUT_CHARS);
  const jdTrunc = truncate(verdict.sanitized.jdText, MAX_INPUT_CHARS);

  const jdKeywords = await extractKeywords(jdTrunc.text, input.signal);
  const result = await scoreAndAdvise(resTrunc.text, jdTrunc.text, jdKeywords, input.signal);

  return {
    ...result,
    meta: {
      engine: 'nim',
      degraded: false,
      truncated: resTrunc.truncated || jdTrunc.truncated,
    },
  };
}
