import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service — CareerOps',
  description:
    'Terms governing use of the CareerOps ATS Resume Scanner, Resume Builder, AI Tailoring tools, and digital products.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 py-16 px-4 sm:px-6">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="border-b border-zinc-800 pb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-2">
            Legal
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
            Terms of Service
          </h1>
          <p className="text-sm text-zinc-400">
            Last updated: December 29, 2026 &middot; Operator: Alfaz Mahmud Rizve (CareerOps)
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">1. Acceptance &amp; Service Description</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            By accessing or using CareerOps, you agree to these Terms. CareerOps provides automated ATS keyword scanning, resume building, and optional AI-assisted bullet tailoring tools designed to help candidates format and align resumes with job descriptions.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. User Responsibility &amp; Factual Accuracy</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            You retain 100% ownership of your resume content. Automated keyword recommendations and AI-tailored suggestions are drafting aids only—you are solely responsible for reviewing and verifying every claim, title, date, skill, and metric before submitting an application. CareerOps does not guarantee interviews, job offers, or passage of any specific employer&apos;s Applicant Tracking System.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. Acceptable Use &amp; Rate Limits</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            You agree not to abuse, scrape, overload, or attempt to bypass rate limits, prompt-injection guardrails, or upload restrictions on our API endpoints. Automated high-volume traffic or non-resume usage may be throttled or blocked.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">4. Paid Products &amp; Refunds</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Optional paid templates, packs, or services (when offered) are processed through our authorized Merchant of Record and are governed by our{' '}
            <Link href="/refund" className="text-emerald-400 underline">
              Refund Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">5. Disclaimer of Warranties</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            CareerOps is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind. To the maximum extent permitted by law, the operator shall not be liable for indirect, incidental, or consequential damages arising from your use of the service.
          </p>
        </section>

        <footer className="pt-6 border-t border-zinc-800 flex gap-6 text-sm">
          <Link href="/privacy" className="text-emerald-400 hover:underline">Privacy Policy</Link>
          <Link href="/refund" className="text-emerald-400 hover:underline">Refund Policy</Link>
          <Link href="/optimize" className="text-zinc-400 hover:text-white">Back to ATS Scanner</Link>
        </footer>
      </article>
    </div>
  );
}
