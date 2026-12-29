import nlp from 'compromise';
import type { AnalyzerResult } from './index';

export type LegacyInput = {
  resumeText: string;
  jdText: string;
};

export type LegacyResult = AnalyzerResult;

/**
 * Curated high-signal technical, data, product, cloud, and business skills
 * including 1–3 char skills that naive length filters drop (C, R, Go, C#, AI, ML, AWS, SQL, K8s).
 */
const CANONICAL_SKILLS: readonly string[] = [
  // Languages & Core
  'c', 'c++', 'c#', 'go', 'golang', 'rust', 'java', 'javascript', 'typescript',
  'python', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'nosql',
  'bash', 'shell', 'powershell', 'html', 'css', 'sass', 'graphql', 'rest',
  // Frontend & Mobile
  'react', 'next.js', 'vue', 'nuxt', 'angular', 'svelte', 'tailwind css',
  'redux', 'zustand', 'webpack', 'vite', 'react native', 'flutter', 'ios',
  'android', 'accessibility', 'wcag', 'figma', 'ui', 'ux', 'ui/ux',
  'core web vitals',
  // Backend & APIs
  'node.js', 'express', 'nestjs', 'fastapi', 'django', 'flask', 'spring boot',
  '.net', 'asp.net', 'rails', 'laravel', 'grpc', 'microservices', 'webhooks',
  'oauth', 'jwt', 'sso', 'websockets', 'openapi', 'distributed systems',
  'system design',
  // Databases & Messaging
  'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb',
  'snowflake', 'bigquery', 'redshift', 'cassandra', 'sqlite', 'prisma',
  'supabase', 'firebase', 'kafka', 'rabbitmq', 'sqs', 'sns',
  // Cloud, DevOps & SRE
  'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'terraform', 'ansible',
  'helm', 'jenkins', 'github actions', 'gitlab ci', 'ci/cd', 'linux', 'nginx',
  'cloudflare', 'vercel', 'datadog', 'prometheus', 'grafana', 'sentry', 'sre',
  'iam', 'vpc', 'eks', 'ecs', 'rds', 's3', 'lambda', 'devops', 'git',
  'observability', 'cloud infrastructure',
  // AI, ML & Data
  'ai', 'ml', 'machine learning', 'deep learning', 'nlp', 'llm', 'rag',
  'pytorch', 'tensorflow', 'scikit-learn', 'pandas', 'numpy', 'spark',
  'airflow', 'dbt', 'etl', 'elt', 'tableau', 'power bi', 'looker',
  'excel', 'data modeling', 'a/b testing', 'statistics', 'langchain',
  // Product, Marketing, Sales & RevOps
  'agile', 'scrum', 'kanban', 'jira', 'confluence', 'product management',
  'roadmap', 'okr', 'kpi', 'roi', 'b2b', 'b2c', 'saas', 'crm', 'salesforce',
  'hubspot', 'revops', 'seo', 'sem', 'google analytics', 'ga4', 'gtm',
  'copywriting', 'lifecycle marketing', 'email marketing', 'stripe', 'erp',
  'sap', 'workday', 'n8n', 'zapier', 'make', 'automation',
  // QA & Security
  'qa', 'tdd', 'bdd', 'jest', 'vitest', 'cypress', 'playwright', 'selenium',
  'end-to-end testing', 'unit testing', 'integration testing',
  'soc 2', 'gdpr', 'hipaa', 'owasp', 'penetration testing', 'devsecops',
];

/** Canonical synonym map so e.g. "k8s" matches "kubernetes" and "postgres" matches "postgresql". */
const SKILL_SYNONYMS: Record<string, string> = {
  golang: 'go',
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  reactjs: 'react',
  'react.js': 'react',
  nextjs: 'next.js',
  nodejs: 'node.js',
  vuejs: 'vue',
  'vue.js': 'vue',
  tailwind: 'tailwind css',
  tailwindcss: 'tailwind css',
  postgres: 'postgresql',
  psql: 'postgresql',
  mongo: 'mongodb',
  k8s: 'kubernetes',
  'amazon web services': 'aws',
  'google cloud': 'gcp',
  'google cloud platform': 'gcp',
  'microsoft azure': 'azure',
  cicd: 'ci/cd',
  'ci-cd': 'ci/cd',
  'continuous integration': 'ci/cd',
  'continuous deployment': 'ci/cd',
  'rest api': 'rest',
  restful: 'rest',
  'restful api': 'rest',
  gql: 'graphql',
  'artificial intelligence': 'ai',
  'machine learning': 'ml',
  'large language models': 'llm',
  'large language model': 'llm',
  'retrieval augmented generation': 'rag',
  powerbi: 'power bi',
  'github action': 'github actions',
  'gh actions': 'github actions',
  spring: 'spring boot',
  dotnet: '.net',
  csharp: 'c#',
  cpp: 'c++',
  'ab testing': 'a/b testing',
  soc2: 'soc 2',
  'ui ux': 'ui/ux',
  'e2e testing': 'end-to-end testing',
  'e2e tests': 'end-to-end testing',
};

