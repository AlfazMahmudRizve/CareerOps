/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';

const embedAllowedOrigins = (
  process.env.EMBED_ALLOWED_ORIGINS || 'https://fasttools.me'
)
  .split(/\s+/)
  .filter((origin) => /^https:\/\/[a-z0-9.-]+$/i.test(origin))
  .join(' ') || 'https://fasttools.me';

const baseCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://www.googletagmanager.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "connect-src 'self' blob: data: https://api.groq.com https://*.google-analytics.com https://www.google-analytics.com https://*.analytics.google.com",
  "frame-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const embedCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob:",
  "font-src 'self' https://fonts.gstatic.com data:",
  "connect-src 'self'",
  "frame-src 'none'",
  "worker-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const sharedSecurityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(isDev
    ? []
    : [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]),
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse', '@firecrawl/pdf-inspector'],
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  async headers() {
    return [
      {
        source: '/((?!api|_next|embed).*)',
        headers: [
          ...sharedSecurityHeaders,
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Content-Security-Policy',
            value: `${baseCsp}; frame-ancestors 'self'`,
          },
        ],
      },
      {
        // Bare embed routes opened strictly to approved host origins (https://fasttools.me)
        source: '/embed/:path*',
        headers: [
          ...sharedSecurityHeaders,
          { key: 'X-Robots-Tag', value: 'noindex, follow' },
          {
            key: 'Content-Security-Policy',
            value: `${embedCsp}; frame-ancestors ${embedAllowedOrigins}`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
