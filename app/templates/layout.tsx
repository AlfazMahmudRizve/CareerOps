import { Metadata } from 'next';

const title = 'ATS Resume Templates by Role | CareerOps';
const description =
  'Start from clean single-column ATS resume templates for Software Engineering, DevOps, Product Management, and Data Science with instant PDF download.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/templates' },
  openGraph: {
    title,
    description,
    url: '/templates',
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

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
