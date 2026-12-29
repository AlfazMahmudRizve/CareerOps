import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — CareerOps',
  description:
    'How CareerOps handles resume data: stateless zero-database processing, PII redaction before AI inference, browser LocalStorage drafts, and sub-processors.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 py-16 px-4 sm:px-6">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="border-b border-zinc-800 pb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-2">
            Legal &amp; Privacy
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-400">
            Last updated: December 29, 2026 &middot; Operator: Alfaz Mahmud Rizve (CareerOps)
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">1. Stateless Zero-Database Architecture</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            CareerOps does <strong>not</strong> store your uploaded PDFs, resume text, or job descriptions in a database or object bucket. All server-side parsing and analysis run ephemerally in memory during your active HTTP request and are discarded once the response is returned.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. How Resume Data Is Processed</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-300">
            <li>
              <strong>PDF Parsing &amp; Deterministic ATS Scanning:</strong> Uploaded PDFs are transmitted over HTTPS (TLS) to our stateless Next.js serverless API solely to extract layout-accurate text and compute ATS keyword coverage. Files are never written to permanent storage.
            </li>
            <li>
              <strong>Optional AI Resume Tailoring (PII-Redacted):</strong> When you invoke AI Tailoring, CareerOps automatically redacts direct contact identifiers (email addresses, phone numbers, LinkedIn/portfolio URLs) into temporary placeholders before sending resume text to third-party inference providers, then restores your contact details in the response.
            </li>
            <li>
              <strong>Browser Storage:</strong> Draft resumes created in the Resume Builder are saved locally in your browser&apos;s <code className="text-emerald-400">localStorage</code> (and scan results in <code className="text-emerald-400">sessionStorage</code>) so you don&apos;t lose edits on refresh. You can clear this data at any time via your browser settings or the Builder reset control.
            </li>
            <li>
              <strong>PDF Export:</strong> Final ATS PDF generation runs entirely inside your browser via client-side rendering.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. Sub-Processors &amp; Infrastructure</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Depending on which features you use, requests may pass through the following infrastructure providers:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-300">
            <li><strong>Vercel / Cloudflare:</strong> Stateless web hosting and edge network delivery.</li>
            <li><strong>Groq &amp; NVIDIA NIM:</strong> Third-party LLM inference APIs used only when AI analysis or AI STAR tailoring is triggered (receiving PII-redacted text). If you supply your own Groq API key (BYOK), requests go directly under your own Groq account terms.</li>
            <li><strong>Upstash Redis:</strong> Ephemeral IP/rate-limit counters only (no resume content is ever stored in Redis).</li>
            <li><strong>Analytics:</strong> When enabled in production, aggregate pageview telemetry is collected strictly to measure page performance—never resume contents, uploaded filenames, or job descriptions.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">4. Affiliate Links &amp; External Websites</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Some comparison guides or missing-skill course recommendations may contain affiliate links. Clicking an outbound link takes you to a third-party website governed by its own privacy policy. We never share your resume text with affiliate partners.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">5. Your Rights &amp; Contact</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Because CareerOps maintains no server-side database of user resumes, clearing your browser storage immediately removes all local drafts. For privacy inquiries, GDPR/CCPA requests, or data questions, contact{' '}
            <a
              href="https://whoisalfaz.me/contact"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 underline hover:text-emerald-300"
            >
              whoisalfaz.me/contact
            </a>
            .
          </p>
        </section>

        <footer className="pt-6 border-t border-zinc-800 flex gap-6 text-sm">
          <Link href="/terms" className="text-emerald-400 hover:underline">Terms of Service</Link>
          <Link href="/refund" className="text-emerald-400 hover:underline">Refund Policy</Link>
          <Link href="/optimize" className="text-zinc-400 hover:text-white">Back to ATS Scanner</Link>
        </footer>
      </article>
    </div>
  );
}
