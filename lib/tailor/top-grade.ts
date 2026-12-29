import { sanitizeHttpUrl } from '../http';
import { cleanBullet } from './schema';
import type { TailorInput, TopGradeTailoredPayload } from './types';

export type { TopGradeTailoredPayload };

const DATE_RANGE_RE =
  /((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}|\b(?:19|20)\d{2})\s*(?:-|–|—|to)\s*(Present|Current|Now|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}|\b(?:19|20)\d{2})/i;

type SectionKey = 'summary' | 'experience' | 'education' | 'projects' | 'skills';

const ANCHORED_HEADERS: Record<SectionKey, RegExp> = {
  summary: /^\s*(?:professional\s+summary|executive\s+summary|career\s+summary|summary|profile|about\s+me|objective)\s*:?\s*$/i,
  experience: /^\s*(?:work\s+experience|professional\s+experience|employment\s+history|work\s+history|experience|career\s+history)\s*:?\s*$/i,
  education: /^\s*(?:education|academic\s+background|education\s*(?:&|and)\s*training|qualifications)\s*:?\s*$/i,
  projects: /^\s*(?:projects|selected\s+projects|key\s+projects|personal\s+projects|notable\s+projects)\s*:?\s*$/i,
  skills: /^\s*(?:skills|technical\s+skills|core\s+competencies|technologies|tech\s+stack|skills\s*(?:&|and)\s*tools)\s*:?\s*$/i,
};

