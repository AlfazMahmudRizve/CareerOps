import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  enforceJsonContentType,
  getTrustedClientIp,
  sanitizeHttpUrl,
  verifyAllowedOrigin,
} from '@/lib/http';
import { enforceRateLimit } from '@/lib/ratelimit';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const StructureBodySchema = z.object({
  resumeText: z.string().trim().min(10, 'Resume text is too short').max(20_000, 'Resume text exceeds 20,000 characters'),
});

const SHORT_SKILL_ALLOWLIST = new Set([
  'c', 'r', 'go', 'c#', 'ai', 'ml', 'ui', 'ux', 'qa', 'js', 'ts', 'ci', 'cd',
]);

type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'personalProfile';

/** Anchored section headers prevent false locks on body lines like "User Experience Designer". */
const ANCHORED_SECTION_PATTERNS: Record<SectionKey, RegExp> = {
  summary: /^\s*(?:professional\s+summary|executive\s+summary|career\s+summary|summary|profile|about\s+me|objective)\s*:?\s*$/i,
  experience: /^\s*(?:work\s+experience|professional\s+experience|employment\s+history|work\s+history|experience|career\s+history)\s*:?\s*$/i,
  education: /^\s*(?:education|academic\s+background|education\s*(?:&|and)\s*training|academic\s+qualifications|qualifications)\s*:?\s*$/i,
  skills: /^\s*(?:skills|technical\s+skills|core\s+competencies|technologies|tech\s+stack|programming\s+languages|skills\s*(?:&|and)\s*tools)\s*:?\s*$/i,
  projects: /^\s*(?:projects|personal\s+projects|key\s+projects|notable\s+projects|selected\s+projects)\s*:?\s*$/i,
  certifications: /^\s*(?:certifications|licenses\s*(?:&|and)\s*certifications|licenses|certificates|awards)\s*:?\s*$/i,
  personalProfile: /^\s*(?:personal\s+details|personal\s+information|profile\s+details|personal\s+profile)\s*:?\s*$/i,
};

const DATE_RANGE_RE =
  /((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}|\b(?:0?[1-9]|1[0-2])\/\d{4}|\b(?:19|20)\d{2})\s*(?:-|–|—|to)\s*(Present|Current|Now|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}|\b(?:0?[1-9]|1[0-2])\/\d{4}|\b(?:19|20)\d{2})/i;

