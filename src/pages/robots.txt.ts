import { getDeploymentConfig } from '@/core/deployment-config';

export const prerender = false;

export const ROBOTS_CONTENT_TYPE = 'text/plain; charset=utf-8';
export const ROBOTS_CACHE_CONTROL = 'public, max-age=0, must-revalidate';

const SITEMAP_INDEX_PATH = '/sitemap-index.xml';

/** L'origine est la même que celle des canonical et des sitemaps. */
export function buildRobotsTxt(origin: string): string {
  const base = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api',
    'Disallow: /compte',
    'Disallow: /auth',
    '',
    `Sitemap: ${base}${SITEMAP_INDEX_PATH}`,
    '',
  ].join('\n');
}

export function GET(): Response {
  const { publicOrigin } = getDeploymentConfig();
  return new Response(buildRobotsTxt(publicOrigin), {
    headers: {
      'Content-Type': ROBOTS_CONTENT_TYPE,
      'Cache-Control': ROBOTS_CACHE_CONTROL,
    },
  });
}
