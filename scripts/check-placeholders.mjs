// Fails when a built page still reads like it isn't finished: "To be
// completed", "TBD", "TODO", "coming soon", "None yet", "lorem" or
// "placeholder", in any case, in the page's text or in its alt, title and
// aria-label attributes and its description.
//
//   node scripts/check-placeholders.mjs        (after npm run build)
//
// Fix the copy first. When a page uses one of these words for a real reason
// (a doc about CLI syntax may say "placeholder"), add it to
// scripts/placeholder-exceptions.json: the page, the exact phrase as the
// page shows it, and why. An exception that no longer matches fails too, so
// the list stays short.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const terms = [/to be completed/i, /\bTBD\b/i, /\bTODO\b/i, /coming soon/i, /none yet/i, /lorem/i, /placeholder/i];

const exceptions = JSON.parse(readFileSync('scripts/placeholder-exceptions.json', 'utf8'));
const problems = [];
for (const [i, e] of exceptions.entries()) {
  if (!e.page || !e.phrase || !e.reason || e.reason.trim().length < 10) problems.push(`placeholder-exceptions.json entry ${i + 1}: needs a page, a phrase and a written reason`);
  else if (!terms.some((re) => re.test(e.phrase))) problems.push(`placeholder-exceptions.json entry ${i + 1}: "${e.phrase}" has none of the words this check looks for`);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.html')) out.push(p);
  }
  return out;
}
const files = walk(DIST);
if (files.length < 30) { console.error(`Only ${files.length} pages. Run npm run build first.`); process.exit(2); }
const pageOf = (f) => '/' + relative(DIST, f).split(sep).join('/').replace(/index\.html$/, '');

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
function visible(src) {
  const attrs = [...src.matchAll(/\s(?:alt|title|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  const meta = [...src.matchAll(/<meta (?:name|property)="(?:description|og:description|twitter:description)" content="([^"]*)"/g)].map((m) => m[1]);
  const text = src.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return decode([text, ...attrs, ...meta].join(' \n ')).replace(/\s+/g, ' ');
}

const used = new Set();
for (const f of files) {
  const page = pageOf(f);
  let text = visible(readFileSync(f, 'utf8'));
  for (const [i, e] of exceptions.entries()) {
    if (e.page.replace(/\/$/, '') !== page.replace(/\/$/, '')) continue;
    if (text.includes(e.phrase)) { used.add(i); text = text.split(e.phrase).join(' '); }
  }
  for (const re of terms) {
    const g = new RegExp(re.source, 'gi');
    for (const m of text.matchAll(g)) {
      problems.push(`${page}: "${m[0]}" in "${text.slice(Math.max(0, m.index - 50), m.index + m[0].length + 50).trim()}"`);
    }
  }
}
for (const [i, e] of exceptions.entries()) {
  if (!used.has(i)) problems.push(`placeholder-exceptions.json entry ${i + 1} (${e.page}, "${e.phrase}") no longer matches: remove it`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems. Write the real value, or say plainly that it doesn't exist yet.`);
  process.exit(1);
}
console.log(`Checked ${files.length} pages: no unfinished copy (${exceptions.length} exceptions, each with its reason).`);
