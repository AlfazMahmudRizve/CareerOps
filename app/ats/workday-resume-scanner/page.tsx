import { Metadata } from 'next';
import Link from 'next/link';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { safeJsonLd } from '@/lib/http';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'Workday ATS Resume Scanner & Guide (2026) | CareerOps',
  description:
    'Free Workday ATS resume scanner and single-column formatting guide. Test keyword alignment, avoid parsing errors, and export Workday-ready PDFs.',
  alternates: {
    canonical: `${SITE_URL}/ats/workday-resume-scanner`,
  },
  openGraph: {
    title: 'Workday ATS Resume Scanner & Guide (2026) | CareerOps',
    description:
      'Audit your resume against Workday ATS parsing rules and exact keyword requirements for free with stateless zero-DB processing.',
    url: `${SITE_URL}/ats/workday-resume-scanner`,
    siteName: 'CareerOps',
    type: 'article',
    images: [{ url: '/logo.png', width: 676, height: 369, alt: 'Workday ATS Resume Scanner' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Workday ATS Resume Scanner & Guide (2026) | CareerOps',
    description:
      'Audit your resume against Workday ATS parsing rules and exact keyword requirements for free.',
    images: ['/logo.png'],
  },
};

export default function WorkdayAtsScannerPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${SITE_URL}/ats/workday-resume-scanner#article`,
    mainEntityOfPage: `${SITE_URL}/ats/workday-resume-scanner`,
    url: `${SITE_URL}/ats/workday-resume-scanner`,
    headline: 'How to Pass Workday ATS Screening: 2026 Optimization Guide',
    description:
      'Technical formatting guide and free ATS resume scanner to optimize resumes for Workday Applicant Tracking Systems.',
    image: `${SITE_URL}/logo.png`,
    datePublished: '2026-08-05',
    dateModified: '2026-12-29',
    author: { '@id': `${SITE_URL}/#founder` },
    publisher: { '@id': `${SITE_URL}/#organization` },
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-emerald-500 selection:text-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-x-clip pt-16 pb-20 border-b border-white/10">
        <div className="container mx-auto px-4 md:px-6 relative z-10 max-w-5xl text-center space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Workday ATS Optimization Hub (2026)
          </span>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
            Workday ATS Resume Scanner &amp; Formatting Guide
          </h1>

          <p className="text-base md:text-lg text-zinc-300 max-w-3xl mx-auto leading-relaxed">
            Workday powers hiring workflows across a large share of Fortune 500 enterprises. Audit your resume&apos;s parsing structure and exact keyword overlap for free before you apply.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/optimize"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-xl shadow-emerald-500/20 transition-colors"
            >
              Scan Resume Against Workday Rules
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/templates"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 hover:bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white transition-colors"
            >
              Browse ATS Templates
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Golden Rules */}
      <section className="py-16 container mx-auto px-4 md:px-6 max-w-5xl space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold">The 4 Golden Rules of Workday ATS Compliance</h2>
          <p className="text-sm text-zinc-400">Keep your resume cleanly structured so Workday auto-fills every field accurately.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">1. Single-Column Layout Only</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Workday parses text linearly top-to-bottom. Multi-column resumes often merge sidebar dates or skills into the wrong job history fields.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">2. Exact Skill &amp; Alias Alignment</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Include both the exact phrase used in the job posting and common abbreviations where natural (e.g., &ldquo;Kubernetes (K8s)&rdquo;, &ldquo;PostgreSQL&rdquo;).
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">3. Standard Section Headings</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Use predictable headings: &ldquo;Work Experience&rdquo;, &ldquo;Education&rdquo;, and &ldquo;Skills&rdquo;. Creative headings like &ldquo;My Journey&rdquo; confuse field classifiers.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">4. Text-Based PDFs Without Graphics</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Export selectable text PDFs without skill-bar graphics, headshots, or embedded tables so text extractors capture 100% of your achievements.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 container mx-auto px-4 text-center">
        <div className="max-w-3xl mx-auto rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-zinc-900 to-zinc-950 p-10 space-y-5 shadow-2xl">
          <h2 className="text-2xl md:text-3xl font-extrabold text-white">Test Your Resume for Workday Readiness</h2>
          <p className="text-sm text-zinc-300 max-w-xl mx-auto">
            Run our free calibrated keyword gap scanner and rebuild your resume into a clean single-column ATS PDF.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/optimize"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-8 py-3.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              Run Free Workday Audit <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/vs/jobscan-alternative"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-900 transition-colors"
            >
              Compare vs. Jobscan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
