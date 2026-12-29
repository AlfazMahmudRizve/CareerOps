import { analyzeLegacy, type LegacyInput, type LegacyResult } from './legacy';
import { analyzeWithNim, type NimInput, type NimResult } from './nim';
import {
  analyzeWithGroq,
  type GroqAnalyzeInput,
  type GroqAnalyzeResult,
} from './groq';
import { outOfScopeResponse } from '../guardrail';
import { consumeGlobalLlmBudget } from '../ratelimit';

export type AnalyzerEngineMeta = {
  engine: 'deterministic' | 'groq' | 'nim' | 'legacy';
  degraded: boolean;
  fallbackReason?: string;
  truncated?: boolean;
};

export type AnalyzerResult = {
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
  fix: string;
  rewriteBullets?: string[];
  meta?: AnalyzerEngineMeta;
};

export type AnalyzeInput = (LegacyInput | NimInput | GroqAnalyzeInput) & {
  forceDeterministic?: boolean;
};
export type { LegacyResult, NimResult, GroqAnalyzeResult };
export type AnalyzerBackend = 'deterministic' | 'groq' | 'legacy' | 'nim';

const DEFAULT_BACKEND: AnalyzerBackend = 'deterministic';

export async function analyze(input: AnalyzeInput): Promise<AnalyzerResult> {
  // Embedded checker routes (/embed/* and allowlisted embed origins) always run
  // strictly deterministic with zero third-party AI calls.
  if (input.forceDeterministic) {
    const deterministic = await analyzeLegacy(input);
    return {
      ...deterministic,
      meta: {
        engine: 'deterministic',
        degraded: false,
      },
    };
  }

  const raw = (process.env.ANALYZER_BACKEND ?? DEFAULT_BACKEND).toLowerCase().trim();
  const hasGroqKey = Boolean(process.env.GROQ_API_KEY?.trim());
  const backend: AnalyzerBackend =
    raw === 'groq' || (raw === 'nim' && hasGroqKey)
      ? 'groq'
      : raw === 'nim'
        ? 'nim'
        : 'deterministic';

  if (backend === 'groq') {
    const budget = await consumeGlobalLlmBudget();
    if (!budget.allowed) {
      const legacy = await analyzeLegacy(input);
      return {
        ...legacy,
        meta: {
          engine: 'legacy',
          degraded: true,
          fallbackReason:
            'Daily AI analysis quota reached; ran calibrated deterministic ATS engine.',
        },
      };
    }

    try {
      return await analyzeWithGroq(input);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith('GUARDRAIL_BLOCKED')) {
        console.warn('[analyzer] guardrail blocked input:', msg);
        return outOfScopeResponse();
      }
      console.warn('[analyzer] groq failed, falling back to deterministic engine:', msg);
      const legacy = await analyzeLegacy(input);
      return {
        ...legacy,
        meta: {
          engine: 'legacy',
          degraded: true,
          fallbackReason:
            'AI analyzer temporarily unavailable; ran calibrated deterministic ATS engine.',
        },
      };
    }
  }

  if (backend === 'nim') {
    const budget = await consumeGlobalLlmBudget();
    if (!budget.allowed) {
      const legacy = await analyzeLegacy(input);
      return {
        ...legacy,
        meta: {
          engine: 'legacy',
          degraded: true,
          fallbackReason:
            'Daily AI analysis quota reached; ran calibrated deterministic ATS engine.',
        },
      };
    }

    try {
      return await analyzeWithNim(input);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith('GUARDRAIL_BLOCKED')) {
        console.warn('[analyzer] guardrail blocked input:', msg);
        return outOfScopeResponse();
      }
      console.warn('[analyzer] nim failed, falling back to deterministic engine:', msg);
      const legacy = await analyzeLegacy(input);
      return {
        ...legacy,
        meta: {
          engine: 'legacy',
          degraded: true,
          fallbackReason:
            'AI analyzer temporarily unavailable; ran calibrated deterministic ATS engine.',
        },
      };
    }
  }

  return analyzeLegacy(input);
}
