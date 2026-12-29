import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ThemeProvider } from './providers';
import { ChromeShell } from '@/components/ui/ChromeShell';
import { cn } from '@/lib/utils';
import { safeJsonLd } from '@/lib/http';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');
const GA_ID = process.env.NODE_ENV === 'production' ? process.env.NEXT_PUBLIC_GA_ID?.trim() : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Free ATS Resume Builder & Scanner — CareerOps',
  description:
    'Stateless ATS resume scanner and builder with calibrated keyword gap analysis, PII-redacted STAR tailoring, and zero database retention.',
  authors: [{ name: 'Alfaz Mahmud Rizve', url: 'https://whoisalfaz.me' }],
  creator: 'Alfaz Mahmud Rizve',
  openGraph: {
    title: 'Free ATS Resume Builder & Scanner — CareerOps',
    description:
      'Stateless ATS resume scanner and builder with calibrated keyword gap analysis, PII-redacted STAR tailoring, and zero database retention.',
    url: SITE_URL,
    siteName: 'CareerOps',
    images: [
      {
        url: '/logo.png',
        width: 676,
        height: 369,
        alt: 'CareerOps ATS Resume Builder and Scanner',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free ATS Resume Builder & Scanner — CareerOps',
    description:
      'Stateless ATS resume scanner and builder with calibrated keyword gap analysis and zero database retention.',
    creator: '@whoisalfazz',
    images: ['/logo.png'],
  },
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

const globalGraphJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'CareerOps',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
      founder: {
        '@type': 'Person',
        '@id': `${SITE_URL}/#founder`,
        name: 'Alfaz Mahmud Rizve',
        url: 'https://whoisalfaz.me',
        sameAs: [
          'https://whoisalfaz.me',
          'https://www.linkedin.com/in/alfaz-mahmud-rizve/',
        ],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'CareerOps',
      url: SITE_URL,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('min-h-screen bg-background font-sans antialiased flex flex-col', inter.variable)}>
        {GA_ID && (
          <>
            <Script
              strategy="lazyOnload"
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            />
            <Script
              id="google-analytics"
              strategy="lazyOnload"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${GA_ID}', { anonymize_ip: true });
                `,
              }}
            />
          </>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(globalGraphJsonLd) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          disableTransitionOnChange
        >
          <ChromeShell>{children}</ChromeShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
