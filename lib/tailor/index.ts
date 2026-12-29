import { tailorTopGradeLegacy } from './top-grade';
import { tailorWithNim } from './nim';
import { tailorWithGroq } from './groq';
import { GuardrailError } from '../guardrail';
import { consumeGlobalLlmBudget } from '../ratelimit';
import type { TailorInput, TailorEngineMeta, TopGradeTailoredPayload } from './types';

export type { TailorInput, TailorEngineMeta, TopGradeTailoredPayload };
export type TailoredResumePayload = TopGradeTailoredPayload;
export type TailorBackend = 'legacy' | 'nim' | 'groq';

/**
 * Dispatcher for the AI resume tailor engine.
 * - Rejects guardrail-blocked inputs (rethrows GuardrailError for HTTP 422).
 * - Enforces global daily LLM budget (bypassed when caller provides a BYOK Groq key).
 * - Prioritizes Groq LPU -> NVIDIA NIM -> lossless structured fallback with explicit `meta.degraded: true`.
 */
export async function tailor(input: TailorInput): Promise<TopGradeTailoredPayload> {
  const isByok = Boolean(input.userGroqApiKey?.trim());
  const raw = (process.env.ANALYZER_BACKEND ?? '').toLowerCase();
  const hasGroq = isByok || Boolean(process.env.GROQ_API_KEY) || raw === 'groq';
  const hasNim = !isByok && (Boolean(process.env.NVIDIA_NIM_API_KEY) || raw === 'nim');

  if (!isByok && (hasGroq || hasNim)) {
    const budget = await consumeGlobalLlmBudget();
    if (!budget.allowed) {
      const fallback = await tailorTopGradeLegacy(input);
      return {
        ...fallback,
        meta: {
          engine: 'legacy',
          degraded: true,
          fallbackReason:
            'Daily shared AI tailoring quota reached. Paste your own free Groq API key for unlimited STAR tailoring, or edit your structured draft directly.',
        },
      };
    }
  }

  let lastReason = 'No AI backend configured.';

  // 1. Try Groq LPU (sub-second fast inference)
  if (hasGroq) {
    try {
      return await tailorWithGroq(input);
    } catch (err) {
      if (err instanceof GuardrailError || (err instanceof Error && err.message.startsWith('GUARDRAIL_BLOCKED'))) {
        throw err;
      }
      lastReason = err instanceof Error ? err.message : String(err);
      console.warn('[tailor] groq failed:', lastReason);
      // If user explicitly supplied a BYOK key and it failed, surface the error clearly instead of masking it
      if (isByok) {
        throw new Error(`Your Groq API key request failed: ${lastReason}`);
      }
    }
  }

  // 2. Try NVIDIA NIM
  if (hasNim) {
    try {
      return await tailorWithNim(input);
    } catch (err) {
      if (err instanceof GuardrailError || (err instanceof Error && err.message.startsWith('GUARDRAIL_BLOCKED'))) {
        throw err;
      }
      lastReason = err instanceof Error ? err.message : String(err);
      console.warn('[tailor] nim failed:', lastReason);
    }
  }

  // 3. Lossless structured fallback (never fabricates keywords or scores)
  const fallback = await tailorTopGradeLegacy(input);
  return {
    ...fallback,
    meta: {
      engine: 'legacy',
      degraded: true,
      fallbackReason: `AI tailoring temporarily unavailable (${lastReason}). Returned lossless structured draft.`,
    },
  };
}

export { tailorTopGradeLegacy, tailorWithNim, tailorWithGroq };
