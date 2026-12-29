import { useState, useRef, useEffect, useCallback } from 'react';
import type { AnalyzerEngineMeta } from '@/lib/analyzer';

export type OptimizationResult = {
  matchScore: number;
  missingKeywords: string[];
  matchedKeywords: string[];
  feedback: string;
  fix?: string;
  rewriteBullets?: string[];
  meta?: AnalyzerEngineMeta;
};

export function useOptimization() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runOptimization = useCallback(
    async (resumeText: string, jdText: string): Promise<OptimizationResult | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, jdText }),
          signal: controller.signal,
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            (payload as { error?: string }).error ||
              `Analysis failed (HTTP ${response.status}). Please try again.`,
          );
        }

        const data = payload as Partial<OptimizationResult>;
        const normalized: OptimizationResult = {
          matchScore: typeof data.matchScore === 'number' ? data.matchScore : 0,
          missingKeywords: Array.isArray(data.missingKeywords) ? data.missingKeywords : [],
          matchedKeywords: Array.isArray(data.matchedKeywords) ? data.matchedKeywords : [],
          feedback: data.feedback || 'Analysis complete.',
          fix: data.fix || '',
          rewriteBullets: Array.isArray(data.rewriteBullets) ? data.rewriteBullets : [],
          meta: data.meta,
        };

        setResult(normalized);
        return normalized;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return null;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to analyze resume. Please check your connection and retry.';
        setError(msg);
        return null;
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  return {
    isLoading,
    result,
    setResult,
    error,
    clearError: () => setError(null),
    runOptimization,
  };
}
