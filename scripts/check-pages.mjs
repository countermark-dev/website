// Checks every built page in real browsers. Any failure fails CI.
//
//   node scripts/check-pages.mjs        (after npm run build)
//
// Chromium, every page:
// - axe finds no problems (WCAG 2.2 A and AA, and best practices), at 390
//   pixels in the dark theme and at 1440 in the light one, and one page of
//   each type also at 390 light and 1440 dark;
// - buttons and fields are at least 44 pixels each way, menu links 24;
// - every element Tab reaches shows a visible focus ring;
// - every image has alt text; no cookies; nothing loaded from another site;
// - with reduced motion, nothing moves: no running animation, and two
//   screenshots a moment apart are the same;
// - what the page weighs (page-budget.json sets the landing page's limit);
// - without JavaScript: no sideways scroll, and every section can be seen.
// Chromium, Firefox and WebKit, every page, at 320, 390, 768, 1024 and 1440 pixels,
// and Chromium at 200% and 400% zoom: no script errors, no sideways scroll,
// no text cut off.
// Then, in all three browsers, the visitor journeys, with the keyboard only:
// Tab, Enter and Escape, the skip link, the phone menu and the accessibility
// panel (a browser in dark mode opens light, Alt+A, Escape, focus stays in
// the dialog, choices last after a reload). In Chromium, axe also runs on
// every page with the panel open, with every setting on at once, and with
// each setting on its own on five pages. The docs columns, at 1280, 1024
// and 390 pixels and at 960 by 540 (a 1920 screen at 200% zoom): on wide
// screens the menu and "On this page" stay in place while the page scrolls,
// each scrolls on its own, the menu shows the current page, "On this page"
// marks the section being read, focus in the menu shows, and nothing shifts;
// on phones the menu stays behind its button. The redesign's parts: the
// install tabs, the results tiles, the platform rows, the docs menu groups
// and, in Chromium, the clip's switch to 100 and the pause button. The browser demo loads only when Run is pressed, and is 5 MB or less
// gzipped.
//
// Pages are served with the headers in dist/staticwebapp.config.json, the
// Content-Security-Policy included, so a script the CSP would block fails here.
// While indexing is off, every page must also carry noindex.
//
// Chromium: CHROME_PATH, or the usual install path. Firefox and WebKit: the
// builds from `npx playwright-core install firefox webkit`. BROWSERS=chromium
// runs one browser only. WEIGHTS=1 prints the page weights.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync, existsSync, appendFileSync } from 'node:fs';
import { join, extname, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import { brotliCompressSync } from 'node:zlib';
import { chromium, firefox, webkit } from 'playwright-core';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const DIST = 'dist';
const swa = JSON.parse(readFileSync(join(DIST, 'staticwebapp.config.json'), 'utf8'));
const noindex = 'X-Robots-Tag' in swa.globalHeaders;
// The test server is plain HTTP on 127.0.0.1. WebKit, unlike Chromium and
// Firefox, applies upgrade-insecure-requests to localhost, so every file would
// fail to load. Only that one directive is left out here; check-live.mjs
// checks it on the real site.
const headers = { ...swa.globalHeaders, 'Content-Security-Policy': swa.globalHeaders['Content-Security-Policy'].replace(/;\s*upgrade-insecure-requests/, '') };
const budget = JSON.parse(readFileSync('page-budget.json', 'utf8'));
const wanted = (process.env.BROWSERS ?? 'chromium,firefox,webkit').split(',');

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

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.vtt': 'text/vtt', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.mp4': 'video/mp4' };
function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(DIST, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    else if (!existsSync(file) && existsSync(file + '/index.html')) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404, { ...headers, 'Content-Type': 'text/html' }); res.end(readFileSync(join(DIST, '404.html'))); return; }
    // Route headers, like the home page's own policy, replace the global ones.
    const route = swa.routes.find((r) => r.headers && !r.route.includes('*') && r.route === path);
    const own = route ? Object.fromEntries(Object.entries(route.headers).map(([k, v]) => [k, k === 'Content-Security-Policy' ? v.replace(/;\s*upgrade-insecure-requests/, '') : v])) : {};
    const type = { ...headers, ...own, 'Content-Type': types[extname(file)] ?? 'text/plain', 'Accept-Ranges': 'bytes' };
    const body = readFileSync(file);
    // Byte ranges, as Azure Static Web Apps sends them: a video can seek.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, body.length - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
      if (start > end || start >= body.length) { res.writeHead(416, { 'Content-Range': `bytes */${body.length}` }); res.end(); return; }
      res.writeHead(206, { ...type, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': end - start + 1 });
      res.end(body.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, type);
    res.end(body);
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
let stops = 0, layouts = 0;
const fail = (where, what) => problems.push(`${where}: ${what}`);
const weights = [];

// In the page: is the focused element visibly focused?
const focusInfo = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const s = getComputedStyle(el);
  const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
  const r = el.getBoundingClientRect();
  return { id: el.outerHTML.slice(0, 90), href: el.getAttribute('href'), tag: el.tagName.toLowerCase(), cls: String(el.className || ''), text: (el.textContent || '').trim().slice(0, 40), ring, visible: r.width > 0 && r.height > 0 };
};

// In the page: sideways scroll, and text cut off by a box that hides overflow.
const layoutInfo = () => {
  const doc = document.documentElement;
  const overflow = doc.scrollWidth - doc.clientWidth;
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : '');
  const wide = overflow > 0 ? [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 3).map(name) : [];
  // Text a box cuts off: a piece of visible text that reaches past the edge
  // of an ancestor that hides overflow. Decoration and scrolling code blocks
  // don't count.
  const cut = [];
  const skip = '[aria-hidden="true"], .Lmarquee, .skip, .sl-skip-link, script, style, svg, pre, table, .sr, .sr-only, details:not([open]) > :not(summary)';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n && cut.length < 3; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest(skip)) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // A box that scrolls shows the rest when you scroll it: from there on,
    // what has to fit is the scrolling box itself.
    let box = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const rect = a.getBoundingClientRect();
      if (a !== el) {
        const cx = ['hidden', 'clip'].includes(cs.overflowX), cy = ['hidden', 'clip'].includes(cs.overflowY);
        if ((cx && (box.left < rect.left - 1 || box.right > rect.right + 1)) || (cy && (box.top < rect.top - 1 || box.bottom > rect.bottom + 1))) {
          cut.push(`${name(el)} "${n.textContent.trim().slice(0, 30)}" inside ${name(a)}`);
          break;
        }
      }
      if (['auto', 'scroll'].includes(cs.overflowX)) { box.left = rect.left; box.right = rect.right; }
      if (['auto', 'scroll'].includes(cs.overflowY)) { box.top = rect.top; box.bottom = rect.bottom; }
    }
  }
  return { overflow, wide, cut };
};

