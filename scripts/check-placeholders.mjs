// Fails when anything public still reads like it isn't finished. It reads
// every built page (dist/**/*.html: the text, alt, title and aria-label
// attributes, figure captions and the description), the Markdown copies of
// the docs and the text files (dist/**/*.md, *.txt), and fails on:
//
//   "To be set", "To be completed", "TBD", "TODO", "coming soon", "not yet",
//   "None yet", "planned", "there's no ... yet" / "there is no ... yet",
//   "we'll publish" / "we will publish", "placeholder", "lorem", a "Draft."
//   badge, any element with a `todo` class, and a .todo rule in the CSS.
//
// Any case, straight or curly apostrophes.
//
//   node scripts/check-placeholders.mjs        (after npm run build)
//
// Reword first: "Planned maintenance" can be "Scheduled maintenance", and a
// feature that isn't there is left out, not announced. When a page has to
// use one of these words (the changelog quoting a stage name of its day),
// add it to scripts/placeholder-exceptions.json:
//
//   { "page": "/changelog/", "phrase": "the exact words as the page shows them",
//     "reason": "why it can't be reworded, for the owner to approve" }
//
// Every entry needs a page, a phrase with one of the words above, and a
// reason of 20 characters or more. An entry that no longer matches fails,
// so the list stays short.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
export const terms = [
  /\bto be set\b/i,
  /\bto be completed\b/i,
  /\bTBD\b/i,
  /\bTODO\b/i,
  /\bcoming soon\b/i,
  /\bnot yet\b/i,
  /\bnone yet\b/i,
  /\bplanned\b/i,
  /\bthere(?:'s| is) no\b[^.!?]{0,80}?\byet\b/i,
  /\bwe(?:'ll| will) publish\b/i,
  /\bplaceholder/i,
  /\blorem\b/i,
  /\bDraft\.(?=\s|$)/,
];

const exceptions = JSON.parse(readFileSync('scripts/placeholder-exceptions.json', 'utf8'));
const problems = [];
for (const [i, e] of exceptions.entries()) {
  const n = `placeholder-exceptions.json entry ${i + 1}`;
  if (!e.page || !e.phrase) problems.push(`${n}: needs a page and the exact phrase`);
  else if (!e.reason || e.reason.trim().length < 20) problems.push(`${n} (${e.page}, "${e.phrase}"): needs a written reason the owner can approve`);
  else if (!terms.some((re) => re.test(e.phrase))) problems.push(`${n}: "${e.phrase}" has none of the words this check looks for, so it isn't needed`);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const all = walk(DIST);
const pagesHtml = all.filter((f) => f.endsWith('.html'));
if (pagesHtml.length < 30) { console.error(`Only ${pagesHtml.length} pages. Run npm run build first.`); process.exit(2); }
const pageOf = (f) => '/' + relative(DIST, f).split(sep).join('/').replace(/index\.html$/, '');

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const norm = (s) => s.replace(/[‘’ʼ]/g, "'").replace(/\s+/g, ' ');
function visible(src) {
  const attrs = [...src.matchAll(/\s(?:alt|title|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  const meta = [...src.matchAll(/<meta (?:name|property)="(?:description|og:description|twitter:description|og:title|twitter:title)" content="([^"]*)"/g)].map((m) => m[1]);
  const text = src.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return norm(decode([text, ...attrs, ...meta].join(' \n ')));
}

const used = new Set();
function scan(page, text) {
  for (const [i, e] of exceptions.entries()) {
    if (e.page.replace(/\/$/, '') !== page.replace(/\/$/, '')) continue;
    const phrase = norm(e.phrase);
    if (text.includes(phrase)) { used.add(i); text = text.split(phrase).join(' '); }
  }
  for (const re of terms) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    for (const m of text.matchAll(g)) {
      problems.push(`${page}: "${m[0]}" in "${text.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60).trim()}"`);
    }
  }
}

for (const f of pagesHtml) {
  const src = readFileSync(f, 'utf8');
  const page = pageOf(f);
  scan(page, visible(src));
  // An element styled as unfinished: class="todo", class="x todo".
  for (const m of src.matchAll(/<[a-z][^>]*\sclass="[^"]*\btodo\b[^"]*"[^>]*>/gi)) problems.push(`${page}: element with the todo class: ${m[0].slice(0, 120)}`);
  for (const m of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) if (/\.todo\b/.test(m[1])) problems.push(`${page}: inline CSS still styles .todo`);
}
for (const f of all.filter((f) => f.endsWith('.md') || f.endsWith('.txt'))) {
  scan('/' + relative(DIST, f).split(sep).join('/'), norm(readFileSync(f, 'utf8')));
}
for (const f of all.filter((f) => f.endsWith('.css'))) {
  if (/\.todo\b/.test(readFileSync(f, 'utf8'))) problems.push(`${relative(DIST, f)}: the CSS still has a .todo rule`);
}
for (const [i, e] of exceptions.entries()) {
  if (!used.has(i) && e.page && e.phrase) problems.push(`placeholder-exceptions.json entry ${i + 1} (${e.page}, "${e.phrase}") no longer matches anything: remove it`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems. Write the real value, reword it, or leave out what doesn't exist.`);
  process.exit(1);
}
console.log(`Checked ${pagesHtml.length} pages and their Markdown and text copies: no unfinished copy (${exceptions.length} exceptions, each with its reason).`);
for (const e of exceptions) console.log(`  exception: ${e.page} "${e.phrase}": ${e.reason}`);
