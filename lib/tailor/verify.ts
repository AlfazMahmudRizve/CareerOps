import type { TopGradeTailoredPayload } from './types';

const METRIC_RE =
  /(?:(?:\$|€|£)\s*\d+(?:[.,]\d+)?\s*(?:k|m|b|million|billion|thousand)?\b|\b\d+(?:[.,]\d+)?\s*(?:%|(?:\+|x|k|m|b|million|billion|thousand|hours?|days?|weeks?|months?|years?)\b))/gi;

function normalizeForLookup(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractMetrics(text: string): Set<string> {
  const matches = text.match(METRIC_RE) ?? [];
  return new Set(matches.map((m) => m.toLowerCase().replace(/\s+/g, ' ').trim()));
}

/**
 * Deterministic post-LLM factual diff verifier.
 *
 * Compares key factual claims (companies, schools, and quantitative metrics)
 * in the tailored payload against the candidate's original resume text and
 * returns human-readable warnings whenever the LLM introduced unverified facts.
 */
export function verifyTailoredFacts(
  payload: TopGradeTailoredPayload,
  originalResumeText: string,
): string[] {
  const warnings: string[] = [];
  const normSource = normalizeForLookup(originalResumeText);
  const sourceMetrics = extractMetrics(originalResumeText);

  // 1. Verify employer names appear in original resume
  for (const exp of payload.experience) {
    if (!exp.company) continue;
    const normCompany = normalizeForLookup(exp.company);
    const firstSignificant = normCompany.split(' ').find((w) => w.length >= 3);
    if (normCompany.length >= 3 && !normSource.includes(normCompany) && (!firstSignificant || !normSource.includes(firstSignificant))) {
      warnings.push(`Employer "${exp.company}" could not be matched verbatim in your uploaded resume — please verify.`);
    }
  }

  // 2. Verify education institutions appear in original resume
  for (const edu of payload.education) {
    if (!edu.school) continue;
    const normSchool = normalizeForLookup(edu.school);
    const firstSignificant = normSchool.split(' ').find((w) => w.length >= 4);
    if (normSchool.length >= 4 && !normSource.includes(normSchool) && (!firstSignificant || !normSource.includes(firstSignificant))) {
      warnings.push(`Institution "${edu.school}" could not be matched verbatim in your uploaded resume — please verify.`);
    }
  }

  // 3. Detect newly invented metrics/percentages/currencies in tailored bullets
  const tailoredText = [
    payload.summary,
    ...payload.experience.flatMap((e) => e.bullets),
    ...payload.projects.flatMap((p) => p.bullets),
  ].join('\n');

  const tailoredMetrics = extractMetrics(tailoredText);
  const novelMetrics: string[] = [];
  for (const metric of tailoredMetrics) {
    // Ignore simple year counts or metrics already present in source
    if (!sourceMetrics.has(metric)) {
      const numericPart = metric.match(/\d+(?:[.,]\d+)?/)?.[0];
      if (!numericPart || !normSource.includes(numericPart)) {
        novelMetrics.push(metric);
      }
    }
  }

  if (novelMetrics.length > 0) {
    warnings.push(
      `New quantitative metrics detected (${novelMetrics.slice(0, 5).join(', ')}) that were not in your source resume — verify or replace with your actual figures before applying.`,
    );
  }

  return warnings;
}