async function layout(browser, name, base, page, { width, scale = 1, zoom }) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base + page, { waitUntil: 'load' });
  await p.waitForTimeout(100);
  const at = `${page} in ${name} at ${zoom ? `${zoom} zoom (${width}px)` : `${width}px`}`;
  for (const e of errors) fail(at, `script error: ${e}`);
  const l = await p.evaluate(layoutInfo);
  if (l.overflow > 0) fail(at, `scrolls sideways by ${l.overflow}px (${l.wide.join(', ')})`);
  for (const c of l.cut) fail(at, `text cut off: ${c}`);
  layouts++;
  await context.close();
}

async function full(browser, base, page, width, scheme) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', colorScheme: scheme });
  // The site opens light whatever the system says; dark is checked as the
  // panel's Dark choice.
  if (scheme === 'dark') await context.addInitScript(() => localStorage.setItem('cm-prefs', '{"theme":"dark"}'));
  const p = await context.newPage();
  const outside = [];
  let bytes = 0, packed = 0;
  const bodies = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) outside.push(r.url()); });
  p.on('response', (r) => bodies.push(r.body().then((b) => { bytes += b.length; packed += /\.(png|woff2?|ico|wasm)$/.test(new URL(r.url()).pathname) ? b.length : brotliCompressSync(b).length; }).catch(() => {})));
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base + page, { waitUntil: 'networkidle' });
  const at = `${page} at ${width}px (${scheme})`;

  for (const e of errors) fail(at, `script error: ${e}`);
  for (const u of outside) fail(at, `loads from another site: ${u}`);
  if ((await context.cookies()).length) fail(at, 'sets a cookie');
  if (noindex && !(await p.evaluate(() => /noindex/.test(document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''))))
    fail(at, 'no noindex, while indexing is off');
  const l = await p.evaluate(layoutInfo);
  if (l.overflow > 0) fail(at, `scrolls sideways by ${l.overflow}px (${l.wide.join(', ')})`);
  for (const c of l.cut) fail(at, `text cut off: ${c}`);
  const noAlt = await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => i.src));
  for (const src of noAlt) fail(at, `image without alt text: ${src}`);

  // Through the DevTools protocol: the page's CSP rightly blocks an injected <script>.
  await p.evaluate(axeSource);
  const result = await p.evaluate(async () =>
    // @ts-ignore
    await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }),
  );
  for (const v of result.violations) fail(at, `axe ${v.id} (${v.impact}): ${v.help}. ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);

  if (width === 1440 && scheme === 'light') {
    // Reduced motion: scroll through so anything that starts on view starts,
    // then nothing may be running.
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    await p.waitForTimeout(400);
    const running = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${a.animationName || a.transitionProperty || 'animation'} on ${a.effect?.target?.className || a.effect?.target?.tagName}`));
    for (const r of running.slice(0, 3)) fail(at, `moves with reduced motion: ${r}`);
    const one = await p.screenshot();
    await p.waitForTimeout(700);
    const two = await p.screenshot();
    if (!one.equals(two)) fail(at, 'the screen changes on its own with reduced motion');
    await Promise.all(bodies);
    weights.push({ page, bytes, packed });
  }

  // Touch targets: buttons, menu buttons and fields at least 44 by 44 pixels;
  // links in menus at least 24 (WCAG 2.2 AA). Links inside text are exempt.
  const small = await p.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('button, summary, input:not([type=radio]):not([type=checkbox]), select, nav a, .textlinks a')) {
      if (el.closest('.sr, .sr-only, [hidden], details:not([open]) > :not(summary)') || el.matches('.skip, .sl-skip-link, .sl-anchor-link')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
      const need = el.matches('a') ? 24 : 44;
      if (Math.min(r.width, r.height) < need - 0.5) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return out.slice(0, 3);
  });
  // /example-report/full is the report the CLI writes, served as it is: its
  // buttons are the CLI's, so they are checked in the CLI, not here.
  if (!page.startsWith('/example-report/full')) for (const t of small) fail(at, `touch target too small: ${t}`);

  // Keyboard: Tab through the page; each stop must show a focus ring.
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press('Tab');
    const f = await p.evaluate(focusInfo);
    if (!f || seen.has(f.id)) break;
    seen.add(f.id);
    stops++;
    if (!f.visible) fail(at, `Tab reaches something you can't see: ${f.id}`);
    else if (!f.ring) fail(at, `no visible focus on ${f.id}`);
  }
  await context.close();
}

