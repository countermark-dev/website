// Fails when any page, the docs menu or the CLI's README shows a release
// stage that doesn't match src/data/platforms.json (docs brief, section 4).
//
//   node scripts/check-stages.mjs        (after npm run build)
//
// 1. Every platform page shows its stage (and limitations) from the data.
// 2. Every element marked with a platform and a stage (cards, menu, tables)
//    has the stage the data gives that platform.
// 3. Visible text that names a platform next to a stage word agrees.
// 4. The old labels are gone: "Tested live", "(public preview)" in names,
//    "Not in v0.1", "(later)".
// 5. The CLI README's platform table (src/data/cli/readme-platforms.json,
//    written by the CLI's tools/siteref) has the same stages and limitations.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const data = JSON.parse(readFileSync('src/data/platforms.json', 'utf8'));
const stageName = (s) => data.stages[s].name;
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
const byHref = new Map(data.platforms.map((p) => [p.href, p]));
const byId = new Map(data.platforms.map((p) => [p.id, p]));

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.html')) out.push(p);
  }
  return out;
}
const visible = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

const files = walk(DIST);
const pageOf = (f) => '/' + relative(DIST, f).split(sep).join('/').replace(/index\.html$/, '').replace(/\.html$/, '');

// 1. Platform pages.
for (const p of data.platforms) {
  const f = join(DIST, p.href, 'index.html');
  if (!existsSync(f)) { fail(p.href, 'no page for this platform'); continue; }
  const html = readFileSync(f, 'utf8');
  const m = html.match(/class="pstage"[\s\S]*?data-stage="([a-z]+)"/);
  if (!m) fail(p.href, 'no release stage under the title (set platform: in the frontmatter)');
  else if (m[1] !== p.stage) fail(p.href, `shows ${m[1]}, the data says ${p.stage}`);
  if (p.limitations && !html.includes(`data-limitations="${p.id}"`)) fail(p.href, 'limitations line missing');
  if (/class="status"[^>]*role="note"/.test(html)) fail(p.href, 'still has the old hand-written status note');
}

// 2 to 4. Every page.
const tag = /<(a|span|li|tr|div)\b[^>]*>/g;
for (const f of files) {
  const page = pageOf(f);
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(tag)) {
    const t = m[0];
    const st = t.match(/data-stage="([a-z]+)"/);
    if (!st) continue;
    const pid = t.match(/data-platform="([a-z-]+)"/)?.[1];
    const href = t.match(/href="([^"#?]+)/)?.[1]?.replace(/\/$/, '');
    const p = pid ? byId.get(pid) : href ? byHref.get(href) : undefined;
    if (p && p.stage !== st[1]) fail(page, `${p.id} marked ${st[1]}, the data says ${p.stage}`);
  }
  if (page.startsWith('/changelog')) continue; // history keeps the words of its day
  const text = visible(html);
  if (/\btested live/i.test(text)) fail(page, 'uses "Tested live"; use the release stages');
  if (/\(public preview\)|\(later\)/i.test(text)) fail(page, 'a name carries "(public preview)" or "(later)"; use the stage pill');
  if (/Not in v0\.1/.test(text)) fail(page, 'stale "Not in v0.1"');
  for (const p of data.platforms) {
    for (const name of new Set([p.name, p.nav])) {
      const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`${esc}\\s*(?:\\(|:|,|is|are)?\\s*(Generally available|Public preview|Planned)\\b`, 'g');
      for (const mm of text.matchAll(re)) {
        if (mm[1] !== stageName(p.stage)) fail(page, `"${mm[0]}": the data says ${stageName(p.stage)}`);
      }
    }
  }
}

// 5. The CLI README.
const readme = 'src/data/cli/readme-platforms.json';
if (!existsSync(readme)) fail(readme, "missing: the CLI's tools/siteref writes it from README.md");
else {
  const rows = JSON.parse(readFileSync(readme, 'utf8'));
  for (const p of data.platforms) {
    const r = rows.find((x) => x.id === p.id);
    if (!r) { fail('README.md', `no row for ${p.id}`); continue; }
    if (r.stage !== stageName(p.stage)) fail('README.md', `${p.id} shows "${r.stage}", the data says "${stageName(p.stage)}"`);
    if ((r.limitations || null) !== (p.limitations || null)) fail('README.md', `${p.id} limitations differ: "${r.limitations}" vs "${p.limitations}"`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `  ${p}`).join('\n'));
  console.error(`\n${problems.length} problems.`);
  process.exit(1);
}
console.log(`Checked ${files.length} pages and the README: every release stage matches src/data/platforms.json.`);