function extractContact(lines: string[], fullText: string) {
  const email = fullText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/)?.[0] ?? '';
  const phoneText = lines.filter((l) => !/NID|National ID/i.test(l)).join(' ');
  const phoneMatch =
    phoneText.match(/(?:Mobile|Phone|Tel|Cell)\s*:\s*([+\d\s().-]{9,22})/i) ||
    phoneText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,5}\b/);
  const phone = (phoneMatch?.[1] || phoneMatch?.[0] || '').trim();

  const linkedinRaw =
    fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?/i)?.[0] ?? '';
  const portfolioRaw =
    fullText.match(
      /(?:https?:\/\/)?(?:www\.)?(github\.com\/[A-Za-z0-9_-]+|(?!gmail|outlook|yahoo|hotmail|icloud|mail|google)[A-Za-z0-9_-]+\.(?:me|dev|io|ai|app|co|tech|design|com|org|net))\/?(?!\S)/i,
    )?.[0] ?? '';

  const portfolio =
    portfolioRaw && !fullText.includes(`@${portfolioRaw}`)
      ? sanitizeHttpUrl(portfolioRaw)
      : '';

  let fullName = '';
  for (const line of lines.slice(0, 6)) {
    if (
      line.length >= 3 &&
      line.length <= 50 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !/\d{3}/.test(line) &&
      !/resume|curriculum|vitae|summary|experience/i.test(line)
    ) {
      fullName = line.replace(/[^a-zA-Z\s.'-]/g, '').trim();
      if (fullName.length >= 3) break;
    }
  }

  return {
    fullName,
    email,
    phone,
    linkedin: sanitizeHttpUrl(linkedinRaw),
    portfolio,
  };
}

function splitSections(lines: string[]): Record<SectionKey, string[]> {
  const out: Record<SectionKey, string[]> = {
    summary: [],
    experience: [],
    education: [],
    projects: [],
    skills: [],
  };

  let active: SectionKey | null = null;
  for (const line of lines) {
    let matchedKey: SectionKey | null = null;
    for (const [key, re] of Object.entries(ANCHORED_HEADERS) as Array<[SectionKey, RegExp]>) {
      if (re.test(line)) {
        matchedKey = key;
        break;
      }
    }
    if (matchedKey) {
      active = matchedKey;
      continue;
    }
    if (active) {
      out[active].push(line);
    }
  }
  return out;
}

/**
 * Clean, truthful deterministic fallback when AI tailoring is unavailable or budget-capped.
 *
 * Unlike the legacy keyword-stuffer, this fallback:
 *  - Preserves the candidate's real sections, bullets, and projects faithfully.
 *  - NEVER appends robotic suffixes, NEVER double-prepends action verbs,
 *    NEVER stuffs unverified JD keywords into skills, and NEVER fabricates an 82-95% score.
 */
export async function tailorTopGradeLegacy(
  input: TailorInput,
): Promise<TopGradeTailoredPayload> {
  const cleanText = (input.resumeText || '').replace(/\r/g, '\n');
  const lines = cleanText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const fullText = lines.join(' ');

  const personal = extractContact(lines, fullText);
  const sections = splitSections(lines);

  const originalSummary = sections.summary.join(' ').trim();
  const summary = originalSummary;

  // Experience parsing (clean, non-mutating)
  const experience: TopGradeTailoredPayload['experience'] = [];
  let currentExp: TopGradeTailoredPayload['experience'][number] | null = null;
  for (const line of sections.experience) {
    const dm = line.match(DATE_RANGE_RE);
    if (dm) {
      if (currentExp) experience.push(currentExp);
      const header = line.replace(dm[0], '').replace(/[|•—–-]+\s*$/, '').trim();
      const parts = header.split(/\s*[|—–@]\s*|\s+at\s+/i).filter(Boolean);
      currentExp = {
        role: parts[0] || header || 'Role',
        company: parts[1] || '',
        startDate: dm[1].trim(),
        endDate: dm[2].trim(),
        originalBullets: [],
        bullets: [],
      };
    } else if (currentExp) {
      if (!currentExp.company && line.length < 70 && !/^[•\-*]/.test(line)) {
        currentExp.company = line;
      } else {
        const cleaned = cleanBullet(line);
        if (cleaned) {
          currentExp.originalBullets.push(cleaned);
          currentExp.bullets.push(cleaned);
        }
      }
    }
  }
  if (currentExp) experience.push(currentExp);

  // Education parsing
  const education: TopGradeTailoredPayload['education'] = [];
  for (let i = 0; i < sections.education.length; i++) {
    const line = sections.education[i];
    const dm = line.match(DATE_RANGE_RE) || line.match(/\b((?:19|20)\d{2})\b/);
    if (dm || /university|college|institute|school|bachelor|master|b\.?s\.?|m\.?s\.?|ph\.?d/i.test(line)) {
      const cleaned = line.replace(DATE_RANGE_RE, '').replace(/[|•-]+\s*$/, '').trim();
      const next = sections.education[i + 1] || '';
      const hasNextDegree = next && !DATE_RANGE_RE.test(next) && next.length < 120;
      education.push({
        school: cleaned,
        degree: hasNextDegree ? next : '',
        startDate: dm?.[1] || '',
        endDate: dm?.[2] || '',
        details: '',
      });
      if (hasNextDegree) i++;
    }
  }

  // Projects parsing (preserved instead of wiped!)
  const projects: TopGradeTailoredPayload['projects'] = [];
  let currentProj: TopGradeTailoredPayload['projects'][number] | null = null;
  for (const line of sections.projects) {
    if (!/^[•\-*]/.test(line) && line.length < 75) {
      if (currentProj) projects.push(currentProj);
      const techMatch = line.match(/[|(]([^)|]+)[)|]/);
      currentProj = {
        title: line.replace(/[|(].*/, '').trim(),
        techStack: techMatch ? techMatch[1].trim() : '',
        link: sanitizeHttpUrl(line.match(/https?:\/\/\S+/)?.[0]),
        originalBullets: [],
        bullets: [],
      };
    } else if (currentProj) {
      const cleaned = cleanBullet(line);
      if (cleaned) {
        currentProj.originalBullets.push(cleaned);
        currentProj.bullets.push(cleaned);
      }
    }
  }
  if (currentProj) projects.push(currentProj);

  // Skills (preserve candidate's actual skills only — never fabricate unpossessed skills)
  const rawSkills = sections.skills
    .join(', ')
    .replace(/[•|]/g, ',')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length >= 1 && s.length <= 45);
  const technical = Array.from(new Set(rawSkills)).slice(0, 30);

  return {
    personal,
    summary,
    originalSummary,
    experience,
    education,
    projects,
    skills: {
      technical,
      tools: [],
      soft: [],
    },
    projectedScore: 0,
    keywordMapping: [],
    integratedKeywords: [],
    verificationWarnings: [
      'AI tailoring is currently in structured preview mode (no AI key configured or daily quota reached). Your original content is preserved verbatim without AI rewriting—add your own free Groq API key or retry later for STAR rewriting.',
    ],
    meta: {
      engine: 'legacy',
      degraded: true,
      fallbackReason: 'AI backend unavailable or quota capped; returned lossless structured preview.',
    },
  };
}
