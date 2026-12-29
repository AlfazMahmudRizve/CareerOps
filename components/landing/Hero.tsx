import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative flex flex-col items-center justify-center py-20 text-center lg:py-28 overflow-x-clip">
      <div className="pointer-events-none absolute top-[-10%] left-1/2 -translate-x-1/2 w-[560px] h-[560px] bg-emerald-500/15 blur-[120px] rounded-full -z-10" />

      <div className="container px-4 md:px-6 z-10 max-w-4xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400 mb-6">
          <ShieldCheck className="h-3.5 w-3.5" />
          Stateless Zero-Database Architecture &middot; PII-Redacted AI
        </div>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl text-white">
          Automate Your <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
            ATS Resume Strategy
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-zinc-300 text-base sm:text-lg leading-relaxed">
          Scan your PDF against any job description for calibrated keyword gaps, verify every skill match, and export a clean single-column Workday-ready PDF—without storing your resume in a database.
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/optimize"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-500 px-8 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Scan Resume Free
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
          <Link
            href="/build"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/70 px-8 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Open ATS Builder
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-400">
          <Link href="/vs/jobscan-alternative" className="hover:text-emerald-400 underline underline-offset-4">
            Compare vs. Jobscan
          </Link>
          <Link href="/ats/workday-resume-scanner" className="hover:text-emerald-400 underline underline-offset-4">
            Workday ATS Guide
          </Link>
          <Link href="/templates" className="hover:text-emerald-400 underline underline-offset-4">
            ATS Resume Templates
          </Link>
        </div>
      </div>
    </section>
  );
}