async function noJs(browser, base, page) {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, javaScriptEnabled: false });
  const p = await context.newPage();
  await p.goto(base + page, { waitUntil: 'load' });
  const at = `${page} without JavaScript`;
  const r = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    text: (document.querySelector('main')?.textContent ?? document.body.textContent ?? '').trim().length,
    hidden: [...document.querySelectorAll('main h1, main h2, main h3')].filter((h) => h.getBoundingClientRect().height === 0 || getComputedStyle(h).visibility === 'hidden' || parseFloat(getComputedStyle(h).opacity) === 0).map((h) => h.textContent.trim().slice(0, 40)),
  }));
  if (r.overflow > 0) fail(at, `scrolls sideways by ${r.overflow}px`);
  if (r.text < 100) fail(at, 'shows almost no content');
  for (const h of r.hidden) fail(at, `a section can't be seen: "${h}"`);
  await context.close();
}

// The journeys, keyboard only. Each step is a link to follow from the page
// you're on: Tab until it's focused, then Enter.
const journeys = [
  { name: 'First visit', steps: ['/download', '/docs/quickstart', '/docs/demo', '/example-report'] },
  { name: 'A Fabric user', steps: ['/platforms', '/docs/fabric', '/docs/commands/doctor'] },
  { name: 'A CI user', steps: ['/docs/github-actions'], then: 'copy' },
  { name: 'Checking it is safe', steps: ['/security', '/docs/security', '/docs/usage-data', '/privacy'] },
  { name: 'Someone who hits an error', steps: ['/docs/troubleshooting', '#every-message'] },
];
// WebKit, like Safari by default, skips links when you press Tab, and
// Playwright can't turn on Safari's "Press Tab to highlight each item". So in
// WebKit each link is focused directly, and must still show a focus ring and
// follow on Enter. Chromium and Firefox check the Tab order itself.
const tabKey = () => 'Tab';
async function focusLink(p, want) {
  return p.evaluate((want) => {
    const local = (u) => { const x = new URL(u, location.href); return (x.pathname.replace(/\/$/, '') || '/') + x.hash; };
    // The first match can be in a closed <details> (the sidebar's Commands
    // group), which WebKit gives a box but won't focus: try each in turn.
    for (const a of document.querySelectorAll('a[href]')) {
      if (local(a.href) !== want || !a.getClientRects().length) continue;
      a.focus();
      if (document.activeElement === a) return true;
    }
    return false;
  }, want);
}
const local = (u) => { const x = new URL(u, 'http://x'); return (x.pathname.replace(/\/$/, '') || '/') + x.hash; };

async function journey(browser, name, base, j) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' });
  if (name === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await context.newPage();
  await p.goto(base + '/', { waitUntil: 'load' });
  const at = `${j.name} in ${name}`;
  for (const step of j.steps) {
    const want = step.startsWith('#') ? local(new URL(p.url()).pathname) + step : local(step);
    let found = false;
    if (name === 'webkit') {
      found = await focusLink(p, want);
      const f = found && (await p.evaluate(focusInfo));
      if (f && !f.ring) { fail(at, `no visible focus on ${f.id}`); found = false; }
    }
    for (let i = 0; !found && i < 400; i++) {
      await p.keyboard.press(tabKey(name));
      const f = await p.evaluate(focusInfo);
      if (!f) continue;
      if (!f.ring) { fail(at, `no visible focus on ${f.id}`); break; }
      if (f.href && local(new URL(f.href, p.url()).href) === want) { found = true; break; }
    }
    if (!found) { fail(at, `can't reach a link to ${step} with Tab from ${local(p.url())}`); return context.close(); }
    if (step.startsWith('#')) await p.keyboard.press('Enter');
    else await Promise.all([p.waitForURL((u) => local(u.href) === local(step)), p.keyboard.press('Enter')]);
    await p.waitForLoadState('load');
  }
  if (j.then === 'copy') {
    let copied = false;
    for (let i = 0; i < 200; i++) {
      await p.keyboard.press(tabKey(name));
      const f = await p.evaluate(focusInfo);
      if (f && f.tag === 'button' && /codecopy/.test(f.cls)) {
        await p.keyboard.press('Enter');
        await p.waitForTimeout(150);
        copied = /Copied|Select and copy/.test((await p.evaluate(() => document.activeElement?.textContent)) ?? '');
        break;
      }
    }
    if (!copied) fail(at, 'no Copy button on the workflow that works by keyboard');
  }
  await context.close();
}

