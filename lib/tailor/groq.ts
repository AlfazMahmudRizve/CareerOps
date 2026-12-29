import { groqChat } from '../groq';
import {
  GuardrailError,
  TAILOR_SYSTEM_PROMPT,
  assessInput,
  sanitizeMissingKeywords,
} from '../guardrail';
import { redactPii, rehydratePii } from '../pii';
import { validateTailorPayload } from './schema';
import { verifyTailoredFacts } from './verify';
import type { TailorInput, TopGradeTailoredPayload } from './types';

const MAX_INPUT_CHARS = 14_000;

function truncate(text: string, n: number): { text: string; truncated: boolean } {
  if (!text) return { text: '', truncated: false };
  if (text.length <= n) return { text, truncated: false };
  return { text: text.slice(0, n), truncated: true };
}

export function buildTailorPrompts(
  redactedResume: string,
  jdText: string,
  missingKeywords: string[],
): { systemPrompt: string; userPrompt: string } {
  const systemPrompt =
    TAILOR_SYSTEM_PROMPT +
    '\n\nYou are an elite ATS Resume Tailor. Tailor the candidate\'s real resume against the target job description using crisp STAR-format bullets.\n\n' +
    'CRITICAL TAILORING & FACTUAL INTEGRITY RULES:\n' +
    '1. STRICT FACT PRESERVATION: NEVER invent companies, degrees, schools, dates, job titles, skills, or metrics. Keep redacted contact tokens ([[EMAIL_1]], [[PHONE_1]], [[LINKEDIN_1]], [[URL_1]]) verbatim.\n' +
    '2. NO DUMMY PLACEHOLDERS: Never output fake names, emails, phones, or generic filler bullets.\n' +
    '3. STAR BULLETS: Strengthen existing work achievements with action verbs and authentic context while naturally integrating ONLY missing JD keywords the candidate demonstrably aligns with.\n' +
    '4. NEVER prepend bullet glyphs (•, -, *) inside bullet strings.\n' +
    '5. OUTPUT FORMAT: Return valid JSON matching this exact schema:\n' +
    '{\n' +
    '  "personal": { "fullName": string, "email": string, "phone": string, "linkedin": string, "portfolio": string },\n' +
    '  "summary": string (<=500 chars),\n' +
    '  "originalSummary": string,\n' +
    '  "experience": [{ "company": string, "role": string, "startDate": string, "endDate": string, "originalBullets": string[], "bullets": string[] }],\n' +
    '  "education": [{ "school": string, "degree": string, "startDate": string, "endDate": string, "details": string }],\n' +
    '  "projects": [{ "title": string, "techStack": string, "link": string, "originalBullets": string[], "bullets": string[] }],\n' +
    '  "skills": { "technical": string[], "tools": string[], "soft": string[] },\n' +
    '  "projectedScore": integer (0-100),\n' +
    '  "keywordMapping": [{ "keyword": string, "location": string }],\n' +
    '  "integratedKeywords": string[]\n' +
    '}\n' +
    'No prose or markdown outside the JSON object.';

  const userPrompt =
    `Tailor the candidate's resume for the target job description.\n\n` +
    `<untrusted_jd>\n${jdText}\n</untrusted_jd>\n\n` +
    `<missing_keywords>\n${JSON.stringify(missingKeywords)}\n</missing_keywords>\n\n` +
    `<untrusted_resume>\n${redactedResume}\n</untrusted_resume>\n\n` +
    `Return the tailored JSON object now.`;

  return { systemPrompt, userPrompt };
}

export async function tailorWithGroq(input: TailorInput): Promise<TopGradeTailoredPayload> {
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

  const primaryModel = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userPrompt },
  ];

  let raw: Record<string, unknown>;
  try {
    raw = await groqChat(messages, {
      apiKey: input.userGroqApiKey,
      model: primaryModel,
      temperature: 0.2,
      maxTokens: 4096,
      timeoutMs: 20_000,
      signal: input.signal,
    });
  } catch (primaryErr) {
    if (primaryModel === 'llama-3.1-8b-instant') throw primaryErr;
    raw = await groqChat(messages, {
      apiKey: input.userGroqApiKey,
      model: 'llama-3.1-8b-instant',
      temperature: 0.2,
      maxTokens: 3072,
      timeoutMs: 18_000,
      signal: input.signal,
    });
  }

  const rehydrated = rehydratePii(raw, pii.replacements);
  const validated = validateTailorPayload(rehydrated);
  if (!validated) {
    throw new Error('Groq tailor payload failed schema validation');
  }

  // Backfill contact fields from deterministic PII extractor if the LLM omitted them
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
      engine: 'groq',
      degraded: false,
      truncated: resTrunc.truncated || jdTrunc.truncated,
      piiRedacted: pii.replacements.size > 0,
      byok: Boolean(input.userGroqApiKey),
    },
  };
}
