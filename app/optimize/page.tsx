'use client';

import { useState, useRef, useEffect } from 'react';
import { FileUpload } from '@/components/optimization/FileUpload';
import ResultsDashboard from '@/components/optimization/ResultsDashboard';
import { useOptimization, type OptimizationResult } from '@/hooks/useOptimization';
import { cn } from '@/lib/utils';
import { Sparkles, Loader2, FileSearch, PlayCircle, KeyRound, RotateCcw, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { parsePdfFile } from '@/lib/pdf-parser';
import { safeGetSession, safeSetSession } from '@/lib/storage';
import type { TopGradeTailoredPayload } from '@/lib/tailor/types';

const TailorWorkspaceModal = dynamic(
  () => import('@/components/optimization/TailorWorkspaceModal').then((mod) => mod.TailorWorkspaceModal),
  { ssr: false },
);

const SESSION_KEY = 'careerops_optimize_session_v1';

const SAMPLE_RESUME_TEXT = `Alex Rivera
alex.rivera@example.com | (555) 234-8910 | https://linkedin.com/in/alexrivera | https://github.com/alexrivera

SUMMARY
Full-Stack Software Engineer with 5+ years of experience building React, Next.js, TypeScript, and Node.js web applications. Focused on API performance, PostgreSQL database design, and automated testing.

WORK EXPERIENCE
Senior Software Engineer | Northstar Cloud | Jan 2022 - Present
- Built customer analytics dashboards in React, TypeScript, and Next.js serving 45,000 monthly active users.
- Reduced PostgreSQL query latency by 42% through composite indexing and Redis caching.
- Designed REST and GraphQL APIs in Node.js with automated CI/CD pipelines via GitHub Actions.

Software Engineer | BrightPath Digital | Jun 2019 - Dec 2021
- Developed responsive SaaS web interfaces with React, Tailwind CSS, and Jest unit tests.
- Migrated legacy monolith services to Docker containers on AWS EC2 and S3.

SKILLS
TypeScript, JavaScript, React, Next.js, Node.js, PostgreSQL, Redis, AWS, Docker, GitHub Actions, REST, GraphQL, Tailwind CSS, Jest

EDUCATION
B.S. in Computer Science | State University | 2015 - 2019`;

const SAMPLE_JD_TEXT = `Senior Full-Stack Engineer (Platform)

Requirements & Qualifications:
- 4+ years of production experience with TypeScript, React, Next.js, and Node.js.
- Strong experience designing PostgreSQL schemas, Redis caching layers, and GraphQL or REST APIs.
- Hands-on cloud infrastructure experience with AWS, Docker, Kubernetes, Terraform, and CI/CD (GitHub Actions).
- Experience with Playwright end-to-end testing, Datadog observability, and Microservices architecture.
- Familiarity with Python or Go is a plus.

Responsibilities:
- Architect scalable web applications and distributed backend APIs.
- Collaborate with product managers and designers to ship measurable Core Web Vitals improvements.`;

export default function OptimizePage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [cachedResumeText, setCachedResumeText] = useState<string>('');
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [jdText, setJdText] = useState('');
  const [byokGroqKey, setByokGroqKey] = useState('');
  const [showByok, setShowByok] = useState(false);

  const { isLoading, result, setResult, error: analyzeError, clearError, runOptimization } = useOptimization();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingState, setProcessingState] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // AI Tailor State
  const [isTailorOpen, setIsTailorOpen] = useState(false);
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [tailoredData, setTailoredData] = useState<TopGradeTailoredPayload | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Restore session state on reload
  useEffect(() => {
    const saved = safeGetSession<{
      jdText?: string;
      cachedResumeText?: string;
      resumeLabel?: string;
      result?: OptimizationResult | null;
      tailoredData?: TopGradeTailoredPayload | null;
    } | null>(SESSION_KEY, null);
    if (saved) {
      if (saved.jdText) setJdText(saved.jdText);
      if (saved.cachedResumeText) setCachedResumeText(saved.cachedResumeText);
      if (saved.resumeLabel) setResumeLabel(saved.resumeLabel);
      if (saved.result) setResult(saved.result);
      if (saved.tailoredData) setTailoredData(saved.tailoredData);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [setResult]);

  // Persist session state cleanly (excluding BYOK key!)
  useEffect(() => {
    if (!jdText && !cachedResumeText && !result) return;
    safeSetSession(SESSION_KEY, {
      jdText,
      cachedResumeText,
      resumeLabel,
      result,
      tailoredData,
    });
  }, [jdText, cachedResumeText, resumeLabel, result, tailoredData]);

  const jdWordCount = jdText.trim() ? jdText.trim().split(/\s+/).length : 0;
  const activeError = errorMsg || analyzeError;
  const busy = isSubmitting || isLoading;
  const hasResume = Boolean(resumeFile || cachedResumeText);
  const isReady = hasResume && jdText.trim().length >= 20 && !busy;

  const handleFileSelect = (file: File | null) => {
    setResumeFile(file);
    setCachedResumeText('');
    setResumeLabel(file ? file.name : null);
    setTailoredData(null);
    setErrorMsg(null);
    clearError();
  };

  const handleLoadSample = async () => {
    setResumeFile(null);
    setCachedResumeText(SAMPLE_RESUME_TEXT);
    setResumeLabel('Sample — Senior Full-Stack Engineer Resume');
    setJdText(SAMPLE_JD_TEXT);
    setTailoredData(null);
    setErrorMsg(null);
    clearError();

    setIsSubmitting(true);
    setProcessingState('Running calibrated ATS keyword analysis...');
    try {
      await runOptimization(SAMPLE_RESUME_TEXT, SAMPLE_JD_TEXT);
    } finally {
      setProcessingState('');
      setIsSubmitting(false);
    }
  };

  const getResumeText = async (signal?: AbortSignal): Promise<string> => {
    if (cachedResumeText.trim().length >= 15) {
      return cachedResumeText;
    }
    if (!resumeFile) {
      throw new Error('Please upload a PDF resume or load the sample resume first.');
    }
    const extracted = await parsePdfFile(resumeFile, signal);
    setCachedResumeText(extracted);
    return extracted;
  };

  const handleRun = async () => {
    if (!isReady) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsSubmitting(true);
    setErrorMsg(null);
    clearError();

    try {
      setProcessingState(cachedResumeText ? 'Analyzing resume against job description...' : 'Extracting layout-aware PDF text...');
      const resumeText = await getResumeText(controller.signal);

      setProcessingState('Scoring ATS keyword coverage...');
      await runOptimization(resumeText, jdText);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setErrorMsg(error instanceof Error ? error.message : 'Failed to process resume.');
    } finally {
      setProcessingState('');
      setIsSubmitting(false);
    }
  };

  const handleTailor = async () => {
    if (!hasResume || !jdText.trim() || isTailoring) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsTailorOpen(true);
    setIsTailoring(true);
    setTailorError(null);

    try {
      const resumeText = await getResumeText(controller.signal);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (byokGroqKey.trim()) {
        headers['x-groq-api-key'] = byokGroqKey.trim();
      }

      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          resumeText,
          jdText,
          missingKeywords: result?.missingKeywords || [],
        }),
        signal: controller.signal,
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          (payload as { error?: string }).error || `Tailoring failed (HTTP ${res.status}).`,
        );
      }

      setTailoredData(payload as TopGradeTailoredPayload);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setTailorError(err instanceof Error ? err.message : 'AI resume tailoring failed.');
    } finally {
      setIsTailoring(false);
    }
  };

  return (
    <div className="container min-h-screen py-8 sm:py-10 px-4 md:px-6">
      <header className="mb-8 border-b border-border/50 pb-6 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          ATS Resume Scanner &amp; Keyword Analyzer
        </h1>
        <p className="text-zinc-400 mt-2 text-sm sm:text-base max-w-2xl mx-auto">
          Upload a text-based PDF and paste your target job description for instant calibrated ATS scoring, missing skill diagnostics, and PII-redacted STAR tailoring.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Left Column: Inputs */}
        <div className="space-y-6 rounded-2xl border border-white/10 bg-zinc-950/80 p-5 sm:p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800/80">
            <span className="text-xs font-mono text-zinc-400">
              Stateless zero-DB processing
            </span>
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={busy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 transition-colors"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Try Sample Resume + JD
            </button>
          </div>

          {activeError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <span>{activeError}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => {
                  setErrorMsg(null);
                  clearError();
                }}
                className="text-red-300 hover:text-white font-bold px-1"
              >
                ✕
              </button>
            </div>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Upload Resume (PDF)</h2>
            <FileUpload onFileSelect={handleFileSelect} selectedLabel={resumeLabel} />
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="optimize-jd-input" className="text-lg font-semibold text-white">
                2. Target Job Description
              </label>
              {jdText && (
                <span
                  className={cn(
                    'text-xs font-mono',
                    jdWordCount < 20 ? 'text-amber-400' : 'text-zinc-400',
                  )}
                >
                  {jdWordCount} words {jdWordCount < 20 ? '(min 20 recommended)' : ''}
                </span>
              )}
            </div>
            <textarea
              id="optimize-jd-input"
              className="min-h-[200px] w-full rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              placeholder="Paste the full Responsibilities & Qualifications sections of the Job Description..."
              value={jdText}
              onChange={(e) => {
                setJdText(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
            />
          </section>

          {/* Optional BYOK Groq Key Toggle */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
            <button
              type="button"
              onClick={() => setShowByok(!showByok)}
              aria-expanded={showByok}
              className="flex items-center justify-between w-full text-xs text-zinc-400 hover:text-zinc-200"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                Optional: Use your own free Groq API key (unlimited AI tailoring)
              </span>
              <span>{showByok ? 'Hide' : 'Configure'}</span>
            </button>
            {showByok && (
              <div className="mt-3 space-y-1.5">
                <label htmlFor="byok-groq-key" className="sr-only">
                  Your Groq API key
                </label>
                <input
                  id="byok-groq-key"
                  type="password"
                  autoComplete="off"
                  value={byokGroqKey}
                  onChange={(e) => setByokGroqKey(e.target.value)}
                  placeholder="gsk_... (kept in memory only, never saved)"
                  className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                />
                <p className="text-[11px] text-zinc-400">
                  Sent over TLS only for your active tailor request. Never logged or stored.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleRun}
              disabled={!isReady}
              className={cn(
                'w-full inline-flex h-12 items-center justify-center rounded-xl text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                isReady
                  ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 cursor-pointer'
                  : 'bg-zinc-800 text-zinc-400 cursor-not-allowed',
              )}
            >
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {processingState || 'Analyzing...'}
                </>
              ) : (
                <>
                  Run ATS Gap Analysis <Sparkles className="ml-2 h-4 w-4" />
                </>
              )}
            </button>

            {!isReady && !busy && (
              <p className="text-xs text-center text-zinc-400">
                {!hasResume && jdText.trim().length < 20
                  ? 'Upload a PDF resume and paste a job description (20+ chars) — or click "Try Sample Resume + JD".'
                  : !hasResume
                    ? 'Upload a PDF resume (or load the sample) to run analysis.'
                    : 'Paste at least 20 characters of a target job description.'}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Report */}
        <div className="lg:pl-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">
              {busy || result ? 'ATS Intelligence Report' : 'Awaiting Input'}
            </h2>
            {activeError && !busy && hasResume && (
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retry Scan
              </button>
            )}
          </div>

          <AnimatePresence mode="wait">
            {busy ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                aria-live="polite"
                className="flex flex-col items-center justify-center p-14 space-y-5 bg-zinc-900/60 rounded-2xl border border-zinc-800"
              >
                <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
                <div className="space-y-1 text-center">
                  <p className="text-sm font-mono text-emerald-400">
                    {processingState || 'Analyzing resume...'}
                  </p>
                  <p className="text-xs text-zinc-400">
                    Running calibrated skill taxonomy &amp; keyword alignment
                  </p>
                </div>
              </motion.div>
            ) : result ? (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <ResultsDashboard data={result} onTailor={handleTailor} />
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-[380px] rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/40 flex items-center justify-center flex-col text-zinc-400 gap-4 px-6 text-center"
              >
                <FileSearch className="w-11 h-11 text-zinc-600" />
                <p className="text-sm max-w-sm">
                  Upload your resume and paste a job description to see your calibrated ATS score, missing skills, and tailored STAR rewrites.
                </p>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-700 hover:border-emerald-500/50 text-xs font-semibold text-zinc-200 hover:text-emerald-400 transition-colors"
                >
                  <PlayCircle className="h-4 w-4" />
                  Run Instant Sample Demo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <TailorWorkspaceModal
        isOpen={isTailorOpen}
        onClose={() => setIsTailorOpen(false)}
        data={tailoredData}
        isLoading={isTailoring}
        error={tailorError}
        onRetry={handleTailor}
        originalScore={result?.matchScore}
      />
    </div>
  );
}
