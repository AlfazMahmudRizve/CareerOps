import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CareerOps Embed',
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

export default function EmbedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-0 bg-zinc-950 text-zinc-100">{children}</div>;
}
