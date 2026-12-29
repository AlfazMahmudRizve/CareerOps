'use client';

import { useState, useRef } from 'react';
import { FileUpload } from '@/components/optimization/FileUpload';
import { parsePdfFile } from '@/lib/pdf-parser';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

type EmbedCheckResult = {
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
  fix?: string;
  meta?: {
    engine: 'deterministic' | 'nim' | 'legacy';
    degraded: boolean;
    fallbackReason?: string;
  };
};

const SERVICE_UNAVAILABLE_MSG =
  'The resume checker service is temporarily unavailable. Please try again in a moment.';

function getBand(score: number): {
  label: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
} {
  if (score >= 80) {
    return {
      label: 'Strong Match',
      textClass: 'text-emerald-400',
      borderClass: 'border-emerald-500/40',
      bgClass: 'bg-emerald-500/10',
    };
  }
  if (score >= 50) {
    return {
      label: 'Moderate Match',
      textClass: 'text-amber-400',
      borderClass: 'border-amber-500/40',
      bgClass: 'bg-amber-500/10',
    };
  }
  return {
    label: 'Low Match',
    textClass: 'text-rose-400',
    borderClass: 'border-rose-500/40',
    bgClass: 'bg-rose-500/10',
  };
}

export function EmbedChecker() {
  const [uploadKey, setUploadKey] = useState(0);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [cachedResumeText, setCachedResumeText] = useState('');
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [jdText, setJdText] = useState('');

  const [isBusy, setIsBusy] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<EmbedCheckResult | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const jdWordCount = jdText.trim() ? jdText.trim().split(/\s+/).length : 0;

  const handleFileSelect = (file: File | null) => {
    setResumeFile(file);
    setCachedResumeText('');
    setResumeLabel(file ? file.name : null);
    setErrorMsg(null);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setResumeFile(null);
    setCachedResumeText('');
    setResumeLabel(null);
    setJdText('');
    setResult(null);
    setErrorMsg(null);
    setStatusLabel('');
    setIsBusy(false);
    setUploadKey((k) => k + 1);
  };

  const handleCheck = async () => {
    if (isBusy) return;

    if (!resumeFile && cachedResumeText.trim().length < 15) {
      setErrorMsg('Please upload a PDF resume before running a check.');
      return;
    }

    const trimmedJd = jdText.trim();
    if (!trimmedJd) {
      setErrorMsg('Please paste a job description before running a check.');
      return;
    }
    if (trimmedJd.length < 20) {
      setErrorMsg(
        'Please paste at least 20 characters of a job description before running a check.',
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsBusy(true);
    setErrorMsg(null);

    try {
      let resumeText = cachedResumeText;
      if (resumeText.trim().length < 15) {
        if (!resumeFile) {
          throw new Error('Please upload a PDF resume before running a check.');
        }
        setStatusLabel('Reading text from PDF...');
        resumeText = await parsePdfFile(resumeFile, controller.signal);
        setCachedResumeText(resumeText);
      }

      setStatusLabel('Matching resume skills against job description...');
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jdText: trimmedJd,
          mode: 'deterministic',
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (Partial<EmbedCheckResult> & { error?: string })
        | null;

      if (!response.ok) {
        if (response.status >= 500) {
          throw new Error(SERVICE_UNAVAILABLE_MSG);
        }
        throw new Error(
          payload?.error || `Check failed (HTTP ${response.status}). Please try again.`,
        );
      }

      setResult({
        matchScore: typeof payload?.matchScore === 'number' ? payload.matchScore : 0,
        matchedKeywords: Array.isArray(payload?.matchedKeywords)
          ? payload.matchedKeywords
          : [],
        missingKeywords: Array.isArray(payload?.missingKeywords)
          ? payload.missingKeywords
          : [],
        feedback: payload?.feedback || 'Check complete.',
        fix: payload?.fix || '',
        meta: payload?.meta || { engine: 'deterministic', degraded: false },
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (err instanceof TypeError) {
        setErrorMsg(SERVICE_UNAVAILABLE_MSG);
      } else {
        setErrorMsg(err instanceof Error ? err.message : SERVICE_UNAVAILABLE_MSG);
      }
    } finally {
      if (abortRef.current === controller) {
        setIsBusy(false);
        setStatusLabel('');
      }
    }
  };

  const band = result ? getBand(result.matchScore) : null;

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Input Panel */}
        <div className="min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                <span className="break-words">{errorMsg}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setErrorMsg(null)}
                className="shrink-0 rounded px-1.5 py-0.5 text-red-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                ✕
              </button>
            </div>
          )}

          <section className="space-y-2.5">
            <label
              htmlFor="optimize-resume-file"
              className="block text-base font-semibold text-white"
            >
              1. Upload Resume (PDF)
            </label>
            <FileUpload
              key={uploadKey}
              onFileSelect={handleFileSelect}
              selectedLabel={resumeLabel}
            />
          </section>

          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="embed-jd-input"
                className="text-base font-semibold text-white"
              >
                2. Job Description
              </label>
              <span
                className={cn(
                  'text-xs font-mono',
                  jdText.trim() && jdWordCount < 20 ? 'text-amber-400' : 'text-zinc-400',
                )}
              >
                {jdWordCount} {jdWordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <textarea
              id="embed-jd-input"
              rows={8}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              placeholder="Paste the job description (requirements, qualifications, and responsibilities)..."
              value={jdText}
              onChange={(e) => {
                setJdText(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
            />
          </section>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleCheck}
              disabled={isBusy}
              className={cn(
                'w-full sm:w-auto sm:flex-1 inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950',
                isBusy
                  ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed'
                  : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 cursor-pointer',
              )}
            >
              {isBusy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {statusLabel || 'Checking...'}
                </>
              ) : (
                'Check ATS Match'
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              <RotateCcw className="h-4 w-4" />
              Clear / Reset
            </button>
          </div>
        </div>

        {/* Results Panel */}
        <div className="min-w-0">
          {isBusy ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/60 p-10 text-center space-y-3"
            >
              <Loader2 className="h-8 w-8 text-emerald-400 animate-spin" />
              <p className="text-sm font-medium text-emerald-300">
                {statusLabel || 'Checking resume...'}
              </p>
            </div>
          ) : result && band ? (
            <section
              aria-label="ATS Match Results"
              className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6"
            >
              {/* Match Score */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-2',
                      band.borderClass,
                      band.bgClass,
                    )}
                  >
                    <span className={cn('text-2xl font-black leading-none', band.textClass)}>
                      {result.matchScore}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mt-0.5">
                      / 100
                    </span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-lg font-bold text-white">Match Score</h2>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                        band.borderClass,
                        band.bgClass,
                        band.textClass,
                      )}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {band.label}
                    </span>
                  </div>
                </div>

                <span className="inline-flex items-center rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300">
                  Deterministic keyword engine
                </span>
              </div>

              {/* Matched Skills */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Matched Skills ({result.matchedKeywords.length})
                </h3>
                {result.matchedKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.matchedKeywords.map((kw) => (
                      <span
                        key={`matched-${kw}`}
                        className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 break-words"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">No job description skills matched yet.</p>
                )}
              </div>

              {/* Missing Skills */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-rose-400 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4 shrink-0" />
                  Missing Skills ({result.missingKeywords.length})
                </h3>
                {result.missingKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.missingKeywords.map((kw) => (
                      <span
                        key={`missing-${kw}`}
                        className="inline-flex items-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 break-words"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">
                    All extracted job description skills were found in your resume.
                  </p>
                )}
              </div>

              {/* Summary */}
              {result.feedback && (
                <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Summary
                  </h3>
                  <p className="text-sm text-zinc-200 leading-relaxed break-words">
                    {result.feedback}
                  </p>
                </div>
              )}

              {/* Top Fix */}
              {result.fix && (
                <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Top Fix
                  </h3>
                  <p className="text-sm text-zinc-200 leading-relaxed break-words">
                    {result.fix}
                  </p>
                </div>
              )}

              <p className="text-xs text-zinc-400 border-t border-zinc-800 pt-3">
                Scored with the CareerOps deterministic keyword engine (no AI).
              </p>
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center space-y-2">
              <h2 className="text-base font-semibold text-white">ATS Match Results</h2>
              <p className="text-sm text-zinc-400 max-w-sm mx-auto">
                Upload a text-based PDF resume and paste a job description, then select
                &ldquo;Check ATS Match&rdquo; to see your match score, matched skills, and
                missing skills.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
