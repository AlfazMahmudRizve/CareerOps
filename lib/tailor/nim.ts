import { nim } from '../nim';
import {
  GuardrailError,
  assessInput,
  sanitizeMissingKeywords,
} from '../guardrail';
import { redactPii, rehydratePii } from '../pii';
import { buildTailorPrompts } from './groq';
import { validateTailorPayload } from './schema';
import { verifyTailoredFacts } from './verify';
import type { TailorInput, TopGradeTailoredPayload } from './types';

const MAX_INPUT_CHARS = 14_000;

function truncate(text: string, n: number): { text: string; truncated: boolean } {
  if (!text) return { text: '', truncated: false };
  if (text.length <= n) return { text, truncated: false };
  return { text: text.slice(0, n), truncated: true };
}

export async function tailorWithNim(input: TailorInput): Promise<TopGradeTailoredPayload> {
  const verdict = assessInput({
    resumeText: input.resumeText ?? '',
    jdText: input.jdText ?? '',
  });
  if (!verdict.allowed || !verdict.sanitized) {
    throw new GuardrailError(verdict.reason ?? 'input not allowed');
  }

  const kwCheck = sanitizeMissingKeywords(input.missingKeywords);
  if (kwCheck.blocked) {
    throw new GuardrailError('Missing keywords contain disallowed instructions.');
  }

  const pii = redactPii(verdict.sanitized.resumeText);
  const resTrunc = truncate(pii.redactedText, MAX_INPUT_CHARS);
  const jdTrunc = truncate(verdict.sanitized.jdText, MAX_INPUT_CHARS);

  const { systemPrompt, userPrompt } = buildTailorPrompts(
    resTrunc.text,
    jdTrunc.text,
    kwCheck.keywords,
  );

  const raw = await nim.chat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    {
      model:
        process.env.NVIDIA_NIM_TAILOR_MODEL ||
        process.env.NVIDIA_NIM_MODEL ||
        'meta/llama-3.3-70b-instruct',
      temperature: 0.2,
      topP: 0.7,
      maxTokens: 3072,
      timeoutMs: 18_000,
      signal: input.signal,
    },
  );

  const rehydrated = rehydratePii(raw, pii.replacements);
  const validated = validateTailorPayload(rehydrated);
  if (!validated) {
    throw new Error('NIM tailor payload failed schema validation');
  }

  if (!validated.personal.email && pii.extractedContact.email) {
    validated.personal.email = pii.extractedContact.email;
  }
  if (!validated.personal.phone && pii.extractedContact.phone) {
    validated.personal.phone = pii.extractedContact.phone;
  }
  if (!validated.personal.linkedin && pii.extractedContact.linkedin) {
    validated.personal.linkedin = pii.extractedContact.linkedin;
  }
  if (!validated.personal.portfolio && pii.extractedContact.portfolio) {
    validated.personal.portfolio = pii.extractedContact.portfolio;
  }

  const verificationWarnings = verifyTailoredFacts(validated, verdict.sanitized.resumeText);

  return {
    ...validated,
    verificationWarnings,
    meta: {
      engine: 'nim',
      degraded: false,
      truncated: resTrunc.truncated || jdTrunc.truncated,
      piiRedacted: pii.replacements.size > 0,
    },
  };
}
