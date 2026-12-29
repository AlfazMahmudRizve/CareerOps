import type { Metadata } from 'next';
import { Hero } from '@/components/landing/Hero';
import { Features } from '@/components/landing/Features';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { Faqs } from '@/components/landing/Faqs';
import { AboutAuthor } from '@/components/landing/AboutAuthor';
import { safeJsonLd } from '@/lib/http';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

const softwareAppJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#app`,
  name: 'CareerOps ATS Resume Scanner & Builder',
  url: SITE_URL,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Calibrated ATS Resume Keyword Gap Scanner',
    'Single-Column Workday & Taleo ATS PDF Builder',
    'Stateless Zero-Database Processing with PII Redaction',
    'Optional AI STAR Bullet Tailoring with Fact Verification',
  ],
  publisher: { '@id': `${SITE_URL}/#organization` },
};

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareAppJsonLd) }}
      />
      <Hero />
      <Features />
      <HowItWorks />
      <Faqs />
      <AboutAuthor />
    </div>
  );
}
