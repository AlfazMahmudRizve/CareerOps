import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — CareerOps',
  description:
    'How CareerOps handles resume data: stateless zero-database processing, deterministic ATS scoring, BYOK key handling on standalone pages, and sub-processors.',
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
            CareerOps does <strong>not</strong> store your uploaded PDFs, resume text, or job descriptions in a database, object bucket, queue, cache, or serverless temp file. All server-side parsing and analysis run ephemerally in memory during your active HTTP request and are discarded once the response is returned.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. How Resume Data Is Processed</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-300">
            <li>
              <strong>PDF Parsing &amp; Deterministic ATS Scanning:</strong> Uploaded PDFs are transmitted over HTTPS (TLS) to our stateless Next.js serverless API solely to extract text and compute deterministic ATS keyword coverage. Files are processed in memory and are never written to permanent storage. The embedded ATS checker (<code className="text-emerald-400">/embed/optimize</code>) runs strictly on this deterministic keyword engine with no third-party AI calls and no API key collection.
            </li>
            <li>
              <strong>Optional AI Resume Tailoring (Standalone Site Only):</strong> On the standalone CareerOps site (<code className="text-emerald-400">/optimize</code>), when you invoke optional AI Tailoring, CareerOps automatically redacts direct contact identifiers (email addresses, phone numbers, LinkedIn and HTTP/HTTPS URLs) using regex placeholders before sending resume text to third-party inference providers, then restores them in the response. Other text such as your name, location, and employer history is sent as-is. AI Tailoring is disabled in embedded checker views.
            </li>
            <li>
              <strong>BYOK Groq API Key Handling (Standalone Site Only):</strong> If you choose to supply your own Groq API key on the standalone <code className="text-emerald-400">/optimize</code> page, the key is transmitted over HTTPS in the <code className="text-emerald-400">x-groq-api-key</code> request header to the CareerOps serverless API (<code className="text-emerald-400">/api/tailor</code>). The server holds the key ephemerally in memory solely to send the <code className="text-emerald-400">Authorization: Bearer</code> header to Groq&apos;s API for that single request, then discards it immediately when the request completes. CareerOps does not store your key in any database, browser storage, or application log. Embedded checker views never request, accept, transmit, or store any API key.
            </li>
            <li>
              <strong>Browser Storage:</strong> Draft resumes created in the standalone Resume Builder are saved locally in your browser&apos;s <code className="text-emerald-400">localStorage</code>, and standalone <code className="text-emerald-400">/optimize</code> scans may use <code className="text-emerald-400">sessionStorage</code>. The embedded ATS checker (<code className="text-emerald-400">/embed/optimize</code>) writes zero keys to <code className="text-emerald-400">localStorage</code> or <code className="text-emerald-400">sessionStorage</code>—all state lives only in memory until cleared or closed.
            </li>
            <li>
              <strong>PDF Export:</strong> Final ATS PDF generation in the standalone Builder runs inside your browser via client-side rendering.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. Sub-Processors &amp; Infrastructure</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Depending on which features you use, requests may pass through the following infrastructure providers:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-300">
            <li><strong>Vercel:</strong> Stateless web hosting, global edge delivery, and Node.js serverless execution (primary function region: US East, <code className="text-emerald-400">iad1</code>).</li>
            <li><strong>Upstash Redis (when configured):</strong> Ephemeral rate-limit counters keyed by daily-salted SHA-256 IP hashes only (no raw IP addresses and no resume content are stored).</li>
            <li><strong>Groq &amp; NVIDIA NIM (Standalone AI Features Only):</strong> Third-party LLM inference APIs used only when optional AI features are explicitly triggered on standalone CareerOps routes—never on the embedded deterministic ATS checker.</li>
            <li><strong>Analytics:</strong> No analytics scripts load inside <code className="text-emerald-400">/embed/*</code> routes. On standalone CareerOps pages, if analytics is enabled in production, aggregate pageview telemetry never includes resume text, uploaded filenames, job descriptions, or match scores.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">4. Affiliate Links &amp; External Websites</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Some standalone comparison guides on CareerOps may contain affiliate links. The embedded ATS checker contains no affiliate links, course links, or email capture. Clicking an outbound link on standalone pages takes you to a third-party website governed by its own privacy policy. We never share your resume text with affiliate partners.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">5. Age Requirement</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            CareerOps and its embedded ATS resume checker are intended for individuals aged <strong>16 and older</strong>. We do not knowingly collect personal information from children under 16.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">6. Your Rights, Deletion &amp; Contact</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Because CareerOps maintains no server-side database or file store of user resumes, there are no stored resume records to retrieve or delete on our servers. Daily-salted SHA-256 rate-limit counters expire automatically within minutes, and platform HTTP/runtime logs maintained by Vercel rotate automatically under Vercel&apos;s plan retention window and cannot be selectively linked to an individual resume. Clearing your browser storage or clicking &ldquo;Clear / Reset&rdquo; immediately removes local session data.
          </p>
          <p className="text-sm leading-relaxed text-zinc-300">
            For privacy inquiries, access requests, or data questions, email{' '}
            <a
              href="mailto:contact@whoisalfaz.me"
              className="text-emerald-400 underline hover:text-emerald-300"
            >
              contact@whoisalfaz.me
            </a>{' '}
            or use the contact form at{' '}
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
