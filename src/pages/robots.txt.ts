export function GET() {
  return new Response('User-agent: *\nAllow: /\n\nSitemap: https://countermark.sh/sitemap-index.xml\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
