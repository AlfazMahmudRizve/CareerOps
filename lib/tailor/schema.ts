import { z } from 'zod';
import { sanitizeHttpUrl } from '../http';
import type { TopGradeTailoredPayload } from './types';

const PLACEHOLDER_PATTERNS = [
  /john@example\.com/i,
  /\+1\s*234\s*567\s*890/i,
  /^sales\s+representative$/i,
  /^showroom\s+operations$/i,
  /^remote\s*\/\s*on-?site$/i,
];

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.replace(/\s+/g, ' ').trim();
  if (!trimmed) return '';
  if (PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed))) return '';
  return trimmed.slice(0, maxLen);
}

/** Strip leading bullet glyphs so PDF templates never output "• •". */
export function cleanBullet(val: unknown): string {
  const s = cleanStr(val, 320);
  return s.replace(/^(?:[•\-*▪◦‣–—]+\s*)+/, '').trim();
}

function cleanStringArray(val: unknown, maxItems: number, maxLen: number, asBullets = false): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of val) {
    const cleaned = asBullets ? cleanBullet(item) : cleanStr(item, maxLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

const RawTailorSchema = z
  .object({
    personal: z.record(z.string(), z.unknown()).optional(),
    summary: z.unknown().optional(),
    originalSummary: z.unknown().optional(),
    experience: z.array(z.record(z.string(), z.unknown())).optional(),
    education: z.array(z.record(z.string(), z.unknown())).optional(),
    projects: z.array(z.record(z.string(), z.unknown())).optional(),
    skills: z.unknown().optional(),
    projectedScore: z.unknown().optional(),
    keywordMapping: z.array(z.record(z.string(), z.unknown())).optional(),
    integratedKeywords: z.unknown().optional(),
  })
  .passthrough();

/**
 * Validate, coerce, and sanitize an LLM tailor payload (Groq or NVIDIA NIM)
 * into a strict `TopGradeTailoredPayload` with safe URLs and clean bullets.
 */
export function validateTailorPayload(raw: unknown): TopGradeTailoredPayload | null {
  const parsed = RawTailorSchema.safeParse(raw);
  if (!parsed.success) return null;

  const data = parsed.data;
  const p = data.personal ?? {};

  const personal = {
    fullName: cleanStr(p.fullName, 100),
    email: cleanStr(p.email, 120),
    phone: cleanStr(p.phone, 40),
    linkedin: sanitizeHttpUrl(typeof p.linkedin === 'string' ? p.linkedin : ''),
    portfolio: sanitizeHttpUrl(typeof p.portfolio === 'string' ? p.portfolio : ''),
  };

  const experience = (data.experience ?? [])
    .slice(0, 12)
    .map((exp) => {
      const bullets = cleanStringArray(exp.bullets, 8, 320, true);
      const originalBullets = cleanStringArray(exp.originalBullets, 8, 320, true);
      return {
        company: cleanStr(exp.company, 120),
        role: cleanStr(exp.role, 120),
        startDate: cleanStr(exp.startDate, 40),
        endDate: cleanStr(exp.endDate, 40),
        originalBullets: originalBullets.length > 0 ? originalBullets : bullets,
        bullets: bullets.length > 0 ? bullets : originalBullets,
      };
    })
    .filter((exp) => exp.company || exp.role || exp.bullets.length > 0);

  const education = (data.education ?? [])
    .slice(0, 8)
    .map((edu) => ({
      school: cleanStr(edu.school, 150),
      degree: cleanStr(edu.degree, 150),
      startDate: cleanStr(edu.startDate, 40),
      endDate: cleanStr(edu.endDate, 40),
      details: cleanStr(edu.details, 240),
    }))
    .filter((edu) => edu.school || edu.degree);

  const projects = (data.projects ?? [])
    .slice(0, 8)
    .map((proj) => {
      const bullets = cleanStringArray(proj.bullets, 6, 300, true);
      const originalBullets = cleanStringArray(proj.originalBullets, 6, 300, true);
      return {
        title: cleanStr(proj.title, 120),
        techStack: cleanStr(proj.techStack, 180),
        link: sanitizeHttpUrl(typeof proj.link === 'string' ? proj.link : ''),
        originalBullets: originalBullets.length > 0 ? originalBullets : bullets,
        bullets: bullets.length > 0 ? bullets : originalBullets,
      };
    })
    .filter((proj) => proj.title || proj.bullets.length > 0);

  let technical: string[] = [];
  let tools: string[] = [];
  let soft: string[] = [];
  if (data.skills && typeof data.skills === 'object' && !Array.isArray(data.skills)) {
    const s = data.skills as Record<string, unknown>;
    technical = cleanStringArray(s.technical, 30, 60);
    tools = cleanStringArray(s.tools, 25, 60);
    soft = cleanStringArray(s.soft, 15, 60);
  } else if (Array.isArray(data.skills)) {
    technical = cleanStringArray(data.skills, 30, 60);
  } else if (typeof data.skills === 'string') {
    technical = cleanStringArray(data.skills.split(','), 30, 60);
  }

  const summary = cleanStr(data.summary, 600);
  const originalSummary = cleanStr(data.originalSummary, 600) || summary;

  // Reject completely empty LLM responses
  if (!summary && experience.length === 0 && technical.length === 0) {
    return null;
  }

  const rawScore = Number(data.projectedScore);
  const projectedScore = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 0;

  const keywordMapping = (data.keywordMapping ?? [])
    .slice(0, 30)
    .map((m) => ({
      keyword: cleanStr(m.keyword, 60),
      location: cleanStr(m.location, 80),
    }))
    .filter((m) => m.keyword);

  const integratedKeywords = cleanStringArray(data.integratedKeywords, 30, 60);

  return {
    personal,
    summary,
    originalSummary,
    experience,
    education,
    projects,
    skills: { technical, tools, soft },
    projectedScore,
    keywordMapping,
    integratedKeywords,
  };
}
