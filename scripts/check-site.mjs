// Checks the built site (dist/) for what a stranger would trip over, before
// it goes live. Any problem fails CI.
//
//   node scripts/check-site.mjs        (after npm run build)
//
// 1. Copy meant for us, not visitors: TODO, TBD, lorem, "goes here",
//    "coming soon", example.com, [FILL IN] brackets and the like.
// 2. Claims: every preview platform's page says it's in public preview, the platforms page
//    explains both statuses, and nothing suggests customers, users, partners,
//    funding or a team.
// 3. Links and addresses that don't work for a stranger: links to the
//    private GitHub repos before launch, and email links to any address
//    but the four in src/site.config.ts.
// 4. Private things: tenant and subscription IDs, Azure resource names, local
//    paths, tokens and keys, and source maps.
// 5. Search and sharing: a unique title and description on every page, a
//    canonical URL on countermark.sh, Open Graph and Twitter tags, a share
//    image of the right size, icons, a web manifest and a sitemap.
// 6. The blog is off (decision 0057): no blog pages and no mention of one.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep, extname } from 'node:path';
import { gunzipSync } from 'node:zlib';

const DIST = 'dist';
const SITE = 'https://countermark.sh';
const config = readFileSync('src/site.config.ts', 'utf8');
const launched = /export const launched = true;/.test(config);
// Set to true in site.config.ts once mail to countermark.sh is delivered.
const mailboxes = new Set([...config.matchAll(/'([a-z]+@countermark\.sh)'/g)].map((m) => m[1]));
if (mailboxes.size !== 4) { console.error(`src/site.config.ts should list 4 addresses; found ${mailboxes.size}.`); process.exit(2); }

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk(DIST);
const rel = (f) => '/' + relative(DIST, f).split(sep).join('/');
const html = files.filter((f) => f.endsWith('.html'));
if (html.length < 30) { console.error(`Only ${html.length} pages. Run npm run build first.`); process.exit(2); }
const pageOf = (f) => rel(f).replace(/index\.html$/, '');

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ');
// What a visitor reads: page text, plus alt text, titles, labels and meta content.
function visible(src) {
  const attrs = [...src.matchAll(/\s(?:alt|title|aria-label|content|placeholder)="([^"]*)"/g)].map((m) => m[1]);
  const text = src.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return decode(text + ' ' + attrs.join(' ')).replace(/\s+/g, ' ');
}
const near = (text, i, n = 50) => text.slice(Math.max(0, i - n), i + n).trim();

// 1. Notes to ourselves.
const placeholders = [
  /\bTODO\b/, /\bTBD\b/, /\bFIXME\b/, /\bXXX\b/, /lorem/i, /ipsum/i, /goes here/i, /coming soon/i, /fill (this )?in\b/i,
  /note to self/i, /placeholder/i, /\bexample\.(com|org|net)\b/i, /\[[A-Z][A-Z _-]{2,}\]/, /\byour (logo|company|name) here\b/i,
  /\btestimonial/i, /\bquote from\b/i, /lipsum/i,
];
// 2. Things that don't exist yet.
const notTrue = [
  /\bour customers\b/i, /\bcustomers (use|love|trust)/i, /\btrusted by\b/i, /\bused by\b/i, /\bour users\b/i, /\bthousands of\b/i,
  /\bour team\b/i, /\bwe'?re hiring\b/i, /\bfunded\b/i, /\binvestors?\b/i, /\bbacked by\b/i, /\bour partners?\b/i,
  /\bevery major\b/i, /\bproven\b/i, /\bin production at\b/i,
];

