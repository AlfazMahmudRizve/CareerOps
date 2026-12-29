import { Metadata } from 'next';
import Link from 'next/link';
import { Check, Sparkles, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { safeJsonLd } from '@/lib/http';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'Best Free Jobscan Alternative (2026) — CareerOps',
  description:
    'Compare CareerOps vs. Jobscan: free calibrated ATS keyword scanning, single-column PDF builder, PII-redacted STAR tailoring, and zero DB retention.',
  alternates: {
    canonical: `${SITE_URL}/vs/jobscan-alternative`,
  },
  openGraph: {
    title: 'Best Free Jobscan Alternative (2026) — CareerOps',
    description:
      'Free calibrated ATS keyword scanning, single-column PDF builder, and PII-redacted STAR tailoring without $49.95/month subscriptions.',
    url: `${SITE_URL}/vs/jobscan-alternative`,
    siteName: 'CareerOps',
    type: 'website',
    images: [{ url: '/logo.png', width: 676, height: 369, alt: 'CareerOps vs Jobscan' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Best Free Jobscan Alternative (2026) — CareerOps',
    description:
      'Free calibrated ATS keyword scanning and PII-redacted STAR tailoring without $49.95/month subscriptions.',
    images: ['/logo.png'],
  },
};

export default function JobscanAlternativePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${SITE_URL}/vs/jobscan-alternative#webpage`,
    url: `${SITE_URL}/vs/jobscan-alternative`,
    name: 'Best Free Jobscan Alternative (2026) — CareerOps',
    description:
      'Feature and architecture comparison between Jobscan and CareerOps for ATS resume keyword matching and STAR tailoring.',
    datePublished: '2026-08-05',
    dateModified: '2026-12-29',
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
            2026 ATS Tool Comparison
          </span>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
            The Privacy-First Free Jobscan Alternative
          </h1>

          <p className="text-base md:text-lg text-zinc-300 max-w-3xl mx-auto leading-relaxed">
            Skip recurring <span className="text-rose-400 font-bold">$49.95/month</span> resume scan subscriptions. CareerOps delivers calibrated ATS keyword matching, single-column PDF export, and PII-redacted STAR tailoring with zero database storage.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/optimize"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-xl shadow-emerald-500/20 transition-colors"
            >
              Analyze Your Resume Free Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/build"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 hover:bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white transition-colors"
            >
              Try ATS Resume Builder
            </Link>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16 container mx-auto px-4 md:px-6 max-w-5xl">
        <div className="text-center mb-10 space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold">CareerOps vs. Jobscan: Feature Breakdown</h2>
          <p className="text-sm text-zinc-400">Side-by-side comparison of pricing, privacy architecture, and ATS parsing.</p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/50">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="border-b border-white/10 bg-zinc-900/80 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-4 px-6">Feature / Capability</th>
                <th className="py-4 px-6 text-emerald-400 font-bold">CareerOps</th>
                <th className="py-4 px-6 text-zinc-400">Jobscan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <tr>
                <td className="py-4 px-6 font-medium text-white">Core ATS Keyword Scanner</td>
                <td className="py-4 px-6 font-bold text-emerald-400">$0 Unlimited (No Account)</td>
                <td className="py-4 px-6 text-rose-400">$49.95/mo after 5 scans</td>
              </tr>
              <tr>
                <td className="py-4 px-6 font-medium text-white">AI STAR Tailoring</td>
                <td className="py-4 px-6 text-emerald-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-emerald-400 shrink-0" />
                    Free Daily + BYOK Groq Key
                  </span>
                </td>
                <td className="py-4 px-6 text-zinc-400">Paid Subscription Tier</td>
              </tr>
              <tr>
                <td className="py-4 px-6 font-medium text-white">PDF Parsing Engine</td>
                <td className="py-4 px-6 text-emerald-400 font-semibold">Layout-Aware Multi-Column + Scan Detection</td>
                <td className="py-4 px-6 text-zinc-400">Proprietary Server Parser</td>
              </tr>
              <tr>
                <td className="py-4 px-6 font-medium text-white">Privacy &amp; Data Retention</td>
                <td className="py-4 px-6 text-emerald-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    Zero Database + PII-Redacted AI
                  </span>
                </td>
                <td className="py-4 px-6 text-zinc-400">Account-Stored Resume DB</td>
              </tr>
              <tr>
                <td className="py-4 px-6 font-medium text-white">Hallucination Fact Verification</td>
                <td className="py-4 px-6 text-emerald-400 font-semibold">Post-LLM Employer &amp; Metric Diff Check</td>
                <td className="py-4 px-6 text-zinc-400">Manual Review</td>
              </tr>
              <tr>
                <td className="py-4 px-6 font-medium text-white">Single-Column ATS PDF Export</td>
                <td className="py-4 px-6 text-emerald-400"><Check className="h-5 w-5 text-emerald-400" /></td>
                <td className="py-4 px-6 text-zinc-400"><Check className="h-5 w-5 text-emerald-400" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 bg-zinc-900/40 border-t border-white/5">
        <div className="container mx-auto px-4 md:px-6 max-w-4xl space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold">Frequently Asked Questions</h2>
            <p className="text-sm text-zinc-400">Key differences when switching from Jobscan to CareerOps.</p>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-2">
              <h3 className="text-base font-bold text-white">What makes CareerOps a strong free alternative to Jobscan?</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                CareerOps gives you unlimited calibrated ATS keyword matching, a single-column US Letter &amp; A4 PDF builder, and optional PII-redacted STAR bullet tailoring without requiring a credit card or monthly subscription.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-2">
              <h3 className="text-base font-bold text-white">Does CareerOps store or sell my resume data?</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                No. CareerOps has no user resume database. PDF parsing and ATS scoring execute ephemerally in memory, and direct contact details are redacted before optional AI tailoring. See our{' '}
                <Link href="/privacy" className="text-emerald-400 underline">
                  Privacy Policy
                </Link>{' '}
                for full details.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-2">
              <h3 className="text-base font-bold text-white">Is CareerOps really free without a paywall?</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                Yes. Deterministic ATS scanning and the ATS PDF Resume Builder are free with no signup. For heavy AI STAR tailoring, you can also paste your own free Groq API key for unlimited runs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 container mx-auto px-4 text-center">
        <div className="max-w-3xl mx-auto rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-zinc-900 to-zinc-950 p-10 space-y-5 shadow-2xl">
          <h2 className="text-2xl md:text-3xl font-extrabold text-white">Ready to Check Your ATS Match Free?</h2>
          <p className="text-sm text-zinc-300 max-w-xl mx-auto">
            Upload your PDF resume and paste a target job description to uncover missing hard skills and export a clean Workday-ready PDF.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/optimize"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-8 py-3.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              Start Free Resume Match <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/ats/workday-resume-scanner"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-900 transition-colors"
            >
              Read Workday ATS Guide
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
