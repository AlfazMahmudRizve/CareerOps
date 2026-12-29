/**
 * Reversible PII redaction layer for third-party LLM inference.
 *
 * Strips direct contact identifiers (emails, phone numbers, LinkedIn,
 * and personal URLs) before text leaves our serverless runtime for
 * Groq or NVIDIA NIM, then restores them into the structured payload.
 */

export type PiiRedactionResult = {
  redactedText: string;
  replacements: Map<string, string>;
  extractedContact: {
    email: string;
    phone: string;
    linkedin: string;
    portfolio: string;
  };
};

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?/gi;
const URL_RE = /https?:\/\/[^\s<>()[\]"']+/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,5}\b/g;

export function redactPii(text: string): PiiRedactionResult {
  const replacements = new Map<string, string>();
  const reverse = new Map<string, string>();
  const extractedContact = {
    email: '',
    phone: '',
    linkedin: '',
    portfolio: '',
  };

  let emailCount = 0;
  let phoneCount = 0;
  let linkedinCount = 0;
  let urlCount = 0;

  const register = (prefix: string, original: string, counter: () => number): string => {
    const trimmed = original.trim();
    const existing = reverse.get(trimmed);
    if (existing) return existing;
    const token = `[[${prefix}_${counter()}]]`;
    replacements.set(token, trimmed);
    reverse.set(trimmed, token);
    return token;
  };

  let redacted = text;

  // 1. LinkedIn first (before generic URL regex)
  redacted = redacted.replace(LINKEDIN_RE, (match) => {
    if (!extractedContact.linkedin) extractedContact.linkedin = match.trim();
    return register('LINKEDIN', match, () => ++linkedinCount);
  });

  // 2. Emails
  redacted = redacted.replace(EMAIL_RE, (match) => {
    if (!extractedContact.email) extractedContact.email = match.trim();
    return register('EMAIL', match, () => ++emailCount);
  });

  // 3. Remaining HTTP(S) URLs (portfolios, GitHub, etc.)
  redacted = redacted.replace(URL_RE, (match) => {
    const cleaned = match.replace(/[.,;)]+$/, '');
    if (!extractedContact.portfolio && !/linkedin\.com/i.test(cleaned)) {
      extractedContact.portfolio = cleaned;
    }
    const token = register('URL', cleaned, () => ++urlCount);
    return match.replace(cleaned, token);
  });

  // 4. Phone numbers (avoid matching 4-digit year ranges like 2020-2024)
  redacted = redacted.replace(PHONE_RE, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 15) return match;
    if (!extractedContact.phone) extractedContact.phone = match.trim();
    return register('PHONE', match, () => ++phoneCount);
  });

  return { redactedText: redacted, replacements, extractedContact };
}

/**
 * Recursively restore redacted PII tokens across any returned string, array, or object.
 */
export function rehydratePii<T>(value: T, replacements: Map<string, string>): T {
  if (replacements.size === 0 || value == null) return value;

  if (typeof value === 'string') {
    let out: string = value;
    for (const [token, original] of replacements) {
      if (out.includes(token)) {
        out = out.split(token).join(original);
      }
    }
    return out as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => rehydratePii(item, replacements)) as unknown as T;
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = rehydratePii(v, replacements);
    }
    return out as T;
  }

  return value;
}