const pages = new Map(); // path -> { title, description, canonical }
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  const page = rel(f) === '/404.html' ? '/404.html' : pageOf(f);
  const text = visible(src);

  for (const re of placeholders) {
    const m = text.match(re);
    if (m) fail(page, `reads like a note to ourselves: "${near(text, m.index)}"`);
  }
  for (const re of notTrue) {
    const m = text.match(re);
    if (m) fail(page, `suggests something that doesn't exist yet: "${near(text, m.index)}"`);
  }

  // 3. Links and addresses.
  for (const m of src.matchAll(/href="([^"]+)"/g)) {
    const href = decode(m[1]);
    if (!launched && /^https?:\/\/(www\.)?github\.com\/countermark-dev\b/i.test(href)) fail(page, `links to a private repository before launch: ${href}`);
    if (!launched && /^https?:\/\/ghcr\.io\/countermark-dev\b/i.test(href)) fail(page, `links to an image that isn't public yet: ${href}`);
    if (/^mailto:/i.test(href) && !mailboxes.has(href.slice(7).split('?')[0])) fail(page, `has an email link to an address that isn't ours: ${href}`);
  }
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g)) {
    const domain = m[0].split('@')[1].toLowerCase();
    // Microsoft's made-up company, used in examples.
    if (domain === 'contoso.com' || domain === 'contoso.onmicrosoft.com') continue;
    if (mailboxes.has(m[0].toLowerCase())) continue;
    fail(page, `shows an email address: ${m[0]}`);
  }

  // 5. Search and sharing tags.
  const get = (re) => decode(src.match(re)?.[1] ?? '');
  const title = get(/<title>([^<]*)<\/title>/);
  const description = get(/<meta name="description" content="([^"]*)"/);
  const canonical = get(/<link rel="canonical" href="([^"]*)"/);
  pages.set(page, { title, description, canonical });
  if (!title) fail(page, 'no title');
  if (description.length < 30) fail(page, `description missing or too short: "${description}"`);
  if (description.length > 200) fail(page, `description longer than 200 characters (${description.length})`);
  if (page !== '/404.html') {
    if (!canonical.startsWith(SITE + '/')) fail(page, `canonical URL isn't on countermark.sh: "${canonical}"`);
    else if (new URL(canonical).pathname.replace(/\/$/, '') !== page.replace(/\/$/, '')) fail(page, `canonical URL ${canonical} isn't this page`);
  }
  for (const prop of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height']) {
    if (!new RegExp(`<meta property="${prop}" content="[^"]+"`).test(src)) fail(page, `no ${prop}`);
  }
  if (!/<meta name="twitter:card" content="summary_large_image"/.test(src)) fail(page, 'no twitter:card');
  const image = get(/<meta property="og:image" content="([^"]*)"/);
  if (image) {
    if (!image.startsWith(SITE + '/')) fail(page, `share image isn't on countermark.sh: ${image}`);
    else if (!existsSync(join(DIST, new URL(image).pathname))) fail(page, `share image ${image} isn't in the build`);
  }
  for (const icon of [...src.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => m[1])) {
    if (!existsSync(join(DIST, icon))) fail(page, `${icon} isn't in the build`);
  }
  if (!/<link rel="manifest"/.test(src)) fail(page, 'no web manifest link');

  // 6. The blog is off.
  if (/\bblog\b/i.test(text) || /href="\/blog/.test(src)) fail(page, 'mentions a blog, but the blog is off (decision 0057)');
}

// Unique titles and descriptions.
for (const key of ['title', 'description']) {
  const seen = new Map();
  for (const [page, p] of pages) {
    if (page === '/404.html') continue;
    if (seen.has(p[key])) fail(page, `same ${key} as ${seen.get(p[key])}: "${p[key]}"`);
    else seen.set(p[key], page);
  }
}

// 2. Platform status, from src/data/platforms.ts.
const platformsSrc = readFileSync('src/data/platforms.ts', 'utf8');
const preview = [...platformsSrc.matchAll(/href: '([^']+)', status: 'preview'/g)].map((m) => m[1]);
if (preview.length < 4) fail('src/data/platforms.ts', `found only ${preview.length} preview platforms; the check can't read the list`);
for (const href of preview) {
  const f = join(DIST, href, 'index.html');
  if (!existsSync(f)) { fail(href, 'no page for this preview platform'); continue; }
  const text = visible(readFileSync(f, 'utf8'));
  if (!/Public preview\s+(Built from|Tested end to end)/.test(text) || !text.includes("There's no recorded run against")) fail(href, "doesn't start with a public preview note saying there's no recorded run yet");
}
const platformsPage = visible(readFileSync(join(DIST, 'platforms/index.html'), 'utf8'));
if (!platformsPage.includes('No recorded run against a real workspace yet.')) fail('/platforms/', "doesn't explain what public preview means");

