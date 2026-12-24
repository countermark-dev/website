// Fails when a page or doc writes one of the shared facts by hand instead of
// reading it from src/data/facts.ts, or when the built site states one of
// them differently.
//
//   node scripts/check-facts.mjs                 (after npm run build)
//   node scripts/check-facts.mjs --source-only   (no build needed)
//
// 1. The sources (src/, apart from facts.ts, the CLI's own copy in
//    src/data/cli, the example report and the changelog, which keeps the
//    words of its day) must not write out: a plan price, a reply time in
//    business days, an Azure region, the 7-day wording, the fingerprint
//    wording, what an alert email carries, an availability percentage or
//    the status page address. Pages import facts; Markdown docs write
//    {{facts.some.key}}.
// 2. The built pages: every "N business days" and every availability
//    percentage is one that facts.ts has; none of the old 7-day wording;
//    the status page is linked from /sla, /support, the attestation and the
//    continuity page exactly when facts.statusPageLive is true; /sla shows
//    the target and the credits; /support shows each reply time; and
//    /facts.json matches facts.ts.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { facts } from '../src/data/facts.ts';

const sourceOnly = process.argv.includes('--source-only');
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

function walk(dir, keep, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, keep, out);
    else if (keep(p)) out.push(p);
  }
  return out;
}
const slash = (p) => p.split(sep).join('/');

// 1. The sources.
const skip = new Set(['src/data/facts.ts', 'src/data/example-report.html', 'src/pages/changelog.astro']);
const handWritten = [
  { what: 'a plan or extra-check price', re: /\$(?:299|2,990|1,490|14,900|99|49|25,000)\b/ },
  { what: 'a reply time in business days', re: /\b\d+ business days?\b/i },
  { what: 'an Azure region', re: /\b(?:West Europe|Sweden Central|UK South)\b/ },
  { what: 'the 7-day wording', re: /signed copy of (?:your|the) plan|without reaching|cached plan|hand runs|started by hand|paid features (?:are )?paused?/i },
  { what: 'the fingerprint wording', re: /fingerprint[^.]{0,30}\(a salted hash/i },
  { what: 'what an alert email carries', re: /alert emails? carr(?:y|ies) (?!\{|\$\{)/i },
  { what: 'an availability percentage', re: /\b\d{2}(?:\.\d+)? ?%(?= (?:a|per|each) month| monthly| availability| uptime)/i },
  { what: 'the status page address', re: /status\.countermark\.sh/i },
];
const sources = walk('src', (p) => /\.(astro|ts|mjs|md|mdx|json|html)$/.test(p)).map(slash).filter((p) => !skip.has(p) && !p.startsWith('src/data/cli/'));
for (const f of sources) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\/\*|\*)/.test(line)) return; // comments say where facts come from
    for (const h of handWritten) {
      const m = line.match(h.re);
      if (m) fail(`${f}:${i + 1}`, `writes ${h.what} by hand ("${m[0]}"). Use src/data/facts.ts (in Markdown: {{facts.key}})`);
    }
  });
}

// 2. The built site.
if (!sourceOnly) {
  const DIST = 'dist';
  if (!existsSync(join(DIST, 'index.html'))) { console.error('No build in dist. Run npm run build first, or pass --source-only.'); process.exit(2); }
  const files = walk(DIST, (p) => p.endsWith('.html') || p.endsWith('.md'));
  const pageOf = (f) => '/' + slash(relative(DIST, f)).replace(/index\.html$/, '');
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const textOf = (s) => decode(s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
  const replies = new Set([...facts.support.replies.map((r) => r.reply), facts.support.partnerReview.replace(/^usually within /, '')].filter((r) => /business day/.test(r)));
  const old = /hand runs still work|runs started by hand still work|scheduled runs keep going|paid features (?:are )?paused? until/i;
  const byPage = new Map();
  for (const f of files) {
    const page = pageOf(f);
    const raw = readFileSync(f, 'utf8');
    const text = f.endsWith('.md') ? raw.replace(/\s+/g, ' ') : textOf(raw);
    byPage.set(page, { raw, text });
    if (page.startsWith('/changelog')) continue;
    for (const m of text.matchAll(/\b\d+ business days?\b/gi)) if (!replies.has(m[0])) fail(page, `"${m[0]}" isn't a reply time in src/data/facts.ts`);
    for (const m of text.matchAll(/\b\d{2}(?:\.\d+)? ?%(?= (?:a|per|each) month| monthly)/gi)) if (m[0].replace(' ', '') !== facts.sla.target) fail(page, `availability "${m[0]}", facts.ts says ${facts.sla.target}`);
    const o = text.match(old);
    if (o) fail(page, `old 7-day wording: "${o[0]}"`);
    if (!facts.statusPageLive && /status\.countermark\.sh/i.test(raw)) fail(page, 'mentions the status page while facts.statusPageLive is false');
  }
  const need = (page, what, ok) => { if (!ok) fail(page, what); };
  const get = (p) => byPage.get(p) ?? byPage.get(p + '/') ?? { raw: '', text: '' };
  const sla = get('/sla');
  need('/sla', `doesn't show the availability target ${facts.sla.target}`, sla.text.includes(facts.sla.target));
  need('/sla', "doesn't show the service credits line from facts.ts", sla.text.includes(facts.sla.credits));
  need('/sla', "doesn't show the 7-day wording from facts.ts", sla.text.includes(facts.offline.after));
  const support = get('/support');
  for (const r of facts.support.replies) need('/support', `doesn't show ${r.plan}: ${r.reply}`, support.text.includes(r.plan) && support.text.includes(r.reply));
  for (const p of ['/sla', '/support', '/fabric/attestation', '/fabric/continuity']) {
    const linked = get(p).raw.includes(`href="${facts.statusUrl}`);
    if (facts.statusPageLive && !linked) fail(p, `facts.statusPageLive is true but the page doesn't link to ${facts.statusUrl}`);
  }
  const fj = join(DIST, 'facts.json');
  if (!existsSync(fj)) fail('/facts.json', 'missing');
  else if (JSON.stringify(JSON.parse(readFileSync(fj, 'utf8'))) !== JSON.stringify(facts)) fail('/facts.json', "doesn't match src/data/facts.ts");
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems. Each of these facts is written once, in src/data/facts.ts.`);
  process.exit(1);
}
console.log(`Checked ${sources.length} source files${sourceOnly ? '' : ' and the built site'}: every shared fact comes from src/data/facts.ts.`);
