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
//    the target and the credits; /support shows each reply time;
//    /facts.json matches facts.ts; and the legal pages (facts.legal): /terms,
//    /dpa and /subprocessors show the version date, /terms has the Fabric
//    anchors and the universal amendment word for word, /subprocessors names
//    every Azure region in facts.regions, and the footer and /privacy link
//    to them.
// 3. The universal amendment (src/data/legal.ts) stays under Partner
//    Center's limit, facts.legal.amendmentMaxChars characters with spaces.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { textOf } from './lib/html-text.mjs';
import { facts } from '../src/data/facts.ts';
import { amendmentText } from '../src/data/legal.ts';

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
const skip = new Set(['src/data/facts.ts', 'src/data/facts.json', 'src/data/example-report.html', 'src/pages/changelog.astro']);
const handWritten = [
  { what: 'a plan or extra-check price', re: /\$(?:299|2,990|1,490|14,900|99|49|25,000)\b/ },
  { what: 'a reply time in business days', re: /\b\d+ business days?\b/i },
  { what: 'an Azure region', re: /\b(?:West Europe|Sweden Central|Sweden South|UK South)\b/ },
  { what: 'the 7-day wording', re: /signed copy of (?:your|the) plan|without reaching|cached plan|hand runs|started by hand|paid features (?:are )?paused?/i },
  { what: 'the fingerprint wording', re: /fingerprint[^.]{0,40}\((?:a salted hash|a hash|an? SHA-256)/i },
  { what: 'a previous score in an alert (alerts carry none)', re: /(?:alert|email|Teams card)[^.]{0,100}(?:score before|previous score)|\bBefore \(\d+\)/i },
  { what: 'the alert address cap', re: /up to \d+ (?:alert )?addresses/i },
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

// 1a. The database sentence names both regions, and the regions sentence
// carries it word for word.
{
  const R = facts.regions;
  if (!R.database?.includes(R.licenceDatabase) || !R.database?.includes(R.licenceDatabaseBackups)) fail('facts.json', 'regions.database must name regions.licenceDatabase and regions.licenceDatabaseBackups');
  if (!R.sentence?.includes(R.database)) fail('facts.json', 'regions.sentence must include regions.database word for word');
}

// 1b. facts.json agrees with itself, so both readers in the other repos
// (console web/scripts/facts-check.mjs, fabric-workload tools/check_facts.py)
// get one story.
const usd = (n) => '$' + n.toLocaleString('en-US');
for (const [id, p] of Object.entries(facts.plans)) {
  if (p.monthUsd != null && !p.price.includes(usd(p.monthUsd))) fail('facts.json', `plans.${id}: price "${p.price}" doesn't include monthUsd ${usd(p.monthUsd)}`);
  if (p.yearUsd != null && !p.price.includes(usd(p.yearUsd))) fail('facts.json', `plans.${id}: price "${p.price}" doesn't include yearUsd ${usd(p.yearUsd)}`);
  if (p.checks != null && !p.points.some((x) => x.startsWith(`${p.checks} checks`))) fail('facts.json', `plans.${id}: checks ${p.checks} isn't in its points`);
  const r = facts.support.replies.find((x) => x.plan === p.name);
  if (!r || r.reply !== p.supportReply) fail('facts.json', `plans.${id}: supportReply "${p.supportReply}" differs from support.replies`);
}
if (!facts.extraCheck.includes(usd(facts.extraCheckUsd))) fail('facts.json', 'extraCheck and extraCheckUsd differ');
if (!(facts.licenceDays === facts.offlineDays && facts.offlineDays === facts.offline.days)) fail('facts.json', 'licenceDays, offlineDays and offline.days differ');
if (!facts.offline.cache.includes(`${facts.offline.days} days`) || !facts.offline.after.includes(`${facts.offline.days} days`)) fail('facts.json', 'the offline wording names a different number of days');
if (facts.afterOfflineEveryRunStops !== true || !/every run stops/.test(facts.offline.after)) fail('facts.json', 'the offline wording must say every run stops');
if (facts.schedulesKeptWhenOffline !== true || !/paused, not deleted/.test(facts.offline.after)) fail('facts.json', 'the offline wording must say schedules are paused, not deleted');
if (facts.fabric?.alerts?.maxEmails !== facts.alerts.maxEmails) fail('facts.json', 'fabric.alerts.maxEmails and alerts.maxEmails differ');
if (facts.checkFingerprint.salted !== false || facts.checkFingerprint.text !== facts.fingerprint || /salted/.test(facts.fingerprint)) fail('facts.json', 'checkFingerprint and fingerprint differ (the check fingerprint is not salted)');
for (const k of ['email', 'teams']) {
  const fields = facts.fabric.alerts[k];
  if (fields.includes('previousScore') || /score before|previous/i.test(facts.alerts[k])) fail('facts.json', `alerts.${k}: alerts carry no previous score`);
  for (const [field, word] of [['checkName', "check's name"], ['score', 'score'], ['passMark', 'pass mark']]) if (fields.includes(field) !== facts.alerts[k].includes(word)) fail('facts.json', `alerts.${k} and fabric.alerts.${k} differ on ${field}`);
}

// 1c. The legal block: the pages are on countermark.sh, the Fabric terms are
// an anchor on /terms, and the amendment fits in Partner Center.
const L = facts.legal;
for (const k of ['terms', 'fabricTerms', 'dpa', 'subprocessors']) if (!String(L?.[k] ?? '').startsWith('https://countermark.sh/')) fail('facts.json', `legal.${k} isn't a countermark.sh address`);
if (L && L.fabricTerms !== `${L.terms}#fabric`) fail('facts.json', 'legal.fabricTerms must be legal.terms with #fabric');
if (L && !/^\d{4}-\d{2}-\d{2}$/.test(L.version)) fail('facts.json', 'legal.version must be a date, YYYY-MM-DD');
if (L) {
  const d = new Date(`${L.version}T00:00:00Z`);
  const text = `${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${d.getUTCFullYear()}`;
  if (text !== L.versionText) fail('facts.json', `legal.versionText "${L.versionText}" isn't legal.version (${text})`);
}
const amendment = amendmentText();
if (amendment.length >= L.amendmentMaxChars) fail('src/data/legal.ts', `the universal amendment is ${amendment.length} characters; Partner Center takes fewer than ${L.amendmentMaxChars}`);
if (/\[|\bdraft\b|not in force|legal review/i.test(amendment)) fail('src/data/legal.ts', 'the universal amendment still has a bracket or draft wording');

// 2. The built site.
if (!sourceOnly) {
  const DIST = 'dist';
  if (!existsSync(join(DIST, 'index.html'))) { console.error('No build in dist. Run npm run build first, or pass --source-only.'); process.exit(2); }
  const files = walk(DIST, (p) => p.endsWith('.html') || p.endsWith('.md'));
  const pageOf = (f) => '/' + slash(relative(DIST, f)).replace(/index\.html$/, '');
  const replies = new Set([...facts.support.replies.map((r) => r.reply), facts.support.partnerReview.replace(/^usually within /, '')].filter((r) => /business day/.test(r)));
  const old = /hand runs still work|runs started by hand still work|scheduled runs keep going|paid features (?:are )?paused? until|(?:alert|email|Teams card)[^.]{0,100}(?:score before|previous score)|fingerprint[^.]{0,40}\(a salted hash/i;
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
  // The legal pages.
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  for (const pg of ['/terms', '/dpa', '/subprocessors']) {
    const g = get(pg);
    need(pg, 'missing from the build', g.raw.length > 0);
    need(pg, `doesn't show the version date ${L.versionText}`, g.text.includes(`Version of ${L.versionText}`));
    need(pg, 'still reads like a draft', !/\bdraft\b|not in force|for legal review|do not publish|\[Lawyer|\(R\d\)|\[Standard Contract/i.test(g.text));
  }
  const terms = get('/terms');
  for (const id of ['cli', 'fabric', 'fabric-amendment', 'fabric-product-terms']) need('/terms', `has no id="${id}"`, terms.raw.includes(`id="${id}"`));
  for (const para of amendment.split('\n\n')) need('/terms', `doesn't show this part of the universal amendment word for word: "${para.slice(0, 60)}..."`, norm(terms.text).includes(norm(para.replace(/^\d+\. /, ''))));
  need('/terms', `doesn't link to the Standard Contract (${L.standardContract})`, terms.raw.includes(`href="${L.standardContract}"`));
  const subs = get('/subprocessors');
  for (const [k, v] of Object.entries(facts.regions)) if (k !== 'sentence' && k !== 'media') need('/subprocessors', `doesn't name ${v} (regions.${k})`, subs.text.includes(v));
  need('/dpa', 'has no id="transfers" (the universal amendment points to it)', get('/dpa').raw.includes('id="transfers"'));
  for (const href of ['/terms', '/dpa', '/subprocessors']) need('/ (footer)', `doesn't link to ${href}`, get('/').raw.includes(`href="${href}"`));
  for (const href of ['/dpa', '/subprocessors', '/terms#fabric']) need('/privacy', `doesn't link to ${href}`, get('/privacy').raw.includes(`href="${href}"`));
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
