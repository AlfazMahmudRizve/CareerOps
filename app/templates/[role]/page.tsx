import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Target, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import { ROLE_DATA } from '@/lib/role-data';
import { safeJsonLd } from '@/lib/http';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

type Props = {
  params: { role: string };
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ROLE_DATA).map((slug) => ({
    role: `${slug}-resume`,
  }));
}

function resolveRole(paramRole: string) {
  if (!paramRole.endsWith('-resume')) return null;
  const slug = paramRole.slice(0, -'-resume'.length);
  const info = ROLE_DATA[slug];
  if (!info) return null;
  return { slug, info };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const match = resolveRole(params.role);
  if (!match) return {};

  const { info } = match;
  const title = `${info.title} ATS Resume Template | CareerOps`;
  const description = `Build a single-column ${info.title} ATS resume with verified role keywords, Workday-safe formatting, and zero database retention.`;
  const canonicalUrl = `${SITE_URL}/templates/${params.role}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'CareerOps',
      type: 'website',
      images: [{ url: '/logo.png', width: 676, height: 369, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/logo.png'],
    },
  };
}

export default function TemplateRolePage({ params }: Props) {
  const match = resolveRole(params.role);
  if (!match) {
    notFound();
  }

  const { slug: roleSlug, info: roleInfo } = match;
  const roleName = roleInfo.title;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Templates', item: `${SITE_URL}/templates` },
      { '@type': 'ListItem', position: 3, name: `${roleName} Resume`, item: `${SITE_URL}/templates/${params.role}` },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-x-clip py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-6 lg:px-8 text-center">
          <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400">
            Workday &amp; Greenhouse ATS-Safe Format
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            <span className="text-emerald-400">{roleName}</span> ATS Resume Template
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-zinc-300">
            Single-column linear PDF structure, curated {roleName} hard skills, and stateless zero-database editing.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={`/build?role=${roleSlug}`}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-7 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition-colors inline-flex items-center gap-2"
            >
              Use {roleName} Template <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/optimize"
              className="rounded-xl border border-zinc-700 hover:bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-zinc-100 transition-colors"
            >
              Scan Existing Resume
            </Link>
          </div>
        </div>
      </section>

      {/* Content & Keywords */}
      <section className="py-16 border-t border-zinc-800">
        <div className="mx-auto max-w-6xl px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-400" />
                Why {roleName} Resumes Fail ATS Parsing
              </h2>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Multi-column layouts, embedded skill bars, and decorative graphics often scramble reading order inside Workday and Taleo text extractors. Keeping sections linear and matching authentic role terminology ensures both the parser and hiring manager read your impact cleanly.
              </p>

              <h3 className="text-lg font-semibold text-white pt-4">
                Included in This {roleName} Base Template
              </h3>
              <ul className="space-y-3 text-sm text-zinc-300">
                {[
                  'Single-column US Letter & A4 PDF layout without graphics or tables.',
                  'Standardized section headers (Professional Summary, Work Experience, Skills, Education).',
                  `Pre-populated ${roleName} summary & core skills starter ready to customize.`,
                  'Instant browser-side PDF download with zero paywalls.',
                ].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-400" />
                ATS Checklist for {roleName}s
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {roleInfo.atsTips.map((tip) => (
                  <li key={tip} className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 text-sm text-zinc-300">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                Target {roleName} Keywords
              </h2>
              <div className="flex flex-wrap gap-2">
                {roleInfo.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs font-medium text-emerald-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs text-zinc-400 leading-relaxed">
                Weave only the skills you can back up with real project outcomes into your experience bullets and summary.
              </p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Stateless Privacy
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Drafts stay in your browser&apos;s LocalStorage and PDF generation runs locally. No resume database, no account required.
              </p>
              <Link
                href="/optimize"
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-2.5 rounded-lg text-xs font-bold transition-colors"
              >
                Scan Against a Job Description <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
