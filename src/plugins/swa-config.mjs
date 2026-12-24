// Writes dist/staticwebapp.config.json, the Azure Static Web Apps config:
// the 404 page, the install script routes, cache headers and security
// headers. It's written after the build so the Content-Security-Policy can
// list a hash for each inline script, and allow no other script source than
// the site itself.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mediaOrigin } from '../data/media.ts';

function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) htmlFiles(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** The sha256 source of every inline script that runs (not JSON data blocks). */
export function inlineScriptHashes(htmls) {
  const hashes = new Set();
  for (const html of htmls) {
    for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1] ?? '';
      if (/\bsrc=/i.test(attrs)) continue;
      const type = attrs.match(/\btype=["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
      if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
      if (!m[2]) continue;
      hashes.add(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
    }
  }
  return [...hashes].sort();
}

/** Inline event handlers (onclick= and the like) would need 'unsafe-inline'. */
export function inlineHandlers(htmls) {
  return htmls.flatMap((h) => [...h.matchAll(/<[a-z][^>]*\son[a-z]+=/gi)].map((m) => m[0].slice(0, 80)));
}

// Addresses people guess or remember, sent to the page they most likely want.
// /blog isn't here on purpose: there's no blog, so it gives the normal 404.
export const redirects = {
  '/docs/getting-started': '/docs/',
  '/quickstart': '/docs/quickstart/',
  '/getting-started': '/docs/quickstart/',
  '/get-started': '/docs/quickstart/',
  '/installation': '/download/',
  '/docs/installation': '/docs/install/',
  '/pricing': '/open-source/',
  '/about': '/open-source/',
  '/github': '/open-source/',
  '/source': '/open-source/',
  '/help': '/docs/troubleshooting/',
};

export function config({ indexing, scriptHashes }) {
  const policy = (wasm) => [
    "default-src 'self'",
    // The home page runs the CLI's demo as WebAssembly when asked, which
    // needs 'wasm-unsafe-eval'. It allows WebAssembly only, not eval, and
    // only on that page.
    `script-src 'self'${wasm ? " 'wasm-unsafe-eval'" : ''} ${scriptHashes.join(' ')}`.trim(),
    // The design sets many style="" attributes; styles can't run code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    // The demo videos stream from our own Azure storage (src/data/media.ts).
    `media-src 'self' ${mediaOrigin}`,
    "font-src 'self' data:", // Vite inlines small font files as data: URLs
    // pv.js sends one page view to this site's own /api/pv (see /privacy).
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  const csp = policy(false);
  const short = 'public, max-age=300';
  const headers = {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
    // No preload: that's a launch decision.
    'Strict-Transport-Security': 'max-age=31536000',
    'Cache-Control': short,
  };
  if (!indexing) headers['X-Robots-Tag'] = 'noindex, nofollow';
  const script = { 'Cache-Control': short };
  return {
    trailingSlash: 'auto',
    // api/ holds one function, /api/pv, which counts page views.
    platform: { apiRuntime: 'node:20' },
    routes: [
      { route: '/', headers: { 'Content-Security-Policy': policy(true) } },
      { route: '/index.html', headers: { 'Content-Security-Policy': policy(true) } },
      // `curl -fsSL countermark.sh/install | sh` gets the script, as text.
      { route: '/install', rewrite: '/install.sh', headers: script },
      { route: '/install.sh', headers: script },
      { route: '/install.ps1', headers: script },
      // One rule each: Static Web Apps treats /docs and /docs/ as the same
      // route, and refuses the config if both are listed.
      ...Object.entries(redirects).map(([from, to]) => ({ route: from, redirect: to, statusCode: 301 })),
      // The usual sitemap address, for crawlers that guess it.
      { route: '/sitemap.xml', rewrite: '/sitemap-index.xml' },
      // File names under /_astro carry a hash of their content.
      { route: '/_astro/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
    ],
    responseOverrides: { 404: { rewrite: '/404.html' } },
    mimeTypes: {
      '.sh': 'text/plain; charset=utf-8',
      '.ps1': 'text/plain; charset=utf-8',
      '.json': 'application/json',
      '.xml': 'application/xml',
      '.txt': 'text/plain; charset=utf-8',
      '.webmanifest': 'application/manifest+json',
      '.wasm': 'application/wasm',
      '.gz': 'application/gzip',
      '.vtt': 'text/vtt; charset=utf-8',
      // Product screens from astro:assets (src/components/site/Shot.astro).
      '.avif': 'image/avif',
      '.webp': 'image/webp',
    },
    globalHeaders: headers,
  };
}

export default function swaConfig({ indexing }) {
  return {
    name: 'swa-config',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const htmls = htmlFiles(out).map((f) => readFileSync(f, 'utf8'));
        const handlers = inlineHandlers(htmls);
        if (handlers.length) throw new Error(`Inline event handlers would break the CSP: ${handlers.slice(0, 3).join(' | ')}`);
        const cfg = config({ indexing, scriptHashes: inlineScriptHashes(htmls) });
        const seen = new Set();
        for (const r of cfg.routes) {
          const key = r.route.replace(/\/$/, '').toLowerCase();
          if (seen.has(key)) throw new Error(`staticwebapp.config.json would list the route ${r.route} twice; Static Web Apps refuses that.`);
          seen.add(key);
        }
        const json = JSON.stringify(cfg, null, 2) + '\n';
        // Static Web Apps refuses a config over 20 KB.
        if (json.length > 20000) throw new Error(`staticwebapp.config.json is ${json.length} bytes; the limit is 20,000.`);
        writeFileSync(join(out, 'staticwebapp.config.json'), json);
      },
    },
  };
}