async function skipAndMenu(browser, name, base) {
  for (const page of ['/', '/docs/quickstart']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
    const p = await context.newPage();
    await p.goto(base + page, { waitUntil: 'load' });
    const at = `${page} in ${name}`;
    if (name === 'webkit') await p.evaluate(() => document.querySelector('a.skip, a.sl-skip-link')?.focus());
    else await p.keyboard.press(tabKey(name));
    const first = await p.evaluate(focusInfo);
    if (!first || !/skip/i.test(first.cls + ' ' + first.text)) fail(at, `the first Tab doesn't reach the skip link (it reaches ${first?.id})`);
    else {
      await p.keyboard.press('Enter');
      await p.waitForTimeout(100);
      const inMain = await p.evaluate(() => { const m = document.querySelector('main'); const a = document.activeElement; return !!m && (m === a || m.contains(a)); });
      if (!inMain) fail(at, "the skip link doesn't move focus to the content");
    }
    // The phone menu opens with Enter and closes with Escape.
    await p.goto(base + page, { waitUntil: 'load' });
    let reached = false;
    for (let i = 0; i < 30; i++) {
      await p.keyboard.press(tabKey(name));
      const f = await p.evaluate(focusInfo);
      if (f?.tag === 'summary' && /mtoggle/.test(f.cls)) {
        reached = true;
        await p.keyboard.press('Enter');
        const opened = await p.evaluate(() => document.querySelector('details.mnav')?.open);
        await p.keyboard.press('Escape');
        const after = await p.evaluate(() => ({ open: document.querySelector('details.mnav')?.open, focus: String(document.activeElement?.className) }));
        if (!opened) fail(at, "Enter doesn't open the menu");
        else if (after.open) fail(at, "Escape doesn't close the menu");
        else if (!/mtoggle/.test(after.focus)) fail(at, "after Escape, focus isn't back on the menu button");
        break;
      }
    }
    if (!reached) fail(at, "can't reach the menu button with Tab");
    await context.close();
  }
}

