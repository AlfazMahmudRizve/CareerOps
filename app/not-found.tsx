import Link from 'next/link';
import { FileSearch, FileText, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center">
        <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-3">
          404 — Page Not Found
        </p>
        <h1 className="text-4xl font-bold text-white mb-4">
          This route doesn&apos;t exist
        </h1>
        <p className="text-zinc-400 mb-8">
          The resume template or page you requested could not be found. Jump straight into our ATS Resume Scanner or Builder below.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/optimize"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition-colors"
          >
            <FileSearch className="h-4 w-4" />
            ATS Resume Scanner
          </Link>
          <Link
            href="/build"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-100 font-medium text-sm transition-colors"
          >
            <FileText className="h-4 w-4" />
            Resume Builder
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-zinc-400 hover:text-white text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