const NOISE_WORDS = new Set([
  'experience', 'year', 'years', 'work', 'working', 'job', 'team', 'teams',
  'company', 'role', 'roles', 'project', 'projects', 'skill', 'skills',
  'business', 'process', 'manager', 'managers', 'time', 'candidate', 'candidates',
  'applicant', 'applicants', 'degree', 'opportunity', 'opportunities',
  'part', 'requirement', 'requirements', 'qualification', 'qualifications',
  'knowledge', 'system', 'systems', 'excellence', 'responsibilities',
  'responsibility', 'description', 'overview', 'summary', 'ability',
  'environment', 'environments', 'culture', 'benefits', 'salary', 'equal',
  'employer', 'diversity', 'inclusion', 'status', 'gender', 'religion',
  'disability', 'veteran', 'location', 'remote', 'hybrid', 'onsite', 'office',
  'position', 'people', 'person', 'world', 'mission', 'vision', 'values',
  'day', 'week', 'month', 'solution', 'solutions', 'service', 'services',
  'product', 'products', 'client', 'clients', 'customer', 'customers', 'user',
  'users', 'strong', 'excellent', 'great', 'good', 'best', 'high', 'new',
  'plus', 'preferred', 'required', 'must', 'should', 'nice', 'bonus', 'looking',
  'ideal', 'join', 'help', 'build', 'create', 'drive', 'support', 'ensure',
  'collaborate', 'communicate', 'communication', 'organization', 'growth',
  // Generic filler nouns and modifier fragments that must never surface as missing skills
  'layers', 'layer', 'hands', 'hand', 'schemas', 'schema', 'familiarity',
  'improvements', 'improvement', 'applications', 'application', 'pipelines',
  'pipeline', 'platforms', 'platform', 'features', 'feature', 'architecture',
  'end', 'production', 'scalable', 'measurable', 'designers', 'designer',
  'engineers', 'engineer', 'developers', 'developer', 'apis', 'api', 'testing',
  'web', 'cloud', 'code', 'data', 'design', 'development', 'engineering',
  'software', 'technical', 'senior', 'junior', 'staff', 'lead', 'principal',
  'backend', 'frontend', 'full', 'stack', 'distributed', 'infrastructure',
  'caching', 'modern', 'complex', 'large', 'scale', 'fast', 'paced', 'etc',
  'using', 'including', 'related', 'similar', 'relevant', 'equivalent',
  'understanding', 'proficiency', 'proficient', 'expertise', 'background',
  'components', 'component', 'workflows', 'workflow', 'standards', 'standard',
  'practices', 'practice', 'tools', 'tool', 'technologies', 'technology',
  'frameworks', 'framework', 'containers', 'container', 'interfaces', 'interface',
  'github', 'bachelor', 'master', 'field', 'computer', 'science', 'ship',
  'architect', 'designing', 'building', 'developing', 'maintaining', 'deliver',
]);

const FILLER_HYPHEN_RE =
  /\b(?:hands-on|fast-paced|cross-functional|self-starter|detail-oriented|high-growth|real-time|day-to-day|up-to-date)\b/gi;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Exact token-boundary match that safely handles C++, C#, .NET, Node.js, CI/CD, UI/UX
 * without ever matching "java" inside "javascript", "js" inside "next.js", or "art" inside "partner".
 */