// The docs columns. A page deep in the menu, so the menu is taller than the
// window and the current page starts out of view.
async function docsColumns(browser, name, base) {
  // The last one with wide letter spacing from the accessibility panel.
  for (const [width, height, prefs] of [[1280, 800], [1024, 768], [960, 540], [390, 844], [1400, 900, { tracking: '3' }]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    if (prefs) await context.addInitScript((v) => localStorage.setItem('cm-prefs', v), JSON.stringify(prefs));
    const p = await context.newPage();
    if (name === 'chromium') await p.addInitScript(() => { window.__shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    const at = `docs columns at ${width}x${height}${prefs ? ' with wide letter spacing' : ''} in ${name}`;
    await p.goto(base + '/docs/commands/version', { waitUntil: 'load' });
    const wide = width > 900;
    const m = await p.evaluate(() => {
      // The column (.dside) holds the search box, then the menu (#dmenu),
      // which scrolls on its own.
      const side = document.querySelector('.dside');
      const s = document.getElementById('dmenu');
      const a = s?.querySelector('a[aria-current=page]');
      if (!side || !s || !a) return null;
      const box = side.getBoundingClientRect(), sr = s.getBoundingClientRect(), ar = a.getBoundingClientRect();
      const q = side.querySelector('.dsearch-wide .dsearch')?.getBoundingClientRect();
      return { open: document.getElementById('dmenu')?.open, overflow: getComputedStyle(s).overflowY, taller: s.scrollHeight > s.clientHeight, fits: box.bottom <= innerHeight + 1 && sr.bottom <= innerHeight + 1, current: ar.height > 0 && ar.top >= sr.top - 1 && ar.bottom <= sr.bottom + 1, search: !q || (q.height > 0 && q.top >= box.top - 1 && q.bottom <= sr.top + 1) };
    });
    if (!m) { fail(at, 'no docs menu with the current page marked'); await context.close(); continue; }
    if (!wide) {
      if (m.open) fail(at, 'the menu is open on a phone; it should wait behind its button');
      await context.close();
      continue;
    }
    if (!m.open) fail(at, "the menu isn't open on a wide screen");
    if (!m.fits) fail(at, 'the menu runs past the bottom of the window');
    if (m.taller && !/auto|scroll/.test(m.overflow)) fail(at, "the menu is taller than the window but doesn't scroll on its own");
    if (!m.current) fail(at, "the menu doesn't show the current page when the page opens");
    if (!m.search) fail(at, "the search box isn't above the links, in view");
    await p.focus('.dside a[aria-current=page]');
    const f = await p.evaluate(() => { const el = document.activeElement, s = document.getElementById('dmenu'); const c = getComputedStyle(el); const r = el.getBoundingClientRect(), b = s.getBoundingClientRect(); const off = parseFloat(c.outlineOffset) || 0, w = parseFloat(c.outlineWidth) || 0; const out = Math.max(0, off + w); return { ring: c.outlineStyle !== 'none' && w > 0, inside: r.left - out >= b.left - 1 && r.right + out <= b.right + 1 }; });
    if (!f.ring) fail(at, 'no visible focus on the current page in the menu');
    else if (!f.inside && /auto|scroll/.test(m.overflow)) fail(at, "the menu's edge cuts off the focus ring");
    await p.goto(base + '/docs/snowflake', { waitUntil: 'load' });
    const target = await p.evaluate(() => [...document.querySelectorAll('.toc a')][3]?.hash ?? null);
    const before = await p.evaluate(() => ({ side: document.querySelector('.dside').getBoundingClientRect().top, toc: document.querySelector('.toc')?.getBoundingClientRect().top }));
    if (target) await p.evaluate((h) => document.getElementById(decodeURIComponent(h.slice(1))).scrollIntoView(), target);
    else await p.evaluate(() => scrollTo(0, 2000));
    await p.waitForTimeout(300);
    const after = await p.evaluate((h) => { const t = document.querySelector('.toc'); const shown = t && getComputedStyle(t).display !== 'none'; return { y: scrollY, side: document.querySelector('.dside').getBoundingClientRect().top, toc: shown ? t.getBoundingClientRect().top : null, mark: shown ? document.querySelector('.toc a[aria-current="true"]')?.hash ?? null : h, shift: window.__shift ?? 0 }; }, target);
    if (after.y < 500) fail(at, "the test page didn't scroll");
    if (Math.abs(after.side - before.side) > 1) fail(at, `the menu scrolls with the page (its top moved from ${Math.round(before.side)} to ${Math.round(after.side)})`);
    if (after.toc !== null && Math.abs(after.toc - before.toc) > 1) fail(at, `"On this page" scrolls with the page (its top moved from ${Math.round(before.toc)} to ${Math.round(after.toc)})`);
    if (after.toc !== null && target && after.mark !== target) fail(at, `"On this page" marks ${after.mark} while ${target} is being read`);
    if (after.shift > 0.01) fail(at, `the layout shifts (${after.shift.toFixed(3)})`);
    await context.close();
  }
}

// The accessibility panel, on a page and in the docs, in a browser set to
// dark mode: the page still opens light; the button opens the dialog with
// focus inside, and Tab stays inside it; a choice applies at once; Escape
// closes it with focus back on the button; Alt+A opens it; and the choices
// are still there after a reload.
async function a11yPanel(browser, name, base) {
  for (const page of ['/', '/docs/quickstart']) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce', colorScheme: 'dark' });
    const p = await context.newPage();
    await p.goto(base + page, { waitUntil: 'load' });
    const at = `the accessibility panel on ${page} in ${name}`;
    const start = await p.evaluate(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }));
    if (start.theme !== 'light' || start.bg !== 'rgb(251, 250, 247)') fail(at, `a browser in dark mode doesn't open light (data-theme ${start.theme}, background ${start.bg})`);
    let reached = false;
    if (name === 'webkit') reached = await p.evaluate(() => { const b = document.querySelector('.a11y-fab'); b?.focus(); return document.activeElement === b; });
    for (let i = 0; !reached && i < 400; i++) {
      await p.keyboard.press(tabKey(name));
      reached = await p.evaluate(() => document.activeElement?.classList.contains('a11y-fab'));
    }
    if (!reached) { fail(at, "can't reach the accessibility button with Tab"); await context.close(); continue; }
    await p.keyboard.press('Enter');
    const opened = await p.evaluate(() => { const a = document.getElementById('a11y'); return !!a && !a.hidden && a.getAttribute('role') === 'dialog' && a.contains(document.activeElement); });
    if (!opened) fail(at, "Enter doesn't open the dialog with focus inside it");
    let escaped = false;
    for (let i = 0; i < 70 && !escaped; i++) {
      await p.keyboard.press(i % 2 && name !== 'webkit' ? 'Shift+Tab' : 'Tab');
      escaped = await p.evaluate(() => !document.getElementById('a11y')?.contains(document.activeElement));
    }
    if (escaped) fail(at, 'Tab leaves the open dialog');
    for (let i = 0; i < 70; i++) await p.keyboard.press('Tab');
    if (!(await p.evaluate(() => document.getElementById('a11y')?.contains(document.activeElement)))) fail(at, 'Tab leaves the open dialog after going round it');
    await p.focus('#a11y input[value=dark]');
    await p.keyboard.press('Space');
    await p.focus('#a11y-contrast');
    await p.keyboard.press('Space');
    const applied = await p.evaluate(() => document.documentElement.dataset.theme === 'dark' && document.documentElement.dataset.contrast === 'high'
      && document.querySelector('#a11y input[value=dark]')?.checked && document.getElementById('a11y-contrast')?.getAttribute('aria-checked') !== 'false' && document.getElementById('a11y-contrast')?.checked);
    if (!applied) fail(at, "choosing Dark and High contrast doesn't apply them, or doesn't show them as chosen");
    await p.keyboard.press('Escape');
    const closed = await p.evaluate(() => document.getElementById('a11y')?.hidden && document.activeElement?.classList.contains('a11y-fab'));
    if (!closed) fail(at, "Escape doesn't close the dialog and put focus back on its button");
    await p.keyboard.press('Alt+KeyA');
    if (!(await p.evaluate(() => !document.getElementById('a11y')?.hidden && document.getElementById('a11y')?.contains(document.activeElement)))) fail(at, "Alt+A doesn't open the dialog");
    await p.keyboard.press('Escape');
    await p.reload({ waitUntil: 'load' });
    const kept = await p.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.dataset.contrast]);
    if (kept.join() !== 'dark,high') fail(at, `the choices don't last after a reload (theme ${kept[0]}, contrast ${kept[1]})`);
    await p.keyboard.press('Alt+KeyA');
    if (!(await p.evaluate(() => document.querySelector('#a11y input[value=dark]')?.checked))) fail(at, 'after a reload the dialog no longer shows Dark as chosen');
    await context.close();
  }
}

