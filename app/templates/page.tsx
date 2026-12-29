import Link from 'next/link';
import { ChevronRight, FileText, Briefcase, Code, BarChart, Server } from 'lucide-react';
import { ROLE_DATA } from '@/lib/role-data';

const ROLE_CARDS = [
  { slug: 'software-engineer', icon: Code, category: 'Engineering' },
  { slug: 'devops-engineer', icon: Server, category: 'Cloud & Infrastructure' },
  { slug: 'product-manager', icon: Briefcase, category: 'Product Management' },
  { slug: 'data-scientist', icon: BarChart, category: 'Data & Machine Learning' },
];

export default function TemplatesPage() {
  return (
    <div className="py-20 sm:py-28 bg-background">
      <div className="mx-auto max-w-5xl px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-4">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Single-Column Workday-Safe Layouts
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            ATS-Optimized Resume Templates
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-zinc-400">
            Start from a verified role template with curated ATS skills and single-column PDF export—zero paywalls, zero database retention.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
          {ROLE_CARDS.map(({ slug, icon: Icon, category }) => {
            const info = ROLE_DATA[slug];
            if (!info) return null;
            return (
              <Link
                key={slug}
                href={`/templates/${slug}-resume`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 hover:border-emerald-500/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {category}
                    </span>
                    <ChevronRight className="h-4 w-4 text-zinc-500 group-hover:text-emerald-400 transition-colors" />
                  </div>
                  <h2 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center gap-2">
                    <FileText className="h-4 w-4 text-zinc-500" />
                    {info.title} Resume Template
                  </h2>
                  <p className="text-sm text-zinc-400 line-clamp-2">{info.summary}</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {info.keywords.slice(0, 4).map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-zinc-950 border border-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
