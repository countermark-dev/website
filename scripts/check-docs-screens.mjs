// Fails when a screenshot in the docs isn't sourced: every docs screen comes
// from the product's screen harnesses through src/data/docs-screens.json
// (scripts/sync-docs-screens.mjs writes them). Checks, with no build and no
// network:
//
// - every manifest entry names a known source, the harness screen, the CI
//   run or ci-shots folder and commit it came from, a crop box, callouts
//   inside the box, alt text, and a page that uses it;
// - both its files are in src/assets/docs, the size of the crop box;
// - every file in src/assets/docs belongs to an entry;
// - every <ProductScreen id> in the docs names an entry, on the entry's own page;
// - no docs page shows a raster image any other way (an import, a Markdown
//   image or an <img>, <Image>, <Picture> or <Shot> tag). The clips' posters
//   (<video poster>) and the generated badge SVG aren't screenshots.
//
//   node scripts/check-docs-screens.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pngSize } from './lib/png.mjs';

const MANIFEST = 'src/data/docs-screens.json';
const ASSETS = 'src/assets/docs';
const DOCS = 'src/content/docs/docs';
const m = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
const slash = (p) => p.split(sep).join('/');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// The docs pages, by slug (fabric-workload/first-check), and the screens each uses.
const pages = new Map();
for (const f of walk(DOCS).filter((p) => /\.mdx?$/.test(p))) {
  const slug = slash(relative(DOCS, f)).replace(/\.mdx?$/, '').replace(/\/index$/, '');
  pages.set(slug, { file: slash(f), src: readFileSync(f, 'utf8') });
}
const used = new Map(); // id -> [slug]
for (const [slug, { file, src }] of pages) {
  const body = src.replace(/```[\s\S]*?```/g, '');
  for (const s of body.matchAll(/<ProductScreen\b[^>]*\bid=["']([^"']+)["']/g)) used.set(s[1], [...(used.get(s[1]) ?? []), slug]);
  if (/<ProductScreen\b(?![^>]*\bid=["'][^"']+["'])[^>]*>/.test(body)) fail(file, '<ProductScreen> without a plain id="..."');
  const raster = /\.(png|jpe?g|webp|avif|gif)\b/i;
  for (const line of body.split('\n')) {
    if (/^\s*import\b/.test(line) && raster.test(line)) fail(file, `imports an image directly: ${line.trim()}. Add it to ${MANIFEST} and use <ProductScreen id>.`);
    if (/!\[[^\]]*\]\([^)]+\.(png|jpe?g|webp|avif|gif)/i.test(line)) fail(file, `shows a Markdown image: ${line.trim().slice(0, 100)}. Use <ProductScreen id>.`);
    if (/<(img|Image|Picture|Shot)\b/.test(line)) fail(file, `shows an image tag: ${line.trim().slice(0, 100)}. Use <ProductScreen id>.`);
  }
}

const ids = new Set();
const known = new Set();
for (const [i, im] of m.images.entries()) {
  const at = `${MANIFEST} image ${i + 1}${im.id ? ` (${im.id})` : ''}`;
  if (!im.id || !/^[a-z0-9-]+$/.test(im.id)) { fail(at, 'needs an id of lower-case letters, digits and hyphens'); continue; }
  if (ids.has(im.id)) fail(at, 'the id is used twice');
  ids.add(im.id);
  const src = m.sources[im.source];
  if (!src) fail(at, `source "${im.source}" isn't in sources`);
  else if (!(im.artifact in src.artifacts)) fail(at, `artifact "${im.artifact}" isn't one of ${im.source}'s artifacts`);
  if (!im.screen) fail(at, 'needs the harness screen ID');
  if (!(Number.isInteger(im.run) && im.run > 0) && !im.ciShots) fail(at, 'needs the CI run it came from (run) or its ci-shots folder (ciShots)');
  if (!/^[0-9a-f]{7,40}$/.test(im.commit ?? '')) fail(at, 'needs the commit it came from');
  if (!im.alt || im.alt.length < 40) fail(at, 'needs alt text that says what the screen shows');
  if (typeof im.example !== 'boolean') fail(at, 'needs example: true or false');
  const c = im.crop ?? {};
  if (![c.x, c.y, c.w, c.h].every((v) => Number.isInteger(v) && v >= 0) || !c.w || !c.h) fail(at, 'needs a crop box { x, y, w, h } in whole pixels');
  for (const [k, p] of (im.callouts ?? []).entries()) {
    if (!(p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h)) fail(at, `callout ${k + 1} is outside the crop box`);
    if (!p.text) fail(at, `callout ${k + 1} needs its text`);
  }
  const slug = `fabric-workload/${im.page}`.replace(/\/index$/, '');
  if (!pages.has(slug)) fail(at, `page "${im.page}" isn't a Countermark for Fabric docs page`);
  const on = used.get(im.id) ?? [];
  if (!on.length) fail(at, `isn't used: put <ProductScreen id="${im.id}" /> on ${slug}`);
  for (const p of on) if (p !== slug) fail(at, `is used on ${p}, but the manifest says ${slug}`);
  for (const theme of ['light', 'dark']) {
    if (!im.files?.[theme]) fail(at, `needs the harness file for ${theme}`);
    const f = `${ASSETS}/${im.id}-${theme}.png`;
    known.add(f);
    if (!existsSync(f)) { fail(at, `${f} is missing. Run node scripts/sync-docs-screens.mjs --only ${im.id}`); continue; }
    const { width, height } = pngSize(readFileSync(f));
    if (width !== c.w || height !== c.h) fail(f, `is ${width}x${height}, the crop box is ${c.w}x${c.h}`);
  }
}
for (const id of used.keys()) if (!ids.has(id)) fail(`<ProductScreen id="${id}">`, `no such image in ${MANIFEST}`);
for (const f of existsSync(ASSETS) ? walk(ASSETS).map(slash) : []) if (!known.has(f)) fail(f, `isn't in ${MANIFEST}, so nothing says where it came from`);

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems. Every docs screenshot comes from a CI screen harness, through ${MANIFEST}.`);
  process.exit(1);
}
console.log(`Checked ${m.images.length} docs screens and ${pages.size} docs pages: each screen has its source, run, commit, crop and files, and nothing else shows an image.`);
