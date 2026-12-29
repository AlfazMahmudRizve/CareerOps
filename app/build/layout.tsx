import { Metadata } from 'next';

const title = 'Single-Column ATS Resume Builder | CareerOps';
const description =
  'Build and export a clean single-column Workday & Greenhouse ATS-ready PDF resume in US Letter or A4 directly in your browser—free, zero database storage.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/build' },
  openGraph: {
    title,
    description,
    url: '/build',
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

export default function BuildLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
