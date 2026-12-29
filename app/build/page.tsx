'use client';

import { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { ResumeForm, type ResumeData } from '@/components/builder/ResumeForm';
import { ROLE_DATA } from '@/lib/role-data';
import { safeGetLocal, safeSetLocal, safeRemoveLocal } from '@/lib/storage';
import { Sparkles, X, FileText, Eye, RotateCcw } from 'lucide-react';
import dynamic from 'next/dynamic';

const ResumePreview = dynamic(
  () => import('@/components/builder/ResumePreview').then((mod) => mod.ResumePreview),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[400px] items-center justify-center p-8 text-sm text-zinc-400">
        Initializing ATS PDF Preview...
      </div>
    ),
  },
);

const STORAGE_KEY = 'careerops_resume_data';

const initialData: ResumeData = {
  fullName: '',
  professionalTitle: '',
  email: '',
  phone: '',
  linkedin: '',
  portfolio: '',
  summary: '',
  experience: [],
  education: [],
  projects: [],
  certifications: [],
  skills: '',
  includeRegionalProfile: false,
};

function hasUserContent(d: ResumeData | null): boolean {
  if (!d) return false;
  return Boolean(
    d.fullName?.trim() ||
      d.email?.trim() ||
      d.summary?.trim() ||
      d.skills?.trim() ||
      (d.experience && d.experience.length > 0),
  );
}

function BuildContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');

  const [resumeData, setResumeData] = useState<ResumeData>(initialData);
  const [previewData, setPreviewData] = useState<ResumeData>(initialData);
  const [formKey, setFormKey] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [appliedRole, setAppliedRole] = useState<string | null>(null);
  const [pendingRoleTemplate, setPendingRoleTemplate] = useState<{
    title: string;
    summary: string;
    skills: string;
  } | null>(null);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');

  // Hydrate once on mount or when ?role= changes
  useEffect(() => {
    const saved = safeGetLocal<ResumeData | null>(STORAGE_KEY, null);
    const normalizedRoleKey = roleParam?.replace(/-resume$/i, '') || '';
    const roleData = normalizedRoleKey
      ? ROLE_DATA[normalizedRoleKey as keyof typeof ROLE_DATA]
      : null;

    if (roleData && !hasUserContent(saved)) {
      const hydrated: ResumeData = {
        ...initialData,
        professionalTitle: roleData.title,
        summary: roleData.summary,
        skills: roleData.skills,
      };
      setResumeData(hydrated);
      setPreviewData(hydrated);
      setAppliedRole(roleData.title);
      setFormKey((k) => k + 1);
    } else if (saved) {
      const merged: ResumeData = { ...initialData, ...saved };
      setResumeData(merged);
      setPreviewData(merged);
      setFormKey((k) => k + 1);
      if (roleData) {
        setPendingRoleTemplate(roleData);
      }
    }
    setIsLoaded(true);
  }, [roleParam]);

  // Debounced preview + storage sync (eliminates keystroke PDF recompilation & INP lag)
  useEffect(() => {
    if (!isLoaded) return;
    const timer = setTimeout(() => {
      safeSetLocal(STORAGE_KEY, resumeData);
      setPreviewData(resumeData);
    }, 550);
    return () => clearTimeout(timer);
  }, [resumeData, isLoaded]);

  const handleApplyPendingTemplate = () => {
    if (!pendingRoleTemplate) return;
    const updated: ResumeData = {
      ...resumeData,
      professionalTitle: pendingRoleTemplate.title,
      summary: pendingRoleTemplate.summary,
      skills: pendingRoleTemplate.skills,
    };
    setResumeData(updated);
    setPreviewData(updated);
    setAppliedRole(pendingRoleTemplate.title);
    setPendingRoleTemplate(null);
    setFormKey((k) => k + 1);
  };

  const handleResetDraft = useCallback(() => {
    safeRemoveLocal(STORAGE_KEY);
    setResumeData(initialData);
    setPreviewData(initialData);
    setAppliedRole(null);
    setPendingRoleTemplate(null);
    setFormKey((k) => k + 1);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-64px)] lg:overflow-hidden bg-background">
      {/* Mobile Edit / Preview Switcher */}
      <div className="lg:hidden sticky top-16 z-30 flex items-center gap-2 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur px-4 py-2.5">
        <button
          type="button"
          onClick={() => setMobilePane('edit')}
          className={`flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === 'edit'
              ? 'bg-emerald-500 text-zinc-950'
              : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Edit Resume
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === 'preview'
              ? 'bg-emerald-500 text-zinc-950'
              : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
          }`}
        >
          <Eye className="h-3.5 w-3.5" /> Preview &amp; Download PDF
        </button>
      </div>

      {/* Left Panel: Form Editor */}
      <div
        className={`w-full lg:w-1/2 lg:overflow-y-auto lg:border-r border-zinc-800 bg-background ${
          mobilePane === 'preview' ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-bold text-white">ATS Resume Builder</h1>
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 px-2.5 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-900 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear Draft
            </button>
          </div>

          {pendingRoleTemplate && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <p className="text-amber-200">
                Apply the <strong>{pendingRoleTemplate.title}</strong> summary &amp; skills template? Your existing summary and skills will be replaced.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyPendingTemplate}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold"
                >
                  Apply Template
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRoleTemplate(null)}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                >
                  Keep Draft
                </button>
              </div>
            </div>
          )}

          {appliedRole && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="text-emerald-200">
                  <strong>{appliedRole}</strong> ATS template active. Edit any field to customize.
                </span>
              </div>
              <button
                type="button"
                aria-label="Dismiss template notice"
                onClick={() => setAppliedRole(null)}
                className="p-1 text-emerald-300 hover:text-white rounded"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <ResumeForm
            key={formKey}
            defaultValues={resumeData}
            onChange={setResumeData}
          />
        </div>
      </div>

      {/* Right Panel: Live Preview + Standalone Download PDF */}
      <div
        className={`w-full lg:w-1/2 min-h-[75vh] lg:min-h-0 bg-muted/40 ${
          mobilePane === 'edit' ? 'hidden lg:block' : 'block'
        }`}
      >
        <ResumePreview data={previewData} onResetDraft={handleResetDraft} />
      </div>
    </div>
  );
}

export default function BuildPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center font-mono text-sm text-emerald-400">
          Initializing ATS Resume Builder...
        </div>
      }
    >
      <BuildContent />
    </Suspense>
  );
}
