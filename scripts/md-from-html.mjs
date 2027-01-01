// After the build: rewrites the Markdown twin (/docs/<page>.md) of every docs
// page that uses components, from the page's rendered HTML. The twin made by
// src/pages/[...slug].md.ts only has the page's source, and a component tag
// like <CommandFlags name="run" /> means nothing to a reader or a coding
// agent: the rendered tables do.
//   node scripts/md-from-html.mjs        (run by npm run build)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SRC = 'src/content/docs';
const DIST = 'dist';
const SITE = 'https://countermark.sh';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

// A page needs this when its body, outside code, has a component tag.
function usesComponents(src) {
  const body = src.replace(/^---[\s\S]*?\n---/, '').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  return /<[A-Z][A-Za-z]*[\s/>]/.test(body);
}

// A small HTML parser: enough for the HTML Astro and Starlight write.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith('<!--')) continue;
    if (m[5] !== undefined) { top.children.push({ text: m[5] }); continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const i = stack.map((n) => n.tag).lastIndexOf(tag);
      if (i > 0) stack.length = i;
      continue;
    }
    const attrs = {};
    for (const a of m[3].matchAll(/([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    const node = { tag, attrs, children: [] };
    top.children.push(node);
    if (tag === 'script' || tag === 'style') {
      const end = html.indexOf(`</${tag}>`, re.lastIndex);
      re.lastIndex = end < 0 ? html.length : end + tag.length + 3;
      continue;
    }
    if (!VOID.has(tag) && !m[4]) stack.push(node);
  }
  return root;
}

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const cls = (n) => ` ${n.attrs?.class ?? ''} `;
const has = (n, c) => cls(n).includes(` ${c} `);
const text = (n) => (n.text !== undefined ? decode(n.text) : skip(n) ? '' : n.children.map(text).join(''));
const url = (h) => (h.startsWith('/') ? SITE + h : h);

// What a reader never sees, or only works in a browser.
function skip(n) {
  if (n.text !== undefined) return false;
  if (['script', 'style', 'svg', 'button', 'template', 'noscript', 'input', 'select', 'textarea', 'form'].includes(n.tag)) return true;
  if (n.attrs['aria-hidden'] === 'true' || 'data-pagefind-ignore' in n.attrs || 'hidden' in n.attrs && n.attrs.role !== 'tabpanel') return true;
  // A product screen's dark copy: the light one already carries the alt text.
  if (has(n, 'screen-d')) return true;
  if (has(n, 'sl-anchor-link') || has(n, 'sr-only') || has(n, 'js-only') || n.attrs.role === 'tablist' || has(n, 'tablist-wrapper')) return true;
  return false;
}

function inline(nodes) {
  let out = '';
  for (const n of nodes) {
    if (n.text !== undefined) { out += decode(n.text).replace(/\s+/g, ' '); continue; }
    if (skip(n)) continue;
    const inner = () => inline(n.children);
    switch (n.tag) {
      case 'code': { const t = text(n); const f = t.includes('`') ? '``' : '`'; out += `${f}${t}${f}`; break; }
      case 'strong': case 'b': { const t = inner().trim(); out += t ? `**${t}**` : ''; break; }
      case 'em': case 'i': { const t = inner().trim(); out += t ? `_${t}_` : ''; break; }
      case 'a': { const t = inner().trim(); const h = n.attrs.href; out += h && t ? `[${t}](${url(h)})` : t; break; }
      case 'br': out += '  \n'; break;
      case 'img': out += n.attrs.alt ? `![${n.attrs.alt}](${url(n.attrs.src ?? '')})` : ''; break;
      default: out += BLOCK.has(n.tag) ? ' ' + block([n]).trim() + ' ' : inner();
    }
  }
  return out;
}

const BLOCK = new Set(['p', 'div', 'section', 'article', 'aside', 'figure', 'figcaption', 'ul', 'ol', 'li', 'table', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'details', 'summary', 'hr', 'dl', 'dt', 'dd', 'video', 'starlight-tabs', 'nav']);
const indent = (s, p) => s.split('\n').map((l, i) => (l && i ? p + l : l)).join('\n');

function list(n, depth) {
  let i = 0;
  return n.children.filter((c) => c.tag === 'li').map((li) => {
    const mark = n.tag === 'ol' ? `${++i}. ` : '- ';
    return mark + indent(block(li.children).trim(), ' '.repeat(mark.length));
  }).join('\n') + '\n\n';
}

// A reference table the docs show in two columns (src/components/docs/tables.ts)
// keeps its original headings in data-cols and each original cell in an
// element with data-col: the Markdown gets the original table back.
function refTable(n) {
  const head = n.attrs['data-cols'].split('|');
  const rows = [];
  const visit = (x) => { for (const c of x.children ?? []) { if (c.tag === 'tr') rows.push(c); else visit(c); } };
  visit(n);
  const cell = (d) => (d ? inline(d.children).replace(/\s+/g, ' ').trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|') : '');
  const body = rows.slice(1).map((r) => {
    const by = {};
    const find = (x) => { for (const c of x.children ?? []) { if (c.attrs?.['data-col'] !== undefined) by[c.attrs['data-col']] = c; else find(c); } };
    find(r);
    return '| ' + head.map((_, i) => cell(by[i])).join(' | ') + ' |';
  });
  return ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...body].join('\n') + '\n\n';
}

function table(n) {
  if (n.attrs['data-cols']) return refTable(n);
  const rows = [];
  const visit = (x) => { for (const c of x.children ?? []) { if (c.tag === 'tr') rows.push(c.children.filter((d) => d.tag === 'th' || d.tag === 'td')); else visit(c); } };
  visit(n);
  if (!rows.length) return '';
  const cell = (d) => inline(d.children).replace(/\s+/g, ' ').trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
  const head = rows[0].map(cell);
  const body = rows.slice(1).map((r) => '| ' + r.map(cell).join(' | ') + ' |');
  return ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...body].join('\n') + '\n\n';
}

let tabLabels = {};
function block(nodes) {
  let out = '';
  let para = '';
  const flush = () => { const t = para.replace(/[ \t]+/g, ' ').trim(); if (t) out += t + '\n\n'; para = ''; };
  for (const n of nodes) {
    if (n.text !== undefined || !BLOCK.has(n.tag)) { para += inline([n]); continue; }
    if (skip(n)) continue;
    flush();
    const t = n.tag;
    if (/^h[1-6]$/.test(t)) out += '#'.repeat(+t[1]) + ' ' + inline(n.children).trim() + '\n\n';
    else if (t === 'p') { const s = inline(n.children).replace(/[ \t]+/g, ' ').trim(); if (s) out += s + '\n\n'; }
    else if (t === 'pre') {
      const code = text(n).replace(/\n$/, '');
      const lang = n.attrs['data-language'] ?? (/language-(\w+)/.exec(cls(n.children.find((c) => c.tag === 'code') ?? n)) ?? [])[1] ?? '';
      const fence = code.includes('```') ? '````' : '```';
      out += `${fence}${lang}\n${code}\n${fence}\n\n`;
    }
    else if (t === 'ul' || t === 'ol') out += list(n);
    else if (t === 'table') out += table(n);
    else if (t === 'hr') out += '---\n\n';
    else if (t === 'blockquote') out += block(n.children).trim().split('\n').map((l) => '> ' + l).join('\n') + '\n\n';
    else if (t === 'aside' || n.attrs.role === 'note') {
      const label = n.attrs['aria-label'] || 'Note';
      const content = block(n.children.filter((c) => !has(c, 'starlight-aside__title'))).trim();
      out += `> **${label}:** ` + content.split('\n').join('\n> ') + '\n\n';
    }
    else if (t === 'details') {
      const sum = n.children.find((c) => c.tag === 'summary');
      out += (sum ? `**${inline(sum.children).trim()}**\n\n` : '') + block(n.children.filter((c) => c !== sum));
    }
    else if (t === 'video') {
      const title = n.attrs['aria-label'] || n.attrs.title || 'Video';
      const src = n.attrs.src || (n.children.find((c) => c.tag === 'source')?.attrs.src ?? '');
      out += src ? `[${title}](${url(src)})\n\n` : '';
    }
    else if (t === 'starlight-tabs') {
      const visit = (x) => { for (const c of x.children ?? []) { if (c.attrs?.role === 'tab') tabLabels[c.attrs.id] = text(c).trim(); visit(c); } };
      visit(n);
      out += block(n.children);
    }
    else if (n.attrs.role === 'tabpanel') {
      const label = tabLabels[n.attrs['aria-labelledby']];
      out += (label ? `**${label}**\n\n` : '') + block(n.children);
    }
    else out += block(n.children);
  }
  flush();
  return out;
}

// The content of a built docs page: from .dbody to the previous/next links.
function content(html) {
  const a = html.indexOf('<div class="dbody">');
  if (a < 0) return null;
  let b = html.indexOf('<nav class="pn"', a);
  if (b < 0) b = html.indexOf('</main>', a);
  return html.slice(a, b);
}

let done = 0;
const problems = [];
for (const f of walk(SRC).filter((f) => /\.mdx?$/.test(f))) {
  if (!usesComponents(readFileSync(f, 'utf8'))) continue;
  const id = relative(SRC, f).split(sep).join('/').replace(/\.mdx?$/, '').replace(/\/index$/, '');
  const htmlFile = join(DIST, id, 'index.html');
  const mdFile = join(DIST, id + '.md');
  if (!existsSync(htmlFile) || !existsSync(mdFile)) { problems.push(`${id}: no built page or Markdown twin`); continue; }
  const body = content(readFileSync(htmlFile, 'utf8'));
  if (body === null) { problems.push(`${id}: no .dbody in the built page`); continue; }
  tabLabels = {};
  const md = block(parse(body).children).replace(/\n{3,}/g, '\n\n').trim();
  // Keep the twin's head: title, description, stage and "Written for" line.
  const old = readFileSync(mdFile, 'utf8');
  const cut = old.indexOf('\n\n', old.indexOf('Written for Countermark'));
  writeFileSync(mdFile, old.slice(0, cut) + '\n\n' + md + '\n');
  done++;
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`md-from-html: rewrote ${done} Markdown pages from their HTML.`);
