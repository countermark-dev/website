// Checks every built page in a real browser. Any failure fails CI.
//
//   node scripts/check-pages.mjs        (after npm run build)
//
// For every page, at 390 and 1400 pixels wide:
// - axe finds no accessibility problems (WCAG 2.2 A and AA, and best practices);
// - nothing scrolls sideways;
// - every image has alt text (or is marked as decoration);
// - every element Tab reaches shows a visible focus ring;
// - no cookies are set and nothing is loaded from another site.
// Then every page again with JavaScript off: still no sideways scroll, and the
// main content is there.
//
// Pages are served with the headers in dist/staticwebapp.config.json, the
// Content-Security-Policy included, so a script the CSP would block fails here.
// While indexing is off, every page must also carry noindex.
//
// Uses Chrome: CHROME_PATH, or the usual install path.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const DIST = 'dist';
const swa = JSON.parse(readFileSync(join(DIST, 'staticwebapp.config.json'), 'utf8'));
const noindex = 'X-Robots-Tag' in swa.globalHeaders;

// Pages: every index.html, plus the 404.
function pages(dir = DIST, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== '_astro') pages(p, out); }
    else if (name === 'index.html' || name === '404.html') {
      const rel = '/' + relative(DIST, p).split(sep).join('/');
      out.push(rel === '/404.html' ? rel : rel.replace(/index\.html$/, '').replace(/\/$/, '') || '/');
    }
  }
  return out.sort();
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
function serve() {
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(DIST, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    else if (!existsSync(file) && existsSync(file + '/index.html')) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(readFileSync(join(DIST, '404.html'))); return; }
    res.writeHead(200, { ...swa.globalHeaders, 'Content-Type': types[extname(file)] ?? 'text/plain' });
    res.end(readFileSync(file));
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const tries = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  const found = tries.find((p) => existsSync(p));
  if (!found) throw new Error('No Chrome found. Set CHROME_PATH.');
  return found;
}

const problems = [];
let stops = 0;
const fail = (page, what) => problems.push(`${page}: ${what}`);

async function check(browser, base, page, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const p = await context.newPage();
  const outside = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) outside.push(r.url()); });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base + page, { waitUntil: 'networkidle' });
  const at = `${page} at ${width}px`;

  for (const e of errors) fail(at, `script error: ${e}`);
  for (const u of outside) fail(at, `loads from another site: ${u}`);
  if ((await context.cookies()).length) fail(at, 'sets a cookie');

  if (noindex && !(await p.evaluate(() => /noindex/.test(document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''))))
    fail(at, 'no noindex, while indexing is off');

  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) {
    const wide = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 3).map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')));
    fail(at, `scrolls sideways by ${overflow}px (${wide.join(', ')})`);
  }

  const noAlt = await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => i.src));
  for (const src of noAlt) fail(at, `image without alt text: ${src}`);

  // Through the DevTools protocol: the page's CSP rightly blocks an injected <script>.
  await p.evaluate(axeSource);
  const result = await p.evaluate(async () =>
    // @ts-ignore
    await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }),
  );
  for (const v of result.violations) fail(at, `axe ${v.id} (${v.impact}): ${v.help}. ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);

  // Keyboard: Tab through the page; each stop must show a focus ring.
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press('Tab');
    const f = await p.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
      const r = el.getBoundingClientRect();
      return { id: el.outerHTML.slice(0, 90), ring, visible: r.width > 0 && r.height > 0 };
    });
    if (!f) break;
    if (seen.has(f.id)) break;
    seen.add(f.id);
    stops++;
    if (!f.visible) fail(at, `Tab reaches something you can't see: ${f.id}`);
    else if (!f.ring) fail(at, `no visible focus on ${f.id}`);
  }
  await context.close();
}

async function checkNoJs(browser, base, page) {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, javaScriptEnabled: false });
  const p = await context.newPage();
  await p.goto(base + page, { waitUntil: 'load' });
  const at = `${page} without JavaScript`;
  const r = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    text: (document.querySelector('main')?.textContent ?? document.body.textContent ?? '').trim().length,
  }));
  if (r.overflow > 0) fail(at, `scrolls sideways by ${r.overflow}px`);
  if (r.text < 100) fail(at, 'shows almost no content');
  await context.close();
}

const list = pages();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: chromePath() });
try {
  for (const page of list) {
    for (const width of [390, 1400]) await check(browser, base, page, width);
    await checkNoJs(browser, base, page);
  }
} finally {
  await browser.close();
  server.close();
}
if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems on ${list.length} pages.`);
  process.exit(1);
}
console.log(`Checked ${list.length} pages at 390 and 1400 pixels, and without JavaScript: no problems. ${stops} Tab stops, each with a visible focus ring.`);
