// What every page promises to keep: its address, title, description,
// canonical link, structured data, anchor ids and, on pages whose wording is
// frozen, its headings (inside <main>). Docs pages also keep their Markdown version.
//
//   node scripts/page-baseline.mjs capture https://countermark.sh scripts/page-baseline.json
//   node scripts/page-baseline.mjs check dist scripts/page-baseline.json
//
// capture reads the live sitemap. check reads the built site and fails if a
// page is gone or anything above changed. New anchor ids are fine; a lost one
// isn't. The only change allowed in the Markdown is the install lines gaining
// https:// (countermark.sh/install becomes https://countermark.sh/install).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const [mode, src, file] = process.argv.slice(2);
if (!['capture', 'check'].includes(mode) || !src || !file) {
  console.error('usage: page-baseline.mjs capture <site url> <out.json> | check <dist dir> <baseline.json>');
  process.exit(2);
}

// Pages whose words don't change in a redesign: the docs, the legal and
// trust pages, and the Fabric pages.
const FROZEN = [/^\/docs(\/|$)/, /^\/(security|privacy|terms|dpa|subprocessors|accessibility|support|sla|license|fabric)(\/|$)/];
const frozen = (p) => FROZEN.some((r) => r.test(p));

// Ids that may go, each with its reason. Only ids nothing links to: the
// labels and panels of parts the approved design removed. Every section
// anchor (#how, #report, #try, #install and the rest) stays.
const MAY_GO = {
  '/': {
    ids: ['h-bento', 'h-report', 'tab-0', 'tab-1', 'tab-2', 'step-0', 'step-1', 'step-2', 'step-0-h', 'step-1-h', 'step-2-h'],
    why: 'the old three-step tabs and the bento grid are gone from the home page; these were their ARIA labels, not link targets',
  },
};

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// Tags out, again until none are left (a tag can hide inside another).
const strip = (h) => { let s = h, was; do { was = s; s = s.replace(/<[^>]*>/g, ''); } while (s !== was); return s; };
const text = (h) => decode(strip(h)).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? decode(m[2] ?? m[3] ?? m[4] ?? '') : null; };
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
// The one allowed Markdown change: install lines with https://.
const normMd = (s) => s.replace(/https:\/\/countermark\.sh\/install/g, 'countermark.sh/install');

function facts(html, path) {
  const head = html.split(/<\/head>/i)[0];
  const title = text((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const metas = head.match(/<meta\b[^>]*>/gi) || [];
  const desc = metas.map((m) => (attr(m, 'name') || '').toLowerCase() === 'description' ? attr(m, 'content') : null).find((x) => x != null) ?? null;
  const canon = (head.match(/<link\b[^>]*rel=["']?canonical[^>]*>/i) || [])[0];
  const ld = (html.match(/<script[^>]*type=["']?application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || []).map((s) => sha(strip(s).replace(/\s+/g, '')));
  // Ids outside the docs search dialog and other scripted bits still count:
  // anything someone could link to with #id.
  const ids = [...new Set((html.match(/\sid\s*=\s*("[^"]*"|'[^']*')/gi) || []).map((m) => decode(m.replace(/^\s*id\s*=\s*/i, '').slice(1, -1))))].sort();
  const out = { title, description: desc, canonical: canon ? attr(canon, 'href') : null, ld, ids };
  if (frozen(path)) {
    // The page's own headings: inside <main>, not the footer or the panel.
    const body = (html.match(/<main\b[\s\S]*<\/main>/i) || [''])[0];
    out.headings = (body.match(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/gi) || []).map((h) => `${h[2]} ${text(h)}`).filter((h) => h.length > 2);
  }
  return out;
}

if (mode === 'capture') {
  const base = src.replace(/\/$/, '');
  const get = async (u) => { const r = await fetch(u, { redirect: 'manual' }); return { status: r.status, body: await r.text() }; };
  const index = (await get(`${base}/sitemap-index.xml`)).body;
  const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const urls = [];
  for (const m of maps) urls.push(...[...(await get(m)).body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]));
  const pages = {};
  for (const u of urls) {
    const path = new URL(u).pathname;
    const r = await get(`${base}${path}`);
    if (r.status !== 200) throw new Error(`${path} answered ${r.status}`);
    pages[path] = facts(r.body, path.replace(/\/$/, '') || '/');
    if (path.startsWith('/docs')) {
      const md = await get(`${base}${path.replace(/\/$/, '')}.md`);
      if (md.status === 200) pages[path].md = sha(normMd(md.body));
    }
  }
  writeFileSync(file, JSON.stringify({ captured: new Date().toISOString(), from: base, count: urls.length, pages }, null, 1) + '\n');
  console.log(`${urls.length} pages saved to ${file}`);
} else {
  const base = JSON.parse(readFileSync(file, 'utf8'));
  const problems = [];
  const html = (path) => {
    const f = path.endsWith('/') ? join(src, path, 'index.html') : join(src, path);
    const g = existsSync(f) ? f : join(src, path, 'index.html');
    return existsSync(g) ? readFileSync(g, 'utf8') : null;
  };
  for (const [path, was] of Object.entries(base.pages)) {
    const h = html(path);
    if (h == null) { problems.push(`${path}: page is gone`); continue; }
    const now = facts(h, path.replace(/\/$/, '') || '/');
    for (const k of ['title', 'description', 'canonical']) if (now[k] !== was[k]) problems.push(`${path}: ${k} was "${was[k]}", now "${now[k]}"`);
    if (JSON.stringify(now.ld) !== JSON.stringify(was.ld)) problems.push(`${path}: structured data changed`);
    const may = MAY_GO[path.replace(/\/$/, '') || '/']?.ids ?? [];
    const lost = was.ids.filter((id) => !now.ids.includes(id) && !may.includes(id));
    if (lost.length) problems.push(`${path}: anchor ids lost: ${lost.join(', ')}`);
    if (was.headings) {
      const a = was.headings.join('\n'), b = (now.headings || []).join('\n');
      if (a !== b) {
        const gone = was.headings.filter((x) => !(now.headings || []).includes(x));
        const added = (now.headings || []).filter((x) => !was.headings.includes(x));
        problems.push(`${path}: headings changed${gone.length ? `; gone: ${gone.join(' | ')}` : ''}${added.length ? `; new: ${added.join(' | ')}` : ''}${!gone.length && !added.length ? '; order changed' : ''}`);
      }
    }
    if (was.md) {
      const f = join(src, `${path.replace(/\/$/, '')}.md`);
      if (!existsSync(f)) problems.push(`${path}: Markdown version is gone`);
      else if (sha(normMd(readFileSync(f, 'utf8'))) !== was.md) problems.push(`${path}: Markdown version changed`);
    }
  }
  const n = Object.keys(base.pages).length;
  if (problems.length) {
    console.error(`${problems.length} problems in ${n} pages:\n` + problems.map((p) => `  ${p}`).join('\n'));
    process.exit(1);
  }
  console.log(`All ${n} pages kept their address, title, description, canonical link, structured data, anchor ids, frozen headings and Markdown.`);
}
