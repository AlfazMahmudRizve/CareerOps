import { MetadataRoute } from 'next';
import { getPosts } from '@/lib/mdx';
import { ROLE_DATA } from '@/lib/role-data';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://careerops.whoisalfaz.me').replace(/\/$/, '');
const LAST_UPDATED = new Date('2026-12-29T00:00:00.000Z');

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/optimize`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/build`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/templates`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/vs/jobscan-alternative`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/ats/workday-resume-scanner`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/blog`, lastModified: LAST_UPDATED, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/privacy`, lastModified: LAST_UPDATED, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: LAST_UPDATED, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${SITE_URL}/refund`, lastModified: LAST_UPDATED, changeFrequency: 'monthly', priority: 0.4 },
  ];

  const templateRoutes: MetadataRoute.Sitemap = Object.keys(ROLE_DATA).map((slug) => ({
    url: `${SITE_URL}/templates/${slug}-resume`,
    lastModified: LAST_UPDATED,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const postRoutes: MetadataRoute.Sitemap = getPosts().map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.publishDate),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...templateRoutes, ...postRoutes];
}