export function hasTokenMatch(textLower: string, term: string): boolean {
  const normalized = term.toLowerCase();
  const escaped = escapeRegex(normalized);
  // If term doesn't begin with '.', block a preceding '.' so "next.js" / "node.js" never match "js".
  const prefixGuard = normalized.startsWith('.')
    ? '(?:^|[^a-z0-9_+#])'
    : '(?:^|[^a-z0-9_+#.])';
  // Allow sentence-ending period (e.g. "GraphQL.") while still blocking ".js"/".net" collisions.
  const re = new RegExp(
    `${prefixGuard}${escaped}(?=$|[^a-z0-9_+#.]|\\.(?![a-z0-9]))`,
    'i',
  );
  return re.test(textLower);
}

function canonicalizeSkill(raw: string): string {
  const lower = raw.toLowerCase().trim();
  return SKILL_SYNONYMS[lower] ?? lower;
}

/**
 * Prioritize requirements/skills sections of long JDs over EEO/company overview boilerplate.
 */
function prioritizeJdText(jdText: string): string {
  const reqMatch = jdText.match(
    /(?:requirements|qualifications|what\s+you(?:'ll|\s+will)\s+(?:bring|need)|must\s+have|skills\s*(?:&|and)\s*experience|technical\s+skills|who\s+you\s+are)[\s\S]*/i,
  );
  if (reqMatch && reqMatch[0].length >= 150) {
    // Strip trailing EEO boilerplate if present
    const trimmed = reqMatch[0].replace(
      /(?:equal\s+opportunity\s+employer|we\s+are\s+an\s+equal\s+opportunity|e-?verify|reasonable\s+accommodations)[\s\S]*/i,
      '',
    );
    if (trimmed.length >= 120) return trimmed;
  }
  return jdText;
}

function extractCanonicalSkills(text: string): Set<string> {
  const lower = text.toLowerCase();
  const found = new Set<string>();

  for (const skill of CANONICAL_SKILLS) {
    if (hasTokenMatch(lower, skill)) {
      found.add(canonicalizeSkill(skill));
    }
  }
  for (const [alias, canonical] of Object.entries(SKILL_SYNONYMS)) {
    if (hasTokenMatch(lower, alias)) {
      found.add(canonical);
    }
  }
  return found;
}

function hasUnbalancedOrStrayBrackets(s: string): boolean {
  if (/[()[\]{}]/.test(s)) return true;
  return false;
}

/**
 * Returns true if candidate phrase is a redundant compound wrapper around or sub-token
 * of an already-extracted canonical skill (e.g. "postgresql schemas" when "postgresql"
 * is already extracted, or "github" when "github actions" is already extracted).
 */
function overlapsCanonicalSkill(candidate: string, canonicalSet: Set<string>): boolean {
  for (const skill of canonicalSet) {
    if (candidate === skill) return true;
    // Candidate wraps a canonical skill (e.g. "postgresql schemas", "datadog observability")
    if (hasTokenMatch(candidate, skill)) return true;
    // Candidate is a sub-token of a multi-word canonical skill (e.g. "github" inside "github actions")
    if (skill.includes(' ') && hasTokenMatch(skill, candidate)) return true;
  }
  return false;
}

function extractDomainPhrases(text: string, exclude: Set<string>): string[] {
  // Replace brackets/parentheses with commas so parenthetical skills split cleanly
  // without producing unbalanced fragments like "ci/cd (github actions".
  const normalizedInput = text
    .replace(FILLER_HYPHEN_RE, ' ')
    .replace(/[()[\]{}]/g, ', ')
    .replace(/\s+/g, ' ');

  const doc = nlp(normalizedInput);
  const rawPhrases: string[] = [
    ...(doc.topics().out('array') as string[]),
    ...(doc.nouns().out('array') as string[]),
  ];

  const freq = new Map<string, number>();

  for (const phrase of rawPhrases) {
    const cleaned = phrase
      .toLowerCase()
      .replace(/^(?:and|or|the|a|an|with|in|of|for|to|our|your|their)\s+/i, '')
      .replace(/^[^a-z0-9+#]+|[^a-z0-9+#]+$/g, '')
      .replace(/[.,;:!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 3 || cleaned.length > 36) continue;
    if (/^\d+$/.test(cleaned)) continue;
    if (hasUnbalancedOrStrayBrackets(cleaned)) continue;

    const words = cleaned.split(' ');
    if (words.length > 3) continue;

    // Reject single generic words and any phrase that starts or ends with a noise word
    if (NOISE_WORDS.has(cleaned)) continue;
    if (NOISE_WORDS.has(words[0]) || NOISE_WORDS.has(words[words.length - 1])) continue;
    if (words.every((w) => NOISE_WORDS.has(w) || w.length < 3 || w === 'and' || w === 'or')) {
      continue;
    }

    // For non-canonical extras, require multi-word domain phrases (2-3 clean words)
    // so standalone generic nouns never leak as fake missing skills.
    if (words.length < 2) continue;

    const canonical = canonicalizeSkill(cleaned);
    if (exclude.has(canonical)) continue;
    if (overlapsCanonicalSkill(canonical, exclude)) continue;

    freq.set(canonical, (freq.get(canonical) ?? 0) + 1);
  }

  // Sort by frequency descending so repeated JD domain concepts rank above one-off nouns
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term)
    .slice(0, 15);
}

/**
 * Calibrated deterministic ATS analyzer ($0 marginal cost, zero LLM dependency).
 * Uses curated skill taxonomy + synonym canonicalization + exact token boundaries
 * + section-prioritized JD extraction. No artificial +15 score inflation.
 */
export async function analyzeLegacy(input: LegacyInput): Promise<LegacyResult> {
  const { resumeText, jdText } = input;
  if (!resumeText || !jdText) {
    throw new Error('Missing resumeText or jdText');
  }

  const prioritizedJd = prioritizeJdText(jdText);
  const jdSkills = extractCanonicalSkills(jdText);
  const resumeSkills = extractCanonicalSkills(resumeText);
  const resumeLower = resumeText.toLowerCase();

  // Extract additional clean multi-word domain phrases from prioritized JD (beyond curated skills)
  const jdDomainPhrases = extractDomainPhrases(prioritizedJd, jdSkills);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of jdSkills) {
    if (resumeSkills.has(skill) || hasTokenMatch(resumeLower, skill)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const matchedPhrases: string[] = [];
  const missingPhrases: string[] = [];

  for (const phrase of jdDomainPhrases) {
    if (hasTokenMatch(resumeLower, phrase)) {
      matchedPhrases.push(phrase);
    } else {
      missingPhrases.push(phrase);
    }
  }

  // Weighted calibrated score: 75% curated hard/business skills + 25% domain phrases
  const skillRatio =
    jdSkills.size > 0 ? matchedSkills.length / jdSkills.size : null;
  const phraseRatio =
    jdDomainPhrases.length > 0
      ? matchedPhrases.length / jdDomainPhrases.length
      : null;

  let rawRatio = 0;
  if (skillRatio !== null && phraseRatio !== null) {
    rawRatio = skillRatio * 0.75 + phraseRatio * 0.25;
  } else if (skillRatio !== null) {
    rawRatio = skillRatio;
  } else if (phraseRatio !== null) {
    rawRatio = phraseRatio;
  }

  const matchScore = Math.max(0, Math.min(100, Math.round(rawRatio * 100)));

  const matchedKeywords = [...matchedSkills, ...matchedPhrases].slice(0, 40);
  const missingKeywords = [...missingSkills, ...missingPhrases].slice(0, 40);
  const totalEvaluated = matchedKeywords.length + missingKeywords.length;

  const feedback =
    totalEvaluated > 0
      ? `Evaluated ${totalEvaluated} target terms from the job description (${jdSkills.size} hard/role skills, ${jdDomainPhrases.length} domain terms). Your resume matches ${matchedKeywords.length} of ${totalEvaluated} terms.${
          missingKeywords.length > 0
            ? ' Add verified missing skills to your Summary and Experience bullets.'
            : ' Strong keyword alignment detected across required skills.'
        }`
      : 'No distinct technical or role keywords were extracted from the job description. Paste the full Responsibilities and Qualifications sections for an accurate ATS score.';

  const fix =
    missingKeywords.length > 0
      ? `Prioritize adding authentic evidence for these top missing terms: ${missingKeywords.slice(0, 6).join(', ')}.`
      : 'Your keyword coverage is strong. Focus on adding quantified outcomes (metrics, scale, revenue, or latency improvements) to your recent bullets.';

  return {
    matchScore,
    matchedKeywords,
    missingKeywords,
    feedback,
    fix,
    meta: {
      engine: 'deterministic',
      degraded: false,
    },
  };
}