// axe on a page that's open in p.
async function axeCheck(p, at) {
  await p.evaluate(axeSource);
  const result = await p.evaluate(async () =>
    // @ts-ignore
    await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }),
  );
  for (const v of result.violations) fail(at, `axe ${v.id} (${v.impact}): ${v.help}. ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
}

// Each panel setting on its own, and all of them at once, set as the panel
// saves them. "Match my system" is checked with the browser in dark mode.
const settings = [
  { theme: 'dark' }, { theme: 'system' }, { contrast: 'high' }, { contrast: 'high', theme: 'dark' }, { size: '1.75' },
  { mono: 'on' }, { sat: 'low' }, { leading: '3' }, { tracking: '3' }, { words: '3' }, { font: 'readable' },
  { align: 'left' }, { guide: 'on' }, { links: 'on' }, { focus: 'strong' }, { cursor: 'big' }, { outline: 'on' }, { motion: 'off' },
];
const allOn = { theme: 'dark', contrast: 'high', size: '1.75', mono: 'on', leading: '3', tracking: '3', words: '3', font: 'readable', align: 'left', guide: 'on', links: 'on', focus: 'strong', cursor: 'big', outline: 'on', motion: 'off' };
const settingPages = ['/', '/docs/quickstart', '/example-report', '/download', '/accessibility'];

// axe with the panel open, on a page, with some settings saved.
async function axePanel(browser, base, page, prefs, open) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce', colorScheme: 'dark' });
  if (prefs) await context.addInitScript((v) => localStorage.setItem('cm-prefs', v), JSON.stringify(prefs));
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + page, { waitUntil: 'load' });
  const at = `${page} with ${prefs ? JSON.stringify(prefs) : 'no settings'}${open ? ', panel open' : ''}`;
  for (const e of errors) fail(at, `script error: ${e}`);
  // The full example report is the CLI's own page, without the panel.
  if (!(await p.evaluate(() => !!document.getElementById('a11y')))) { await context.close(); return; }
  if (prefs) {
    const missing = await p.evaluate((prefs) => Object.entries(prefs).filter(([k, v]) => document.documentElement.getAttribute(`data-${k}`) !== v).map(([k]) => k), prefs);
    if (missing.length) fail(at, `not applied before the page's own scripts: ${missing.join(', ')}`);
  }
  if (open) {
    await p.keyboard.press('Alt+KeyA');
    if (await p.evaluate(() => document.getElementById('a11y')?.hidden)) fail(at, "the panel didn't open");
  }
  await axeCheck(p, at);
  await context.close();
}

// One page of each type, also checked with axe in light at 390 and dark at
// 1440 (every page gets dark at 390 and light at 1440).
const typePages = ['/', '/platforms', '/fabric', '/docs', '/docs/quickstart', '/changelog', '/security', '/download', '/404.html'];

