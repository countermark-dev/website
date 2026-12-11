// Fails when the site's words break the writing rules: no em dashes, and none
// of the words below. It reads what readers see: the text of every built
// page (dist/), and the Markdown and README sources.
//
//   node scripts/check-copy.mjs        (after npm run build)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const banned = [
  'powerful', 'robust', 'cutting-edge', 'seamless', 'delve', 'leverage', 'unlock', 'elevate', 'comprehensive',
  'transformative', 'groundbreaking', 'game-changing', 'revolutionary', 'state-of-the-art',
];
// Whole words, any case, with common endings: "seamlessly", "leveraging", "unlocks".
const wordRe = new RegExp(`\\b(${banned.map((w) => w.replace(/-/g, '[-\\s]')).join('|')})(s|ly|d|ing|ed)?\\b`, 'gi');
const dashRe = /—/g; // em dash

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== 'node_modules' && name !== '_astro') walk(p, exts, out); }
    else if (exts.includes(extname(p))) out.push(p);
  }
  return out;
}

// Visible text of an HTML page: no scripts, styles or tags.
const textOf = (html) =>
  html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&mdash;|&#8212;|&#x2014;/gi, '—').replace(/&[a-z#0-9]+;/gi, ' ');

const files = [
  ...walk('dist', ['.html']).map((f) => [f, textOf(readFileSync(f, 'utf8'))]),
  ...walk('src/content', ['.md', '.mdx']).map((f) => [f, readFileSync(f, 'utf8')]),
  ['README.md', readFileSync('README.md', 'utf8')],
];
if (files.length < 30) { console.error(`Only ${files.length} files to check. Run npm run build first.`); process.exit(2); }

let problems = 0;
for (const [file, text] of files) {
  for (const re of [dashRe, wordRe]) {
    for (const m of text.matchAll(re)) {
      problems++;
      const at = text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).replace(/\s+/g, ' ').trim();
      console.log(`${file}: ${m[0] === '—' ? 'em dash' : `"${m[0]}"`} in "${at}"`);
    }
  }
}
if (problems) {
  console.log(`\n${problems} problems. Use a full stop, comma or colon for a dash, and plain words for the rest.`);
  process.exit(1);
}
console.log(`Checked ${files.length} files: no em dashes, none of the ${banned.length} words.`);
