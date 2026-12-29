export type TailorInput = {
  resumeText: string;
  jdText: string;
  missingKeywords?: string[];
  /** Optional user-provided Groq API key (BYOK mode). */
  userGroqApiKey?: string;
  signal?: AbortSignal;
};

export type TailorEngineMeta = {
  engine: 'groq' | 'nim' | 'legacy';
  degraded: boolean;
  fallbackReason?: string;
  truncated?: boolean;
  piiRedacted?: boolean;
  byok?: boolean;
};

export interface TopGradeTailoredPayload {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    linkedin: string;
    portfolio: string;
  };
  summary: string;
  originalSummary: string;
  experience: Array<{
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    originalBullets: string[];
    bullets: string[];
  }>;
  education: Array<{
    school: string;
    degree: string;
    startDate: string;
    endDate: string;
    details: string;
  }>;
  projects: Array<{
    title: string;
    techStack: string;
    link: string;
    originalBullets: string[];
    bullets: string[];
  }>;
  skills: {
    technical: string[];
    tools: string[];
    soft: string[];
  };
  projectedScore: number;
  keywordMapping: Array<{ keyword: string; location: string }>;
  integratedKeywords: string[];
  /** Deterministic fact-check warnings comparing LLM output against original resumeText. */
  verificationWarnings?: string[];
  /** Engine diagnostics so UI never hides degraded fallback mode. */
  meta?: TailorEngineMeta;
}
