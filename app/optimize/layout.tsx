import { Metadata } from 'next';

const title = 'ATS Resume Keyword Gap Scanner | CareerOps';
const description =
  'Upload your PDF resume and paste a target job description for calibrated ATS keyword scoring, missing hard-skill diagnostics, and PII-redacted STAR tailoring.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/optimize' },
  openGraph: {
    title,
    description,
    url: '/optimize',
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

export default function OptimizeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
