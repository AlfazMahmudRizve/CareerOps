import Link from 'next/link';
import { ArrowRight, ShieldCheck, Linkedin, Youtube } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 text-zinc-300">
      <div className="mx-auto max-w-7xl px-6 py-14 lg:px-8">
        <h2 className="sr-only">Footer navigation</h2>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-xl text-white">
                Career<span className="text-emerald-400">Ops</span>
              </span>
            </Link>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Stateless, zero-database ATS resume scanner and single-column PDF builder with PII-redacted STAR tailoring.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <a
                href="https://www.linkedin.com/in/alfaz-mahmud-rizve/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-white transition-colors"
                aria-label="Alfaz Mahmud Rizve on LinkedIn"
              >
                <Linkedin size={18} />
              </a>
              <a
                href="https://www.youtube.com/@whoisalfazz"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-white transition-colors"
                aria-label="Alfaz Mahmud Rizve on YouTube"
              >
                <Youtube size={18} />
              </a>
            </div>
          </div>

          {/* Core Tools */}
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              ATS Tools
            </h3>
            <ul role="list" className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/optimize" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  ATS Resume Keyword Scanner
                </Link>
              </li>
              <li>
                <Link href="/build" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  Single-Column Resume Builder
                </Link>
              </li>
              <li>
                <Link href="/templates" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  Role-Specific ATS Templates
                </Link>
              </li>
            </ul>
          </div>

          {/* Guides & Comparisons */}
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Guides &amp; Comparisons
            </h3>
            <ul role="list" className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/vs/jobscan-alternative" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  Jobscan Alternative (2026)
                </Link>
              </li>
              <li>
                <Link href="/ats/workday-resume-scanner" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  Workday ATS Resume Guide
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-zinc-400 hover:text-emerald-400 transition-colors">
                  ATS Engineering Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Job-Seeker CTA + Legal */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-400" />
              Ready to Check Your ATS Score?
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Run a free calibrated keyword gap scan against your target job description in seconds.
            </p>
            <Link
              href="/optimize"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-colors"
            >
              Scan Resume Free <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="mt-12 border-t border-zinc-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <p>
            &copy; {new Date().getFullYear()} CareerOps &middot; Built by{' '}
            <a
              href="https://whoisalfaz.me"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-200 hover:text-emerald-400 underline underline-offset-4"
            >
              Alfaz Mahmud Rizve
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-emerald-400 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-emerald-400 transition-colors">
              Terms of Service
            </Link>
            <Link href="/refund" className="hover:text-emerald-400 transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