export async function POST(req: NextRequest) {
  const originErr = verifyAllowedOrigin(req);
  if (originErr) return originErr;

  const ctErr = enforceJsonContentType(req);
  if (ctErr) return ctErr;

  const ip = getTrustedClientIp(req);
  const limit = await enforceRateLimit(ip, 'structure');
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please retry shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec ?? 5) } },
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = StructureBodySchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid resumeText input.' },
      { status: 400 },
    );
  }

  try {
    const cleanText = parsed.data.resumeText
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n');

    const lines = cleanText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const fullText = lines.join(' ');

    // 1. Contact info
    const email = fullText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/)?.[0] ?? '';

    const cleanPhoneText = lines
      .filter((line) => !/NID|National ID/i.test(line))
      .join(' ');
    const phoneMatch =
      cleanPhoneText.match(/(?:Mobile|Phone|Tel|Cell)\s*:\s*([+\d\s().-]{9,22})/i) ||
      cleanPhoneText.match(/(?:\+880|01)[0-9\s-]{9,14}/) ||
      cleanPhoneText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,5}\b/);
    const phone = (phoneMatch?.[1] || phoneMatch?.[0] || '').trim();

    const linkedinRaw =
      fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?/i)?.[0] ?? '';
    const linkedin = sanitizeHttpUrl(linkedinRaw);

    const portfolioMatch = fullText.match(
      /(?:https?:\/\/)?(?:www\.)?(github\.com\/[A-Za-z0-9_-]+|(?!gmail|outlook|yahoo|hotmail|icloud|mail|google)[A-Za-z0-9_-]+\.(?:me|dev|io|ai|app|co|tech|design|com|org|net|edu))\/?(?!\S)/i,
    );
    const portfolioRaw = portfolioMatch ? portfolioMatch[0] : '';
    const portfolio =
      portfolioRaw && !fullText.includes(`@${portfolioRaw}`)
        ? sanitizeHttpUrl(portfolioRaw)
        : '';

    // 2. Candidate Name
    const junkNames =
      /opensource|anonymous|placeholder|sample|template|john doe|candidate|curriculum|vitae|producer|creator|metadata/i;
    let fullName = '';
    for (let i = 0; i < Math.min(8, lines.length); i++) {
      const line = lines[i];
      if (junkNames.test(line)) continue;
      if (/address|mobile|phone|email|location|curriculum|resume|cv|objective|summary/i.test(line)) continue;
      if (
        line.length > 2 &&
        line.length < 50 &&
        !/\d{3}/.test(line) &&
        !line.includes('@') &&
        !line.includes('http') &&
        !line.includes('.com') &&
        !line.includes('.me') &&
        !line.includes('linkedin')
      ) {
        const clean = line.replace(/[^a-zA-Z\s.'-]/g, '').trim();
        if (clean.length >= 3 && clean.length <= 45) {
          fullName = clean;
          break;
        }
      }
    }

    // 3. Anchored Section Detection
    const sectionStarts: { key: SectionKey; index: number }[] = [];
    lines.forEach((line, idx) => {
      for (const [key, regex] of Object.entries(ANCHORED_SECTION_PATTERNS) as Array<[SectionKey, RegExp]>) {
        if (regex.test(line)) {
          if (!sectionStarts.some((s) => s.key === key)) {
            sectionStarts.push({ key, index: idx });
          }
          break;
        }
      }
    });
    sectionStarts.sort((a, b) => a.index - b.index);

    const sections: Record<SectionKey, string> = {
      summary: '',
      experience: '',
      education: '',
      skills: '',
      projects: '',
      certifications: '',
      personalProfile: '',
    };

    for (let i = 0; i < sectionStarts.length; i++) {
      const start = sectionStarts[i].index + 1;
      const end = i + 1 < sectionStarts.length ? sectionStarts[i + 1].index : lines.length;
      sections[sectionStarts[i].key] = lines.slice(start, end).join('\n');
    }

    if (!sections.summary && sectionStarts.length > 0) {
      const firstIdx = sectionStarts[0].index;
      const candidateLines = lines
        .slice(2, firstIdx)
        .filter((l) => !l.includes('@') && !l.includes('http') && !/^\+?\d[\d\s()-]+$/.test(l));
      if (candidateLines.length > 0) {
        sections.summary = candidateLines.join(' ');
      }
    }

    // 4. Experience
    const parsedExperience: Array<{
      company: string;
      role: string;
      startDate: string;
      endDate: string;
      description: string;
    }> = [];
    if (sections.experience) {
      const expLines = sections.experience.split('\n').filter(Boolean);
      let current: {
        role: string;
        company: string;
        startDate: string;
        endDate: string;
        descLines: string[];
      } | null = null;

      for (const line of expLines) {
        const dm = line.match(DATE_RANGE_RE);
        if (dm) {
          if (current) {
            parsedExperience.push({
              role: current.role,
              company: current.company,
              startDate: current.startDate,
              endDate: current.endDate,
              description: current.descLines.join('\n'),
            });
          }
          const headerText = line.replace(dm[0], '').replace(/[|•—–-]+$/g, '').trim();
          const splitHeader = headerText.split(/\s*[|—–@]\s*|\s+at\s+/i).filter(Boolean);
          current = {
            role: splitHeader[0] || headerText || 'Role',
            company: splitHeader[1] || '',
            startDate: dm[1].trim(),
            endDate: dm[2].trim(),
            descLines: [],
          };
        } else if (current) {
          if (!current.company && line.length < 70 && !/^[•\-*]/.test(line)) {
            current.company = line;
          } else {
            current.descLines.push(line.replace(/^[•\-*]\s*/, ''));
          }
        }
      }
      if (current) {
        parsedExperience.push({
          role: current.role,
          company: current.company,
          startDate: current.startDate,
          endDate: current.endDate,
          description: current.descLines.join('\n'),
        });
      }
    }

    // 5. Education
    const parsedEducation: Array<{
      school: string;
      degree: string;
      startDate: string;
      endDate: string;
      description: string;
    }> = [];
    if (sections.education) {
      const eduLines = sections.education.split('\n').filter(Boolean);
      for (let i = 0; i < eduLines.length; i++) {
        const line = eduLines[i];
        const dm = line.match(DATE_RANGE_RE) || line.match(/\b((?:19|20)\d{2})\b/);
        if (dm || /university|college|institute|school|bachelor|master|b\.?s\.?|m\.?s\.?/i.test(line)) {
          const school = line.replace(DATE_RANGE_RE, '').replace(/[|•-]+$/g, '').trim();
          const nextLine = eduLines[i + 1] || '';
          const nextIsDegree = Boolean(nextLine && !DATE_RANGE_RE.test(nextLine) && nextLine.length < 120);
          parsedEducation.push({
            school: school || 'Institution',
            degree: nextIsDegree ? nextLine : '',
            startDate: dm?.[1] || '',
            endDate: dm?.[2] || '',
            description: '',
          });
          if (nextIsDegree) i++;
        }
      }
    }

    // 6. Projects
    const parsedProjects: Array<{
      title: string;
      techStack: string;
      link: string;
      description: string;
    }> = [];
    if (sections.projects) {
      const projLines = sections.projects.split('\n').filter(Boolean);
      let current: {
        title: string;
        techStack: string;
        link: string;
        descLines: string[];
      } | null = null;

      for (const line of projLines) {
        if (!/^[•\-*]/.test(line) && line.length < 75) {
          if (current) {
            parsedProjects.push({
              title: current.title,
              techStack: current.techStack,
              link: current.link,
              description: current.descLines.join('\n'),
            });
          }
          const techMatch = line.match(/[:|(]([^)|:]+)[)|]/);
          const urlMatch = line.match(/https?:\/\/\S+/);
          current = {
            title: line.replace(/[:|(].*/, '').trim(),
            techStack: techMatch ? techMatch[1].trim() : '',
            link: sanitizeHttpUrl(urlMatch?.[0]),
            descLines: [],
          };
        } else if (current) {
          current.descLines.push(line.replace(/^[•\-*]\s*/, ''));
        }
      }
      if (current) {
        parsedProjects.push({
          title: current.title,
          techStack: current.techStack,
          link: current.link,
          description: current.descLines.join('\n'),
        });
      }
    }

    // 7. Certifications (never fabricate 'Issuer')
    const parsedCerts: Array<{ name: string; issuer: string; date: string }> = [];
    if (sections.certifications) {
      const certLines = sections.certifications.split('\n').filter(Boolean);
      for (const line of certLines.slice(0, 15)) {
        const dateMatch = line.match(/\b((?:19|20)\d{2})\b/);
        const issuerMatch = line.match(/(?:by|from|at|—|-)\s+([^,|\n]{2,50})$/i);
        const name = line
          .replace(/\b(?:19|20)\d{2}\b/g, '')
          .replace(/(?:by|from|at|—|-)\s+[^,|\n]{2,50}$/i, '')
          .replace(/^[•\-*]\s*/, '')
          .trim();
        if (name) {
          parsedCerts.push({
            name,
            issuer: issuerMatch ? issuerMatch[1].trim() : '',
            date: dateMatch ? dateMatch[1] : '',
          });
        }
      }
    }

    // 8. Skills (preserve hyphenated terms like Full-Stack, CI-CD, and short skills like C, R, Go, AI, ML, SQL)
    let parsedSkills = '';
    if (sections.skills) {
      const cleaned = sections.skills
        .replace(/[•*▪◦|]/g, ',')
        .replace(/^\s*-\s+/gm, '') // only strip list-bullet hyphens, NOT in-word hyphens!
        .replace(/\n/g, ', ')
        .split(',')
        .map((s) => s.replace(/^[A-Za-z\s]+:\s*/, '').trim())
        .filter((s) => {
          const lower = s.toLowerCase();
          if (!s || s.length > 45) return false;
          if (/^(skills|core\s*skills|technical\s*skills)$/i.test(lower)) return false;
          return s.length > 2 || SHORT_SKILL_ALLOWLIST.has(lower);
        });
      const deduped = Array.from(new Set(cleaned));
      parsedSkills = deduped.join(', ');
    }

    // 9. Regional Personal Profile (bounded input, optional)
    const personalProfile = {
      fatherName: '',
      motherName: '',
      nationality: '',
      dateOfBirth: '',
      address: '',
      gender: '',
      maritalStatus: '',
    };

    if (sections.personalProfile) {
      const profileText = sections.personalProfile.slice(0, 1500);
      const extractLineVal = (labelRe: RegExp): string => {
        for (const pLine of profileText.split('\n')) {
          const m = pLine.match(labelRe);
          if (m?.[1]) return m[1].trim().slice(0, 120);
        }
        return '';
      };
      personalProfile.fatherName = extractLineVal(/Father'?s?\s*Name\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.motherName = extractLineVal(/Mother'?s?\s*Name\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.nationality = extractLineVal(/Nationality\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.dateOfBirth = extractLineVal(/(?:Date\s*of\s*Birth|DOB)\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.address = extractLineVal(/(?:Permanent\s*Address|Address)\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.gender = extractLineVal(/Gender\s*[:|-]\s*([^\n|]+)/i);
      personalProfile.maritalStatus = extractLineVal(/Marital\s*Status\s*[:|-]\s*([^\n|]+)/i);
    }

    return NextResponse.json({
      personal: {
        fullName,
        professionalTitle: '',
        email,
        phone,
        linkedin,
        portfolio,
        summary: sections.summary.replace(/\n/g, ' ').trim(),
      },
      personalProfile,
      experience: parsedExperience,
      education: parsedEducation,
      projects: parsedProjects,
      certifications: parsedCerts,
      skills: parsedSkills,
    });
  } catch (err) {
    console.error('[api/structure] unexpected error:', err);
    return NextResponse.json({ error: 'Failed to structure resume.' }, { status: 500 });
  }
}
