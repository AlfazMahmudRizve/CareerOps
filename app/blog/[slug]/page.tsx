import { getPostBySlug, getPosts } from '@/lib/mdx';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import remarkGfm from 'remark-gfm';
import { safeJsonLd } from '@/lib/http';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

export async function generateStaticParams() {
  const posts = getPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = getPostBySlug(params.slug);
  if (!post) return {};

  const canonicalUrl = `${SITE_URL}/blog/${params.slug}`;

  return {
    title: post.meta.title,
    description: post.meta.description,
    authors: [{ name: post.meta.author }],
    alternates: { canonical: canonicalUrl },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title: post.meta.title,
      description: post.meta.description,
      url: canonicalUrl,
      siteName: 'CareerOps',
      type: 'article',
      publishedTime: post.meta.publishDate,
      authors: [post.meta.author],
      images: [{ url: '/logo.png', width: 676, height: 369, alt: post.meta.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.meta.title,
      description: post.meta.description,
      images: ['/logo.png'],
    },
  };
}

const mdxComponents = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: (props: any) => (
    <div className="overflow-x-auto my-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-2 backdrop-blur-xl">
      <table className="w-full text-left text-sm text-zinc-300" {...props} />
    </div>
  ),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  thead: (props: any) => (
    <thead className="border-b border-white/10 bg-zinc-900/80 text-xs font-semibold uppercase tracking-wider text-emerald-400" {...props} />
  ),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  th: (props: any) => <th className="py-3.5 px-4 font-bold text-emerald-400" {...props} />,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  td: (props: any) => <td className="py-3 px-4 border-b border-white/5" {...props} />,
};

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();

  const wordCount = post.content.trim().split(/\s+/).filter(Boolean).length;
  const computedReadMinutes = Math.max(1, Math.round(wordCount / 220));
  const canonicalUrl = `${SITE_URL}/blog/${params.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: canonicalUrl,
    url: canonicalUrl,
    headline: post.meta.title,
    description: post.meta.description,
    image: `${SITE_URL}/logo.png`,
    wordCount,
    author: {
      '@type': 'Person',
      '@id': `${SITE_URL}/#founder`,
      name: post.meta.author,
      jobTitle: post.meta.authorRole,
      url: 'https://whoisalfaz.me',
      sameAs: [
        'https://whoisalfaz.me',
        'https://www.linkedin.com/in/alfaz-mahmud-rizve/',
      ],
    },
    publisher: { '@id': `${SITE_URL}/#organization` },
    datePublished: post.meta.publishDate,
    dateModified: '2026-12-29',
  };

  return (
    <article className="max-w-4xl mx-auto py-16 sm:py-20 px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <div className="mb-12">
        <Link
          href="/blog"
          className="inline-flex items-center text-sm font-medium text-zinc-400 hover:text-emerald-400 transition-colors mb-8"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Blog
        </Link>
        <div className="flex items-center gap-3 text-sm text-zinc-400 font-mono mb-5">
          <time dateTime={post.meta.publishDate}>{post.meta.publishDate}</time>
          <span>&middot;</span>
          <span>{computedReadMinutes} min read</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-white leading-tight mb-8">
          {post.meta.title}
        </h1>

        <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-xl">
          <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center shrink-0">
            <span className="text-emerald-400 font-bold text-lg">{post.meta.author.charAt(0)}</span>
          </div>
          <div>
            <p className="font-bold text-white text-base">{post.meta.author}</p>
            <p className="text-xs sm:text-sm text-zinc-400">{post.meta.authorRole}</p>
          </div>
        </div>
      </div>

      <div className="prose prose-invert prose-emerald max-w-none prose-headings:font-bold prose-a:text-emerald-400 hover:prose-a:text-emerald-300 prose-img:rounded-xl">
        <MDXRemote
          source={post.content}
          components={mdxComponents}
          options={{
            mdxOptions: {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              remarkPlugins: [remarkGfm as any],
            },
          }}
        />
      </div>

      <section className="mt-16 pt-8 border-t border-zinc-800 space-y-6">
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">
            Ready to test your resume with zero database retention?
          </h2>
          <p className="text-sm text-zinc-300 mb-6 max-w-xl mx-auto">
            Run a free calibrated ATS keyword gap scan with PII-redacted STAR tailoring and single-column PDF export.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/optimize"
              className="inline-block bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold px-7 py-3 rounded-xl text-sm transition-colors"
            >
              Start Free ATS Scan
            </Link>
            <Link
              href="/vs/jobscan-alternative"
              className="inline-block border border-zinc-700 hover:bg-zinc-900 text-zinc-100 font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
            >
              Compare vs. Jobscan
            </Link>
            <Link
              href="/ats/workday-resume-scanner"
              className="inline-block border border-zinc-700 hover:bg-zinc-900 text-zinc-100 font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
            >
              Workday ATS Guide
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
