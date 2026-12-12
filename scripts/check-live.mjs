// Checks the deployed site over HTTP. Any failure fails CI.
//
//   node scripts/check-live.mjs https://countermark.sh path/to/cli-scripts
//
// The second argument is a folder holding install.sh and install.ps1 as the
// CLI repo has them (the site-reference action writes one). Checks:
// - security headers on pages, assets, the 404 page and the install scripts;
// - cache headers: long for hashed assets, short for HTML and the scripts;
// - /install, /install.sh and /install.ps1 return the CLI's bytes, as text/plain;
// - while indexing is off: noindex on every page in the sitemap, the
//   X-Robots-Tag header, and a robots.txt that disallows everything;
// - a missing page gets the 404 page with status 404;
// - plain HTTP redirects to HTTPS, and www to the bare domain;
// - old or likely addresses (/docs, /quickstart, /pricing...) redirect to a
//   page that exists, and the blog's old addresses give the 404;
// - the sitemap, web manifest and icons are served.
// Node's own fetch only, so it runs without npm ci.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { redirects } from '../src/plugins/swa-config.mjs';

const [base0, scriptsDir] = process.argv.slice(2);
if (!base0 || !scriptsDir) {
  console.error('Usage: node scripts/check-live.mjs <base URL> <folder with install.sh and install.ps1>');
  process.exit(2);
}
const base = base0.replace(/\/$/, '');
const indexing = process.env.INDEXING === 'true';
const problems = [];
const fail = (what) => problems.push(what);

