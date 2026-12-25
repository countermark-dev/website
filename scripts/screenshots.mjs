// Screenshots of a few pages, before and after a change, for review in the
// pull request. "Before" is the live site, "after" is the build in dist.
// Each page in light and dark at 375 and 1280 pixels, full
// length. axe runs on every screenshot; a serious or critical problem on
// the "after" side fails the job.
//
//   node scripts/screenshots.mjs [out-folder]     (after npm run build)
//
// SHOT_PAGES=/fabric,/partners picks the pages; a missing page is the 404.
// BEFORE_URL is the site to compare with (default https://countermark.sh).
// AFTER_URL compares with a deployed site, such as the pull request's
// preview, instead of dist. SHOT_WIDTHS=1440 picks the widths.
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
// The pages this change touches: the product pages, the new pages and the
// Countermark for Fabric docs.
const docs = ['install', 'permissions', 'first-check', 'trusted-definitions', 'schedules-and-alerts', 'trial', 'buying', 'partners', 'troubleshooting', 'faq'].map((p) => `/docs/fabric-workload/${p}`);
// And every other page the placeholder and facts work changed.
const other = ['/', '/platforms', '/roadmap', '/download', '/license', '/changelog', '/docs/release-stages', '/docs/glossary', '/docs/install', '/docs/bigquery', '/docs/test-snowflake'];
const defaultPages = ['/fabric', '/partners', '/sla', '/fabric/attestation', '/fabric/continuity', '/privacy', '/security', '/terms', '/support', '/docs/fabric-workload', ...docs, ...other].join(',');
const pages = (process.env.SHOT_PAGES ?? defaultPages).split(',').map((p) => p.trim()).filter(Boolean);
const nameOf = (p) => (p === '/no-such-page' ? '404' : p.replace(/^\//, '').replace(/\//g, '-') || 'home');
const widths = (process.env.SHOT_WIDTHS ?? '375,1280').split(',').map(Number);
const themes = ['light', 'dark'];

const afterUrl = (process.env.AFTER_URL ?? '').replace(/\/$/, '');
if (!afterUrl && !existsSync(join(DIST, '404.html'))) { console.error('No build in dist. Run npm run build first, or set AFTER_URL.'); process.exit(2); }

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(DIST, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(readFileSync(join(DIST, '404.html'))); return; }
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
if (!afterUrl) await new Promise((r) => server.listen(0, '127.0.0.1', r));
const after = afterUrl || `http://127.0.0.1:${server.address().port}`;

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
          // A full-page shot never scrolls, so lazy images below the fold would stay blank.
          await p.evaluate(async () => {
            const imgs = [...document.images];
            for (const img of imgs) img.loading = 'eager';
            await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
          });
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
} finally {
  await browser.close();
  if (!afterUrl) server.close();
}

const table = `### Screenshots\n\nBefore: ${before}. After: ${afterUrl || 'this build'}.\n\n| Side | Page | Shown | Status | Theme | Width | axe serious or critical | axe, all |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + '\n');
if (failed) { console.log(`${failed} serious or critical axe problems after the change.`); process.exit(1); }
console.log(`${rows.length} screenshots in ${out}. No serious or critical axe problems after the change.`);
