'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import {
  Plus,
  Trash2,
  Upload,
  Loader2,
  FileText,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Briefcase,
  Award,
  Code,
  Camera,
  X,
  AlertCircle,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { parsePdfFile } from '@/lib/pdf-parser';

export type ResumeData = {
  fullName: string;
  professionalTitle?: string;
  email: string;
  phone: string;
  linkedin: string;
  portfolio: string;
  profilePhoto?: string;
  includeRegionalProfile?: boolean;
  personalProfile?: {
    fatherName: string;
    motherName: string;
    nationality: string;
    dateOfBirth: string;
    address: string;
    gender: string;
    maritalStatus: string;
  };
  summary: string;
  experience: {
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  education: {
    school: string;
    degree: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  projects: {
    title: string;
    techStack: string;
    link: string;
    description: string;
  }[];
  certifications: {
    name: string;
    issuer: string;
    date: string;
  }[];
  skills: string;
};

interface ResumeFormProps {
  defaultValues: ResumeData;
  onChange: (data: ResumeData) => void;
}

/** Compress uploaded profile photo via canvas to <=256x256 JPEG (~15-25 KB) to prevent localStorage QuotaExceededError. */
function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ResumeForm({ defaultValues, onChange }: ResumeFormProps) {
  const [isImporting, setIsImporting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<string | undefined>(defaultValues.profilePhoto);
  const [includeRegional, setIncludeRegional] = useState<boolean>(
    Boolean(defaultValues.includeRegionalProfile),
  );
  const [showPhotoUpload, setShowPhotoUpload] = useState<boolean>(Boolean(defaultValues.profilePhoto));

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const profilePhotoRef = useRef(profilePhoto);
  profilePhotoRef.current = profilePhoto;
  const includeRegionalRef = useRef(includeRegional);
  includeRegionalRef.current = includeRegional;
  const importAbortRef = useRef<AbortController | null>(null);

  const { register, control, watch, reset } = useForm<ResumeData>({
    defaultValues,
  });

  // Subscribe cleanly via watch() so EVERY field & useFieldArray add/remove stays synced without resetting focus!
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const subscription = watch((values) => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        onChangeRef.current({
          ...(values as ResumeData),
          profilePhoto: profilePhotoRef.current,
          includeRegionalProfile: includeRegionalRef.current,
        });
      }, 220);
    });
    return () => {
      subscription.unsubscribe();
      if (debounceTimer) clearTimeout(debounceTimer);
      importAbortRef.current?.abort();
    };
  }, [watch]);

  const { fields: experienceFields, append: appendExperience, remove: removeExperience } = useFieldArray({
    control,
    name: 'experience',
  });
  const { fields: educationFields, append: appendEducation, remove: removeEducation } = useFieldArray({
    control,
    name: 'education',
  });
  const { fields: projectFields, append: appendProject, remove: removeProject } = useFieldArray({
    control,
    name: 'projects',
  });
  const { fields: certFields, append: appendCert, remove: removeCert } = useFieldArray({
    control,
    name: 'certifications',
  });

  const [sectionsOpen, setSectionsOpen] = useState({
    experience: true,
    education: true,
    projects: false,
    certifications: false,
    regional: Boolean(defaultValues.includeRegionalProfile),
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const emitImmediate = (overrides?: Partial<ResumeData>) => {
    const current = watch();
    onChangeRef.current({
      ...current,
      profilePhoto: profilePhotoRef.current,
      includeRegionalProfile: includeRegionalRef.current,
      ...overrides,
    });
  };

  const handleSmartImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    importAbortRef.current?.abort();
    const controller = new AbortController();
    importAbortRef.current = controller;

    setIsImporting(true);
    setFormError(null);

    try {
      const pdfText = await parsePdfFile(file, controller.signal);

      const structureResponse = await fetch('/api/structure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: pdfText }),
        signal: controller.signal,
      });

      const structured = await structureResponse.json().catch(() => ({}));
      if (!structureResponse.ok) {
        throw new Error(structured.error || 'Failed to structure resume data.');
      }

      const mappedData: ResumeData = {
        fullName: structured.personal?.fullName || '',
        professionalTitle: structured.personal?.professionalTitle || '',
        email: structured.personal?.email || '',
        phone: structured.personal?.phone || '',
        linkedin: structured.personal?.linkedin || '',
        portfolio: structured.personal?.portfolio || '',
        includeRegionalProfile: includeRegionalRef.current,
        profilePhoto: profilePhotoRef.current,
        personalProfile: {
          fatherName: structured.personalProfile?.fatherName || '',
          motherName: structured.personalProfile?.motherName || '',
          nationality: structured.personalProfile?.nationality || '',
          dateOfBirth: structured.personalProfile?.dateOfBirth || '',
          address: structured.personalProfile?.address || '',
          gender: structured.personalProfile?.gender || '',
          maritalStatus: structured.personalProfile?.maritalStatus || '',
        },
        summary: structured.personal?.summary || '',
        experience: Array.isArray(structured.experience) ? structured.experience : [],
        education: Array.isArray(structured.education) ? structured.education : [],
        projects: Array.isArray(structured.projects) ? structured.projects : [],
        certifications: Array.isArray(structured.certifications) ? structured.certifications : [],
        skills: structured.skills || '',
      };

      reset(mappedData);
      onChangeRef.current(mappedData);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setFormError(
        error instanceof Error ? error.message : 'Failed to import resume PDF.',
      );
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    if (file.size > 4 * 1024 * 1024) {
      setFormError('Photo must be under 4 MB.');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressPhotoToDataUrl(file);
      setProfilePhoto(compressed);
      profilePhotoRef.current = compressed;
      emitImmediate({ profilePhoto: compressed });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      e.target.value = '';
    }
  };

  const removePhoto = () => {
    setProfilePhoto(undefined);
    profilePhotoRef.current = undefined;
    emitImmediate({ profilePhoto: undefined });
  };

  const toggleRegionalProfile = (checked: boolean) => {
    setIncludeRegional(checked);
    includeRegionalRef.current = checked;
    setSectionsOpen((prev) => ({ ...prev, regional: checked }));
    emitImmediate({ includeRegionalProfile: checked });
  };

  return (
    <div className="space-y-7 pb-16">
      {formError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            {formError}
          </span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setFormError(null)}
            className="text-red-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Smart Import */}
      <div className="rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 p-5 text-center">
        <input
          type="file"
          id="resume-smart-import"
          className="sr-only"
          accept=".pdf,application/pdf"
          onChange={handleSmartImport}
        />
        <label
          htmlFor="resume-smart-import"
          className={cn(
            'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 shadow-sm transition-colors hover:bg-emerald-400',
            isImporting && 'opacity-60 pointer-events-none',
          )}
        >
          {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {isImporting ? 'Importing PDF...' : 'Smart Import from PDF'}
        </label>
        <p className="mt-2 text-xs text-zinc-400">
          Upload an existing text-based PDF resume to auto-populate all sections.
        </p>
      </div>

      <form className="space-y-7" onSubmit={(e) => e.preventDefault()}>
        {/* Personal Details */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" /> Contact &amp; Header
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="field-fullName" className="text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <Input id="field-fullName" {...register('fullName')} placeholder="Alex Rivera" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="field-professionalTitle" className="text-xs font-medium text-zinc-300">
                Headline / Target Title (Optional)
              </label>
              <Input
                id="field-professionalTitle"
                {...register('professionalTitle')}
                placeholder="Senior Full-Stack Engineer"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="field-email" className="text-xs font-medium text-zinc-300">
                Email
              </label>
              <Input id="field-email" type="email" {...register('email')} placeholder="alex@example.com" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="field-phone" className="text-xs font-medium text-zinc-300">
                Phone
              </label>
              <Input id="field-phone" type="tel" {...register('phone')} placeholder="+1 (555) 234-5678" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="field-linkedin" className="text-xs font-medium text-zinc-300">
                LinkedIn URL
              </label>
              <Input id="field-linkedin" {...register('linkedin')} placeholder="https://linkedin.com/in/username" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="field-portfolio" className="text-xs font-medium text-zinc-300">
                Portfolio / GitHub
              </label>
              <Input id="field-portfolio" {...register('portfolio')} placeholder="https://github.com/username" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="field-summary" className="text-xs font-medium text-zinc-300">
              Professional Summary
            </label>
            <Textarea
              id="field-summary"
              {...register('summary')}
              placeholder="2–3 crisp sentences highlighting domain expertise, stack, and measurable impact..."
              className="h-24"
            />
          </div>

          {/* Opt-in Photo (Off by default for US/EU ATS & EEOC compliance) */}
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-300 flex items-center gap-2">
                <Camera className="w-3.5 h-3.5 text-zinc-400" />
                Include Headshot Photo (not recommended for US/UK/EU ATS)
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !showPhotoUpload;
                  setShowPhotoUpload(next);
                  if (!next && profilePhoto) removePhoto();
                }}
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                {showPhotoUpload ? 'Remove / Hide' : 'Add Photo'}
              </button>
            </div>
            {showPhotoUpload && (
              <div className="mt-3 flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-lg border border-dashed border-zinc-700 bg-zinc-950 flex items-center justify-center overflow-hidden group">
                  {profilePhoto ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={profilePhoto} alt="Uploaded profile headshot" width={64} height={64} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove profile photo"
                        onClick={removePhoto}
                        className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </>
                  ) : (
                    <Camera className="w-5 h-5 text-zinc-500" />
                  )}
                </div>
                <div>
                  <input
                    type="file"
                    id="photo-upload"
                    className="sr-only"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                  />
                  <label
                    htmlFor="photo-upload"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <Upload className="w-3 h-3" />
                    {profilePhoto ? 'Change Photo' : 'Upload Photo'}
                  </label>
                  <p className="mt-1 text-[11px] text-zinc-400">Auto-compressed locally to 256×256 JPEG.</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Work Experience */}
        <section className="space-y-4 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={sectionsOpen.experience}
              onClick={() => toggleSection('experience')}
              className="flex items-center gap-2 text-base font-semibold text-white hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded px-1"
            >
              <Briefcase className="w-4 h-4 text-emerald-400" />
              Work Experience ({experienceFields.length})
              {sectionsOpen.experience ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Add work experience entry"
              onClick={() => {
                appendExperience({ company: '', role: '', startDate: '', endDate: '', description: '' });
                setSectionsOpen((prev) => ({ ...prev, experience: true }));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Role
            </button>
          </div>

          {sectionsOpen.experience && (
            <div className="space-y-4">
              {experienceFields.map((field, index) => (
                <div key={field.id} className="relative rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-400">Role #{index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove work experience entry ${index + 1}`}
                      onClick={() => removeExperience(index)}
                      className="p-1 text-zinc-400 hover:text-red-400 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor={`exp-role-${index}`} className="text-xs text-zinc-400">Job Title</label>
                      <Input id={`exp-role-${index}`} {...register(`experience.${index}.role`)} placeholder="Senior Software Engineer" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`exp-company-${index}`} className="text-xs text-zinc-400">Company</label>
                      <Input id={`exp-company-${index}`} {...register(`experience.${index}.company`)} placeholder="Acme Corp" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`exp-start-${index}`} className="text-xs text-zinc-400">Start Date</label>
                      <Input id={`exp-start-${index}`} {...register(`experience.${index}.startDate`)} placeholder="Jan 2022" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`exp-end-${index}`} className="text-xs text-zinc-400">End Date</label>
                      <Input id={`exp-end-${index}`} {...register(`experience.${index}.endDate`)} placeholder="Present" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`exp-desc-${index}`} className="text-xs text-zinc-400">
                      Achievements (one bullet per line)
                    </label>
                    <Textarea
                      id={`exp-desc-${index}`}
                      {...register(`experience.${index}.description`)}
                      placeholder="Reduced API p95 latency by 40% by implementing Redis caching..."
                      className="h-28"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Skills */}
        <section className="space-y-3 border-t border-zinc-800 pt-5">
          <label htmlFor="field-skills" className="text-base font-semibold text-white block">
            Core Skills (comma separated)
          </label>
          <Textarea
            id="field-skills"
            {...register('skills')}
            placeholder="TypeScript, React, Next.js, Node.js, PostgreSQL, AWS, Docker, Kubernetes..."
            className="h-20"
          />
        </section>

        {/* Education */}
        <section className="space-y-4 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={sectionsOpen.education}
              onClick={() => toggleSection('education')}
              className="flex items-center gap-2 text-base font-semibold text-white hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded px-1"
            >
              <GraduationCap className="w-4 h-4 text-emerald-400" />
              Education ({educationFields.length})
              {sectionsOpen.education ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Add education entry"
              onClick={() => {
                appendEducation({ school: '', degree: '', startDate: '', endDate: '', description: '' });
                setSectionsOpen((prev) => ({ ...prev, education: true }));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Education
            </button>
          </div>

          {sectionsOpen.education && (
            <div className="space-y-4">
              {educationFields.map((field, index) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-400">Education #{index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove education entry ${index + 1}`}
                      onClick={() => removeEducation(index)}
                      className="p-1 text-zinc-400 hover:text-red-400 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor={`edu-school-${index}`} className="text-xs text-zinc-400">School / University</label>
                      <Input id={`edu-school-${index}`} {...register(`education.${index}.school`)} placeholder="State University" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`edu-degree-${index}`} className="text-xs text-zinc-400">Degree</label>
                      <Input id={`edu-degree-${index}`} {...register(`education.${index}.degree`)} placeholder="B.S. Computer Science" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`edu-start-${index}`} className="text-xs text-zinc-400">Start Year</label>
                      <Input id={`edu-start-${index}`} {...register(`education.${index}.startDate`)} placeholder="2017" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`edu-end-${index}`} className="text-xs text-zinc-400">End Year</label>
                      <Input id={`edu-end-${index}`} {...register(`education.${index}.endDate`)} placeholder="2021" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`edu-desc-${index}`} className="text-xs text-zinc-400">Honors / Relevant Coursework (Optional)</label>
                    <Input id={`edu-desc-${index}`} {...register(`education.${index}.description`)} placeholder="GPA 3.8, Dean's List" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Projects */}
        <section className="space-y-4 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={sectionsOpen.projects}
              onClick={() => toggleSection('projects')}
              className="flex items-center gap-2 text-base font-semibold text-white hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded px-1"
            >
              <Code className="w-4 h-4 text-emerald-400" />
              Projects ({projectFields.length})
              {sectionsOpen.projects ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Add project entry"
              onClick={() => {
                appendProject({ title: '', techStack: '', link: '', description: '' });
                setSectionsOpen((prev) => ({ ...prev, projects: true }));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Project
            </button>
          </div>

          {sectionsOpen.projects && (
            <div className="space-y-4">
              {projectFields.map((field, index) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-400">Project #{index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove project entry ${index + 1}`}
                      onClick={() => removeProject(index)}
                      className="p-1 text-zinc-400 hover:text-red-400 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor={`proj-title-${index}`} className="text-xs text-zinc-400">Project Name</label>
                      <Input id={`proj-title-${index}`} {...register(`projects.${index}.title`)} placeholder="Realtime Analytics Engine" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`proj-stack-${index}`} className="text-xs text-zinc-400">Tech Stack</label>
                      <Input id={`proj-stack-${index}`} {...register(`projects.${index}.techStack`)} placeholder="Next.js, TypeScript, Redis" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`proj-link-${index}`} className="text-xs text-zinc-400">URL (Optional)</label>
                    <Input id={`proj-link-${index}`} {...register(`projects.${index}.link`)} placeholder="https://github.com/..." />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={`proj-desc-${index}`} className="text-xs text-zinc-400">Impact Bullets</label>
                    <Textarea id={`proj-desc-${index}`} {...register(`projects.${index}.description`)} className="h-20" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Certifications */}
        <section className="space-y-4 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={sectionsOpen.certifications}
              onClick={() => toggleSection('certifications')}
              className="flex items-center gap-2 text-base font-semibold text-white hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded px-1"
            >
              <Award className="w-4 h-4 text-emerald-400" />
              Certifications ({certFields.length})
              {sectionsOpen.certifications ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Add certification entry"
              onClick={() => {
                appendCert({ name: '', issuer: '', date: '' });
                setSectionsOpen((prev) => ({ ...prev, certifications: true }));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Certification
            </button>
          </div>

          {sectionsOpen.certifications && (
            <div className="space-y-3">
              {certFields.map((field, index) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-400">Certification #{index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove certification entry ${index + 1}`}
                      onClick={() => removeCert(index)}
                      className="p-1 text-zinc-400 hover:text-red-400 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label htmlFor={`cert-name-${index}`} className="text-xs text-zinc-400">Name</label>
                      <Input id={`cert-name-${index}`} {...register(`certifications.${index}.name`)} placeholder="AWS Solutions Architect" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`cert-issuer-${index}`} className="text-xs text-zinc-400">Issuer</label>
                      <Input id={`cert-issuer-${index}`} {...register(`certifications.${index}.issuer`)} placeholder="Amazon Web Services" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`cert-date-${index}`} className="text-xs text-zinc-400">Year</label>
                      <Input id={`cert-date-${index}`} {...register(`certifications.${index}.date`)} placeholder="2025" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Opt-in Regional CV Fields (Hidden by default for US/UK/EU EEOC compliance) */}
        <section className="space-y-3 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
            <div>
              <label htmlFor="toggle-regional-cv" className="text-xs font-semibold text-zinc-200 block">
                Include Regional CV Details (Optional)
              </label>
              <p className="text-[11px] text-zinc-400">
                Leave OFF for US, UK, Canada &amp; EU applications (EEOC/GDPR best practice). Enable only for regions requiring DOB/Nationality/Parents&apos; names.
              </p>
            </div>
            <input
              id="toggle-regional-cv"
              type="checkbox"
              checked={includeRegional}
              onChange={(e) => toggleRegionalProfile(e.target.checked)}
              className="h-4 w-4 accent-emerald-500 rounded"
            />
          </div>

          {includeRegional && (
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
              <div className="space-y-1">
                <label htmlFor="reg-nationality" className="text-xs text-zinc-400">Nationality</label>
                <Input id="reg-nationality" {...register('personalProfile.nationality')} placeholder="e.g. Bangladeshi" />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-dob" className="text-xs text-zinc-400">Date of Birth</label>
                <Input id="reg-dob" {...register('personalProfile.dateOfBirth')} placeholder="YYYY-MM-DD" />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-father" className="text-xs text-zinc-400">Father&apos;s Name</label>
                <Input id="reg-father" {...register('personalProfile.fatherName')} />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-mother" className="text-xs text-zinc-400">Mother&apos;s Name</label>
                <Input id="reg-mother" {...register('personalProfile.motherName')} />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-gender" className="text-xs text-zinc-400">Gender</label>
                <Input id="reg-gender" {...register('personalProfile.gender')} />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-marital" className="text-xs text-zinc-400">Marital Status</label>
                <Input id="reg-marital" {...register('personalProfile.maritalStatus')} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="reg-address" className="text-xs text-zinc-400">Permanent Address</label>
                <Input id="reg-address" {...register('personalProfile.address')} />
              </div>
            </div>
          )}
        </section>
      </form>
    </div>
  );
}