async function get(path, init) {
  for (let i = 0; ; i++) {
    try {
      return await fetch(base + path, { redirect: 'manual', ...init });
    } catch (e) {
      if (i === 2) throw new Error(`${path}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

function checkSecurity(path, h) {
  const csp = h.get('content-security-policy') ?? '';
  if (!csp) return fail(`${path}: no Content-Security-Policy`);
  const d = Object.fromEntries(csp.split(';').map((x) => x.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  if (d['default-src']?.join(' ') !== "'self'") fail(`${path}: default-src isn't 'self'`);
  const scripts = d['script-src'] ?? [];
  if (!scripts.includes("'self'")) fail(`${path}: script-src doesn't allow the site's own scripts`);
  // Only the home page may run WebAssembly: it runs the CLI's demo when asked.
  const wasmOk = path === '/' || path === '/index.html';
  const others = scripts.filter((s) => s !== "'self'" && !/^'sha256-[A-Za-z0-9+/=]+'$/.test(s) && !(wasmOk && s === "'wasm-unsafe-eval'"));
  if (wasmOk && !scripts.includes("'wasm-unsafe-eval'")) fail(`${path}: script-src doesn't allow WebAssembly, so the browser demo can't run`);
  if (others.length) fail(`${path}: script-src allows more than the site and hashed inline scripts: ${others.join(' ')}`);
  if (d['frame-ancestors']?.join(' ') !== "'none'") fail(`${path}: frame-ancestors isn't 'none'`);
  if (d['object-src']?.join(' ') !== "'none'") fail(`${path}: object-src isn't 'none'`);
  const want = {
    'x-content-type-options': (v) => v === 'nosniff',
    'referrer-policy': (v) => v === 'strict-origin-when-cross-origin',
    'permissions-policy': (v) => /camera=\(\)/.test(v) && /microphone=\(\)/.test(v) && /geolocation=\(\)/.test(v),
    'x-frame-options': (v) => v === 'DENY',
    // HSTS without preload: preloading is a launch decision.
    'strict-transport-security': (v) => /max-age=\d{7,}/.test(v) && !/preload/i.test(v),
  };
  for (const [name, ok] of Object.entries(want)) {
    const v = h.get(name);
    if (v === null) fail(`${path}: no ${name}`);
    else if (!ok(v)) fail(`${path}: ${name} is "${v}"`);
  }
  const robots = h.get('x-robots-tag') ?? '';
  if (!indexing && !/noindex/.test(robots)) fail(`${path}: no X-Robots-Tag noindex while indexing is off`);
  if (indexing && /noindex/.test(robots)) fail(`${path}: X-Robots-Tag noindex while indexing is on`);
}

function maxAge(h) {
  const m = (h.get('cache-control') ?? '').match(/max-age=(\d+)/);
  return m ? Number(m[1]) : null;
}

// Pages: every page in the sitemap, on this host.
const sitemap = await (await get('/sitemap-0.xml')).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
if (pages.length < 30) fail(`the sitemap lists only ${pages.length} pages`);
// The 404 page is checked below, through a page that doesn't exist.
for (const extra of ['/example-report/', '/example-report/full/']) if (!pages.includes(extra)) pages.push(extra);

let asset = '';
for (const path of pages) {
  const r = await get(path);
  if (r.status !== 200) { fail(`${path}: status ${r.status}`); continue; }
  checkSecurity(path, r.headers);
  const age = maxAge(r.headers);
  if (age === null || age > 600) fail(`${path}: HTML cached for ${age ?? 'an unknown time'}; it should be short`);
  const html = await r.text();
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? '';
  if (!indexing && !/noindex/.test(robots)) fail(`${path}: no noindex meta tag while indexing is off`);
  asset ||= html.match(/\/_astro\/[^"']+\.(?:css|js)/)?.[0] ?? '';
}

// A hashed asset: cached for a year.
if (!asset) fail('found no /_astro asset to check');
else {
  const r = await get(asset);
  if (r.status !== 200) fail(`${asset}: status ${r.status}`);
  if ((maxAge(r.headers) ?? 0) < 31536000 || !/immutable/.test(r.headers.get('cache-control') ?? '')) fail(`${asset}: Cache-Control is "${r.headers.get('cache-control')}"`);
  if (r.headers.get('x-content-type-options') !== 'nosniff') fail(`${asset}: no nosniff`);
}

// The install scripts: the CLI repo's bytes, as text.
for (const [path, file] of [['/install', 'install.sh'], ['/install.sh', 'install.sh'], ['/install.ps1', 'install.ps1']]) {
  const r = await get(path);
  if (r.status !== 200) { fail(`${path}: status ${r.status}`); continue; }
  const type = r.headers.get('content-type') ?? '';
  if (!/^text\/plain/.test(type)) fail(`${path}: Content-Type is "${type}"`);
  const age = maxAge(r.headers);
  if (age === null || age > 600) fail(`${path}: cached for ${age ?? 'an unknown time'}; it should be short`);
  checkSecurity(path, r.headers);
  const got = Buffer.from(await r.arrayBuffer());
  const want = readFileSync(join(scriptsDir, file));
  if (!got.equals(want)) fail(`${path}: ${got.length} bytes, not the CLI's ${file} (${want.length} bytes)`);
}

// robots.txt
{
  const r = await get('/robots.txt');
  const body = await r.text();
  if (!indexing && !/^User-agent: \*\s*\nDisallow: \/\s*$/m.test(body)) fail(`/robots.txt doesn't disallow everything while indexing is off:\n${body}`);
}

// A page that doesn't exist.
{
  const r = await get('/no-such-page-' + Date.now());
  if (r.status !== 404) fail(`a missing page returned ${r.status}, not 404`);
  else if (!/Page not found|404/i.test(await r.text())) fail('a missing page doesn\'t show the 404 page');
  checkSecurity('(404)', r.headers);
}

// Old or likely addresses go somewhere useful.
for (const [from, to] of Object.entries(redirects)) {
  for (const path of [from, from + '/']) {
    const r = await get(path);
    const loc = r.headers.get('location') ?? '';
    if (r.status !== 301 || new URL(loc, base + '/').pathname !== to) { fail(`${path}: ${r.status} to "${loc}", not a 301 to ${to}`); continue; }
  }
  const t = await get(to);
  if (t.status !== 200) fail(`${from} redirects to ${to}, which returns ${t.status}`);
}

// The blog is off (decision 0057): its addresses give the normal 404.
for (const path of ['/blog', '/blog/', '/blog/launch/', '/blog/fiscal-year/']) {
  const r = await get(path);
  if (r.status !== 404) fail(`${path}: status ${r.status}, not 404`);
}

// The sitemap, the web manifest and the icons.
for (const [path, type] of [['/sitemap.xml', /xml/], ['/sitemap-index.xml', /xml/], ['/site.webmanifest', /manifest\+json/], ['/favicon.ico', /icon/], ['/favicon.svg', /svg/], ['/social-card.png', /png/], ['/apple-touch-icon.png', /png/]]) {
  const r = await get(path);
  if (r.status !== 200) fail(`${path}: status ${r.status}`);
  else if (!type.test(r.headers.get('content-type') ?? '')) fail(`${path}: Content-Type is "${r.headers.get('content-type')}"`);
}

// The browser demo: gzipped WebAssembly (the host doesn't compress .wasm),
// and its loader.
// Static Web Apps treats the .gz as a precompressed countermark.wasm: to a
// client that accepts gzip it sends Content-Encoding: gzip, and the client
// unpacks it. To others it sends the gzip file as is. The page handles both.
for (const [path, type] of [['/demo/countermark.wasm.gz', /^application\/(gzip|wasm)/], ['/demo/wasm_exec.js', /javascript/]]) {
  const r = await get(path);
  if (r.status !== 200) { fail(`${path}: status ${r.status}`); continue; }
  if (!type.test(r.headers.get('content-type') ?? '')) fail(`${path}: Content-Type is "${r.headers.get('content-type')}"`);
  let body = Buffer.from(await r.arrayBuffer());
  if (path.endsWith('.gz') && body[0] === 0x1f && body[1] === 0x8b) body = gunzipSync(body);
  if (path.endsWith('.gz') && body.subarray(0, 4).toString('latin1') !== '\0asm') fail(`${path}: isn't WebAssembly, packed or not`);
  console.log(`${path}: ${r.headers.get('content-encoding') ?? 'no content encoding'}, ${(Number(r.headers.get('content-length') ?? body.length) / 1e6).toFixed(1)} MB sent`);
}

// www goes to the bare domain, keeping the path.
if (base === 'https://countermark.sh') {
  const r = await fetch('https://www.countermark.sh/docs/quickstart/?x=1', { redirect: 'manual' });
  const to = r.headers.get('location') ?? '';
  if (r.status !== 301 || to !== 'https://countermark.sh/docs/quickstart/?x=1') fail(`www.countermark.sh returned ${r.status} ${to}, not a 301 to the same path on countermark.sh`);
}

// Plain HTTP goes to HTTPS.
if (base.startsWith('https://')) {
  const r = await fetch(base.replace('https://', 'http://') + '/', { redirect: 'manual' });
  const to = r.headers.get('location') ?? '';
  if (![301, 302, 307, 308].includes(r.status) || !to.startsWith('https://')) fail(`http:// returned ${r.status} ${to}, not a redirect to https://`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems on ${base}.`);
  process.exit(1);
}
console.log(`${base}: ${pages.length} pages, the install scripts, robots.txt, the 404 page and the HTTPS redirect: no problems.`);
