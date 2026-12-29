import { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/embed/'],
      },
      {
        userAgent: ['OAI-SearchBot', 'GPTBot', 'ClaudeBot', 'PerplexityBot'],
        allow: '/',
        disallow: ['/api/', '/embed/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
