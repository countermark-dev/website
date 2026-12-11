// robots.txt. Until launch (indexing off in site.config.ts) it asks every
// crawler to stay out.
import { indexing, siteUrl } from '../site.config';

export function GET() {
  const body = indexing
    ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap-index.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