// 4. Private things, in every file a visitor can fetch.
const allowedIds = new Set([
  // Fixed IDs in the Excel library's workbook templates, in the browser demo.
  '78c0d931-6437-407d-a8ee-f0aad7539e65',
  '00000000-0001-0000-0000-000000000000',
  '04b07795-8ddb-461a-bbee-02f9e1bf7b46', // the Azure CLI's public client ID, in the Fabric docs
]);
const secrets = [
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, 'an ID that could be a tenant or subscription'],
  [/[a-z0-9-]+\.azurestaticapps\.net/gi, 'the Static Web App host name'],
  [/\b(rg-countermark|countermark-site|countermark-foundry|countermark-test|countermark-monthly)\b/gi, 'an Azure resource name'],
  [/[a-z0-9-]+(\.[0-9]+)?\.(services\.ai\.azure\.com|openai\.azure\.com|cognitiveservices\.azure\.com|azuredatabricks\.net|snowflakecomputing\.com)/gi, 'a real-looking service host'],
  [/[A-Za-z]:\\(Users|home)\\[^\s"'<]+/g, 'a local Windows path'],
  [/\/(Users|home)\/(?!you\b|runner\b)[a-z][a-z0-9_-]+\//g, 'a local home folder'],
  [/OneDrive|ramse\b|Ramsey/g, 'a local name'],
  [/countermark-dev\/internal\b/g, 'the internal repository'],
  [/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/g, 'a GitHub token'],
  [/\bsk-[A-Za-z0-9_-]{20,}/g, 'an API key'],
  [/\bAKIA[0-9A-Z]{16}\b/g, 'an AWS key'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}/g, 'a JWT'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/g, 'a private key'],
  [/AccountKey=|SharedAccessSignature=|[?&]sig=[A-Za-z0-9%]{20,}/g, 'an Azure storage key or SAS'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, 'a Slack token'],
  [/\bphc_[A-Za-z0-9]{20,}/g, 'a PostHog project key'],
];
for (const f of files) {
  const ext = extname(f);
  if (ext === '.map') { fail(rel(f), 'source map in the build'); continue; }
  if (!['.html', '.js', '.css', '.json', '.xml', '.txt', '.sh', '.ps1', '.svg', '.webmanifest', '.wasm', '.gz'].includes(ext)) continue;
  // Databricks' own documented example workspace, used in the docs. The
  // browser demo is binary, so it's read byte for byte for the same strings.
  const src = (ext === '.gz' ? gunzipSync(readFileSync(f)).toString('latin1') : readFileSync(f, ext === '.wasm' ? 'latin1' : 'utf8')).replaceAll('adb-1234567890123456.7.azuredatabricks.net', '');
  if (/sourceMappingURL=/.test(src)) fail(rel(f), 'points to a source map');
  for (const [re, what] of secrets) {
    for (const m of src.matchAll(re)) {
      if (allowedIds.has(m[0].toLowerCase())) continue;
      fail(rel(f), `${what}: "${m[0].slice(0, 60)}"`);
    }
  }
}

// Icons, manifest and sitemap.
for (const need of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'social-card.png', 'site.webmanifest', 'sitemap-index.xml', 'robots.txt']) {
  if (!existsSync(join(DIST, need))) fail('/' + need, 'missing');
}
const pngSize = (f) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const [w, h] = pngSize(join(DIST, 'social-card.png'));
if (w !== 1200 || h !== 630) fail('/social-card.png', `is ${w}x${h}; share cards are 1200x630`);
try {
  const man = JSON.parse(readFileSync(join(DIST, 'site.webmanifest'), 'utf8'));
  if (!man.name || !man.start_url) fail('/site.webmanifest', 'needs name and start_url');
  for (const icon of man.icons ?? []) {
    if (!existsSync(join(DIST, icon.src))) fail('/site.webmanifest', `icon ${icon.src} isn't in the build`);
    else if (icon.type === 'image/png') {
      const [iw] = pngSize(join(DIST, icon.src));
      if (`${iw}x${iw}` !== icon.sizes) fail('/site.webmanifest', `${icon.src} is ${iw} wide, not ${icon.sizes}`);
    }
  }
  if (!(man.icons ?? []).some((i) => i.sizes === '512x512')) fail('/site.webmanifest', 'needs a 512x512 icon');
} catch (e) { fail('/site.webmanifest', `not valid JSON: ${e.message}`); }
const sitemaps = files.filter((f) => /sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('');
const listed = new Set([...sitemaps.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
for (const page of pages.keys()) if (page !== '/404.html' && !listed.has(page)) fail(page, 'not in the sitemap');
for (const loc of listed) if (!pages.has(loc)) fail('/sitemap-0.xml', `lists ${loc}, which isn't a page`);

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems.`);
  process.exit(1);
}
console.log(`Checked ${html.length} pages and ${files.length} files: no notes to ourselves, no claims the site can't back, no dead links or addresses, nothing private, and every page ready to share.`);
