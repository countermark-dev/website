// Screenshots of a few pages, before and after a change, for review in the
// pull request. "Before" is the live site, "after" is the build in dist.
// Each page in light and dark at 375, 768, 1280 and 1600 pixels, full
// length. Then, on this build, the /partners form in each state, with the
// service's answers made up. axe runs on every screenshot; a serious or
// critical problem on the "after" side fails the job.
//
//   node scripts/screenshots.mjs [out-folder]     (after npm run build)
//
// SHOT_PAGES=/,/support,/fabric,/partners picks the pages; a missing page is the 404.
// BEFORE_URL is the site to compare with (default https://countermark.sh).
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const DIST = 'dist';
const out = process.argv[2] ?? 'screenshots';
const before = (process.env.BEFORE_URL ?? 'https://countermark.sh').replace(/\/$/, '');
const pages = (process.env.SHOT_PAGES ?? '/,/support,/fabric,/partners,/no-such-page').split(',').map((p) => p.trim()).filter(Boolean);
const nameOf = (p) => (p === '/no-such-page' ? '404' : p.replace(/^\//, '').replace(/\//g, '-') || 'home');
const widths = [375, 768, 1280, 1600];
const themes = ['light', 'dark'];

if (!existsSync(join(DIST, '404.html'))) { console.error('No build in dist. Run npm run build first.'); process.exit(2); }

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(DIST, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(readFileSync(join(DIST, '404.html'))); return; }
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const after = `http://127.0.0.1:${server.address().port}`;

const chromePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: chromePath });
const rows = [];
async function axeRun(p) {
  await p.evaluate(axeSource);
  return p.evaluate(async () =>
    // @ts-ignore
    await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }),
  );
}
const axeBad = async (p) => (await axeRun(p)).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
let failed = 0;
try {
  for (const [side, base] of [['before', before], ['after', after]]) {
    mkdirSync(join(out, side), { recursive: true });
    for (const page of pages) {
      for (const theme of themes) {
        for (const width of widths) {
          const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
          // cm-me: our own visit, left out of the live site's page views (see /privacy).
          await context.addInitScript((theme) => {
            localStorage.setItem('cm-me', '1');
            localStorage.setItem('cm-prefs', JSON.stringify({ theme }));
          }, theme);
          const p = await context.newPage();
          const res = await p.goto(base + page, { waitUntil: 'networkidle' });
          const file = join(out, side, `${nameOf(page)}-${theme}-${width}.png`);
          await p.screenshot({ path: file, fullPage: true });
          const result = await axeRun(p);
          const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
          if (side === 'after') failed += bad.length;
          for (const v of bad) console.log(`${side} ${page} ${theme} ${width}px: axe ${v.id} (${v.impact}): ${v.help}`);
          rows.push(`| ${side} | ${page} | ${new URL(p.url()).pathname} | ${res?.status() ?? ''} | ${theme} | ${width} | ${bad.length} | ${result.violations.length} |`);
          await context.close();
        }
      }
    }
  }
  // The partner form's states, on this build only. The service is never
  // called: each answer is made up here, in the shape the service sends.
  if (pages.includes('/partners')) {
    const valid = { company: 'Contoso Consulting', mpnId: '1234567', tenantId: '11111111-2222-3333-4444-555555555555', contactName: 'Ada Example', contactEmail: 'ada@contoso.com' };
    const err = (code, message, extra = {}) => ({ error: { code, message, ...extra } });
    const states = [
      { name: 'empty', fill: {}, reply: null },
      { name: 'server-400', fill: valid, reply: [400, err('invalid_input', 'mpnId: A Microsoft Partner ID is 6 to 10 digits')] },
      { name: 'sent-201', fill: valid, reply: [201, { partnerId: 'x', message: "Thanks. We'll email you when your application is decided, usually within two business days." }] },
      { name: 'already-409', fill: valid, reply: [409, err('already_applied', "There's already an application for this tenant. We'll email the contact on it when it's decided.")] },
      { name: 'limited-429', fill: valid, reply: [429, err('rate_limited', 'Too many requests. Try again in 30 seconds.', { retryAfter: 30 })] },
      { name: 'down', fill: valid, reply: 'abort' },
    ];
    mkdirSync(join(out, 'states'), { recursive: true });
    for (const st of states) {
      for (const theme of themes) {
        for (const width of [375, 1280]) {
          const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
          await context.addInitScript((theme) => localStorage.setItem('cm-prefs', JSON.stringify({ theme })), theme);
          const p = await context.newPage();
          await p.route('https://api.countermark.sh/**', (r) => (st.reply === 'abort' ? r.abort() : r.fulfill({ status: st.reply[0], contentType: 'application/json', body: JSON.stringify(st.reply[1]) })));
          await p.goto(after + '/partners', { waitUntil: 'networkidle' });
          for (const [k, v] of Object.entries(st.fill)) await p.fill('#' + k, v);
          await p.click('form.apply button[type=submit]');
          await p.waitForTimeout(400);
          const focus = await p.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
          await p.screenshot({ path: join(out, 'states', `partners-${st.name}-${theme}-${width}.png`), fullPage: true });
          const bad = await axeBad(p);
          failed += bad.length;
          for (const v of bad) console.log(`partners ${st.name} ${theme} ${width}px: axe ${v.id} (${v.impact}): ${v.help}`);
          rows.push(`| after | /partners, ${st.name} | focus on ${focus} | | ${theme} | ${width} | ${bad.length} | |`);
          await context.close();
        }
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}

const table = `### Screenshots\n\nBefore: ${before}. After: this build.\n\n| Side | Page | Shown | Status | Theme | Width | axe serious or critical | axe, all |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + '\n');
if (failed) { console.log(`${failed} serious or critical axe problems after the change.`); process.exit(1); }
console.log(`${rows.length} screenshots in ${out}. No serious or critical axe problems after the change.`);
