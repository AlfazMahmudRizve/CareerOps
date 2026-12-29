import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Refund Policy — CareerOps',
  description:
    'Transparent refund terms for CareerOps digital resume template packs, passes, and review services.',
  alternates: { canonical: '/refund' },
};

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 py-16 px-4 sm:px-6">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="border-b border-zinc-800 pb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-2">
            Legal
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
            Refund Policy
          </h1>
          <p className="text-sm text-zinc-400">
            Last updated: December 29, 2026 &middot; Operator: Alfaz Mahmud Rizve (CareerOps)
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">1. Free Core Tools</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            CareerOps&apos;s core ATS Resume Scanner and ATS Resume Builder are free to use with no credit card required, so you can evaluate the product before purchasing any optional pack or upgrade.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">2. Digital Downloads &amp; One-Time Passes</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            If you purchase an optional digital template kit or one-time pass and experience a technical defect or are unsatisfied within <strong>7 days of purchase</strong> (and have not exhausted more than 25% of an AI credit pass), reach out with your order receipt for a full refund.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-white">3. How to Request a Refund</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Contact us via{' '}
            <a
              href="https://whoisalfaz.me/contact"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 underline hover:text-emerald-300"
            >
              whoisalfaz.me/contact
            </a>{' '}
            with your order ID and purchase email. Approved refunds are processed within 5–7 business days back to the original payment method.
          </p>
        </section>

        <footer className="pt-6 border-t border-zinc-800 flex gap-6 text-sm">
          <Link href="/privacy" className="text-emerald-400 hover:underline">Privacy Policy</Link>
          <Link href="/terms" className="text-emerald-400 hover:underline">Terms of Service</Link>
          <Link href="/optimize" className="text-zinc-400 hover:text-white">Back to ATS Scanner</Link>
        </footer>
      </article>
    </div>
  );
}
