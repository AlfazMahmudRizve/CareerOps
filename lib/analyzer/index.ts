import { analyzeLegacy, type LegacyInput, type LegacyResult } from './legacy';
import { analyzeWithNim, type NimInput, type NimResult } from './nim';
import { outOfScopeResponse } from '../guardrail';
import { consumeGlobalLlmBudget } from '../ratelimit';

export type AnalyzerEngineMeta = {
  engine: 'deterministic' | 'nim' | 'legacy';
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

export type AnalyzeInput = (LegacyInput | NimInput) & {
  forceDeterministic?: boolean;
};
export type { LegacyResult, NimResult };
export type AnalyzerBackend = 'deterministic' | 'legacy' | 'nim';

const DEFAULT_BACKEND: AnalyzerBackend = 'deterministic';

export async function analyze(input: AnalyzeInput): Promise<AnalyzerResult> {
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

  const raw = (process.env.ANALYZER_BACKEND ?? DEFAULT_BACKEND).toLowerCase();
  const backend: AnalyzerBackend = raw === 'nim' ? 'nim' : 'deterministic';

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