// The redesign's moving parts, in each browser.
async function designParts(browser, name, base) {
  const ctx = (o = {}) => browser.newContext({ viewport: { width: 1440, height: 900 }, ...o });
  // Install tabs: the visitor's computer first, the others a press away.
  {
    const c = await ctx({ reducedMotion: 'reduce', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
    const p = await c.newPage();
    await p.goto(base + '/', { waitUntil: 'load' });
    const at = `install tabs on / in ${name}`;
    const shown = () => p.evaluate(() => [...document.querySelectorAll('.endcmds li')].filter((li) => !li.hidden).map((li) => `${li.dataset.os}:${li.querySelector('code')?.textContent}`));
    const a = await shown();
    if (a.length !== 1 || !a[0].startsWith('windows:')) fail(at, `a Windows visitor sees ${a.join(', ') || 'nothing'}`);
    else if (!/(^|\s)https:\/\/countermark\.sh\/install\.ps1(\s|$)/.test(a[0])) fail(at, `the Windows command has no https:// address: ${a[0]}`);
    await p.click('.ostabs button[data-os=linux]');
    const b = await shown();
    if (b.length !== 1 || !b[0].startsWith('linux:') || !/(^|\s)https:\/\/countermark\.sh\/install(\s|$)/.test(b[0])) fail(at, `after picking Linux it shows ${b.join(', ')}`);
    if ((await p.getAttribute('.ostabs button[data-os=linux]', 'aria-pressed')) !== 'true') fail(at, "the Linux button doesn't show as picked");
    await c.close();
  }
  // The results tiles: a tile shows its question, a cause shows its misses.
  {
    const c = await ctx({ reducedMotion: 'reduce' });
    const p = await c.newPage();
    await p.goto(base + '/', { waitUntil: 'load' });
    const at = `results tiles on / in ${name}`;
    const n = await p.locator('[data-tiles] button').count();
    if (n !== 60) fail(at, `${n} tiles; the run asked 60 questions`);
    await p.locator('[data-tiles] button').nth(0).click();
    const q = await p.textContent('[data-d-q]');
    if (q !== (await p.getAttribute('[data-tiles] button >> nth=0', 'data-q'))) fail(at, "picking the first tile doesn't show its question");
    await p.click('[data-filter]');
    const dim = await p.locator('[data-tiles] button.dim').count();
    if (!dim) fail(at, 'a cause button dims nothing');
    await c.close();
  }
  // Platform rows: an anchor link opens its row, and a row opens and closes.
  {
    const c = await ctx({ reducedMotion: 'reduce' });
    const p = await c.newPage();
    await p.goto(base + '/platforms#databricks', { waitUntil: 'load' });
    const at = `platform rows in ${name}`;
    const open = await p.evaluate(() => [...document.querySelectorAll('details.prow[open]')].map((d) => d.id));
    if (open.join() !== 'databricks') fail(at, `/platforms#databricks opens ${open.join(', ') || 'nothing'}`);
    await p.click('#foundry > summary');
    if (!(await p.evaluate(() => document.getElementById('foundry').open))) fail(at, "a row doesn't open when pressed");
    await p.focus('#foundry > summary');
    await p.keyboard.press('Enter');
    if (await p.evaluate(() => document.getElementById('foundry').open)) fail(at, "a row doesn't close with Enter");
    await c.close();
  }
  // Docs menu: behind its button on a phone; on a wide screen the groups
  // fold and the menu remembers the ones opened.
  {
    const c = await ctx({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    const p = await c.newPage();
    await p.goto(base + '/docs/quickstart', { waitUntil: 'load' });
    const at = `docs menu in ${name}`;
    if (await p.evaluate(() => document.getElementById('dmenu').open)) fail(at, 'the docs menu is open on a phone');
    await p.click('#dmenu > summary');
    const cur = await p.evaluate(() => { const a = document.querySelector('#dmenu a[aria-current=page]'); return !!a && a.getBoundingClientRect().height > 0; });
    if (!cur) fail(at, "the phone docs menu doesn't show the current page");
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(base + '/docs/quickstart', { waitUntil: 'load' });
    const g = await p.evaluate(() => { const d = [...document.querySelectorAll('details.sgroup')].find((x) => !x.open); return d?.dataset.group ?? null; });
    if (!g) fail(at, 'every docs menu group is already open');
    else {
      await p.click(`details.sgroup[data-group="${g}"] > summary`);
      await p.reload({ waitUntil: 'load' });
      if (!(await p.evaluate((g) => document.querySelector(`details.sgroup[data-group="${g}"]`)?.open, g))) fail(at, `the menu forgets that ${g} was opened`);
    }
    await c.close();
  }
  // The clip: it switches to 100 at the second the fixed run starts, and the
  // pause button stops it and every animation. Chromium only: the test
  // browsers of Firefox and WebKit can't play H.264.
  if (name === 'chromium') {
    const c = await ctx({ reducedMotion: 'no-preference' });
    const p = await c.newPage();
    await p.goto(base + '/', { waitUntil: 'load' });
    const at = `the home clip in ${name}`;
    // It plays once half of it is on screen; at 900 pixels tall it starts lower.
    await p.evaluate(() => document.getElementById('hero-clip')?.scrollIntoView({ block: 'center' }));
    const started = await p.waitForFunction(() => { const v = document.getElementById('hero-clip'); return v && !v.paused && v.readyState >= 2; }, null, { timeout: 30000 }).then(() => true, () => false);
    if (!started) fail(at, "the clip doesn't start by itself with motion on");
    else {
      const at2 = Number(await p.getAttribute('[data-hero-clip]', 'data-switch-at'));
      await p.evaluate((t) => { document.getElementById('hero-clip').currentTime = t - 1; }, at2);
      const before = await p.evaluate(() => document.querySelector('[data-stage-art]').hasAttribute('data-right'));
      await p.waitForFunction((t) => document.getElementById('hero-clip').currentTime > t + 0.3, at2, { timeout: 15000 }).catch(() => fail(at, `the clip doesn't play past ${at2} s after a seek`));
      const after = await p.evaluate(() => document.querySelector('[data-stage-art]').hasAttribute('data-right'));
      if (before || !after) fail(at, `the stamp doesn't turn to 100 at ${at2} s (before: ${before}, after: ${after})`);
      await p.click('.vid .pause');
      await p.waitForTimeout(200);
      const st = await p.evaluate(() => ({ paused: document.getElementById('hero-clip').paused, page: document.documentElement.hasAttribute('data-paused'), running: document.getAnimations().filter((a) => a.playState === 'running').length, tool: getComputedStyle(document.querySelector('.hstamp .tool')).display }));
      if (!st.paused || !st.page) fail(at, "the pause button doesn't stop the clip and the page");
      if (st.running) fail(at, `${st.running} animations still run after pause`);
      if (st.tool !== 'none') fail(at, 'the stamper still shows after pause');
      await p.click('.vid .pause');
      await p.waitForTimeout(300);
      if (await p.evaluate(() => document.getElementById('hero-clip').paused)) fail(at, "play doesn't start the clip again");
    }
    await c.close();
  }
}

const list = pages();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
// The home page runs `countermark demo` as WebAssembly. Its result must match
// the output shown before it runs, which check-snippets.mjs checks against the
// CLI. Started from the keyboard, in every browser.
async function browserDemo(browser, name, base) {
  if (!existsSync(join(DIST, 'demo', 'countermark.wasm.gz'))) {
    if (process.env.CI) fail('/', 'the build has no browser demo (dist/demo/countermark.wasm.gz)');
    return;
  }
  const gz = statSync(join(DIST, 'demo', 'countermark.wasm.gz')).size;
  if (gz > 5 * 1024 * 1024) fail('/', `the browser demo is ${(gz / 1048576).toFixed(1)} MB gzipped; the limit is 5 MB`);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  let early = false, clicked = false;
  p.on('request', (r) => { if (/\.wasm(\.gz)?$|wasm_exec\.js$/.test(new URL(r.url()).pathname) && !clicked) early = true; });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await p.goto(base + '/', { waitUntil: 'networkidle' });
    const shown = (await p.textContent('#run pre')).match(/score=(\d+) pass=(\d+) fail=(\d+) unclear=(\d+)/);
    if (!shown) { fail(`/ (${name})`, 'the demo output shown has no score= line'); return; }
    if (early) fail(`/ (${name})`, 'the browser demo downloads before Run is pressed');
    await p.focus('[data-run]');
    clicked = true;
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => /^(Done|.*Reload)/.test(document.querySelector('#run [role=status]')?.textContent ?? ''), null, { timeout: 120000 });
    const status = await p.textContent('#run [role=status]');
    const got = status.match(/Score (\d+) out of 100: (\d+) pass, (\d+) fail, (\d+) unclear/);
    if (!got) { fail(`/ (${name})`, `the browser demo didn't finish: ${status}`); return; }
    if (got.slice(1).join() !== shown.slice(1).join()) fail(`/ (${name})`, `the browser demo gives ${got.slice(1).join(' ')}, the output shown says ${shown.slice(1).join(' ')}`);
    if (!(await p.textContent('#run pre')).includes(`Score ${got[1]} / 100`)) fail(`/ (${name})`, "the browser demo's screen has no result block");
    if (await p.isDisabled('[data-save]')) fail(`/ (${name})`, "the report can't be saved after the browser demo");
    for (const e of errors) fail(`/ (${name})`, `error while running the browser demo: ${e.slice(0, 200)}`);
  } finally {
    await p.close();
  }
}

const engines = { chromium: () => chromium.launch({ executablePath: chromePath() }), firefox: () => firefox.launch(), webkit: () => webkit.launch() };
try {
  for (const name of wanted) {
    const browser = await engines[name]();
    try {
      for (const page of list) {
        if (name === 'chromium') {
          await full(browser, base, page, 390, 'dark');
          await full(browser, base, page, 1440, 'light');
          if (typePages.includes(page)) { await full(browser, base, page, 390, 'light'); await full(browser, base, page, 1440, 'dark'); }
          for (const width of [320, 768, 1024]) await layout(browser, name, base, page, { width });
          await layout(browser, name, base, page, { width: 640, scale: 2, zoom: '200%' });
          await layout(browser, name, base, page, { width: 320, scale: 4, zoom: '400%' });
          await noJs(browser, base, page);
        } else {
          for (const width of [320, 390, 768, 1024, 1440]) await layout(browser, name, base, page, { width });
        }
      }
      for (const j of journeys) await journey(browser, name, base, j);
      await skipAndMenu(browser, name, base);
      await docsColumns(browser, name, base);
      await a11yPanel(browser, name, base);
      if (name === 'chromium') {
        for (const page of list) await axePanel(browser, base, page, null, true);
        for (const page of list) await axePanel(browser, base, page, allOn, true);
        for (const prefs of settings) for (const page of settingPages) await axePanel(browser, base, page, prefs, false);
      }
      await designParts(browser, name, base);
      await browserDemo(browser, name, base);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}

// Page weight, with text files compressed as the server sends them.
if (weights.length) {
  const kb = (n) => (n / 1024).toFixed(1);
  const rows = [...weights].sort((a, b) => b.packed - a.packed).map((w) => `| ${w.page} | ${kb(w.packed)} | ${kb(w.bytes)} |`);
  const table = `### Page weight\n\n| Page | KB sent | KB unpacked |\n|---|---|---|\n${rows.join('\n')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + '\n');
  if (process.env.WEIGHTS) console.log(table);
  for (const [page, limit] of Object.entries(budget.pages)) {
    const w = weights.find((x) => x.page === page);
    if (w && w.packed > limit) fail(page, `weighs ${w.packed} bytes sent; the budget in page-budget.json is ${limit}`);
  }
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems on ${list.length} pages.`);
  process.exit(1);
}
const chromiumOnly = wanted.includes('chromium') ? ` In Chromium also: axe in light and dark, 200% and 400% zoom, reduced motion, no JavaScript, and ${stops} Tab stops, each with a visible focus ring.` : '';
console.log(`Checked ${list.length} pages in ${wanted.join(', ')}: ${layouts} layouts, the skip link, the phone menu, the docs columns and ${journeys.length} keyboard journeys and the browser demo in each browser.${chromiumOnly} No problems.`);
