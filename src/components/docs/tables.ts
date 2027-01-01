// Docs tables, rewritten once at build time from the page's HTML.
//
// Reference tables (the first column is a Key, Variable, Flag, Input or
// Command, and the table has an Example, Type, Default or Required column)
// become two columns: the name, with Type, Default or Required under it in
// small text, and the description, with any other text column and the
// example under it, each with its label. It stays a real table, with
// explicit roles, so it still reads as one when phones stack it. Every
// original cell keeps its words inside an element marked data-col="<n>",
// and the table keeps its original headings in data-cols, so
// scripts/md-from-html.mjs writes the same Markdown table as before.
//
// In every docs table, code gets break points (<wbr>) after a dot, slash,
// underscore or comma, so a long value wraps there first instead of
// widening the table. Names, in the first column, don't.

const NAME = new Set(['Key', 'Variable', 'Flag', 'Input', 'Command']);
const DETAIL = new Set(['Type', 'Default', 'Required']);
const EXAMPLE = 'Example';

// Plain text, for comparing and counting only: it never goes back into the page.
const strip = (s: string) => {
  let text = '';
  let inTag = false;
  for (const ch of s) {
    if (ch === '<') inTag = true;
    else if (ch === '>') inTag = false;
    else if (!inTag) text += ch;
  }
  return text.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Break points inside code: after . / _ , in text, never inside a tag or an entity. */
export function breakCode(html: string): string {
  return html.replace(/(<code\b[^>]*>)([\s\S]*?)(<\/code>)/g, (_, open: string, body: string, close: string) => {
    const parts = body.split(/(<[^>]+>|&[#\w]+;)/);
    const out = parts.map((p) => (p.startsWith('<') || (p.startsWith('&') && p.endsWith(';')) ? p : p.replace(/([./_,])(?=[^\s./_,])/g, '$1<wbr>'))).join('');
    return open + out + close;
  });
}

interface Cell { tag: string; attrs: string; html: string }
const cellsOf = (row: string): Cell[] => [...row.matchAll(/<(t[dh])\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((m) => ({ tag: m[1], attrs: m[2], html: m[3].trim() }));

function reference(table: string): string | null {
  const head = /<thead\b[^>]*>([\s\S]*?)<\/thead>/.exec(table);
  const body = /<tbody\b[^>]*>([\s\S]*?)<\/tbody>/.exec(table);
  if (!head || !body) return null;
  const heads = cellsOf(head[1]).map((c) => c.html);
  const names = heads.map(strip);
  if (names.length < 2 || !NAME.has(names[0])) return null;
  if (!names.some((n) => n === EXAMPLE || DETAIL.has(n))) return null;
  const details = names.map((n, i) => (i > 0 && DETAIL.has(n) ? i : -1)).filter((i) => i > 0);
  const example = names.indexOf(EXAMPLE);
  const texts = names.map((n, i) => (i > 0 && !DETAIL.has(n) && n !== EXAMPLE ? i : -1)).filter((i) => i > 0);
  if (!texts.length) return null;
  const rows = [...body[1].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)];
  const tableAttrs = (/<table\b([^>]*)>/.exec(table)?.[1] ?? '').replace(/\s*role="[^"]*"/, '');
  const out: string[] = [];
  out.push(`<table${tableAttrs} class="reft" role="table" data-cols="${esc(names.join('|'))}">`);
  out.push(`<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">${heads[0]}</th><th scope="col" role="columnheader">${heads[texts[0]]}</th></tr></thead>`);
  out.push('<tbody role="rowgroup">');
  for (const [, attrs, inner] of rows) {
    const c = cellsOf(inner);
    if (c.length !== names.length) return null; // not a plain grid: leave it as it is
    const det = details.filter((i) => c[i].html).map((i) => `<span class="rdet"><span class="rl">${heads[i]}</span> <span data-col="${i}">${breakCode(c[i].html)}</span></span>`).join('');
    const more = texts.slice(1).filter((i) => c[i].html).map((i) => `<div class="rmore"><span class="rl">${heads[i]}</span> <div data-col="${i}">${breakCode(c[i].html)}</div></div>`).join('');
    const ex = example > 0 && c[example].html ? `<div class="rex"><span class="rl">Example</span> <div data-col="${example}">${breakCode(c[example].html)}</div></div>` : '';
    out.push(`<tr${attrs} role="row"><th scope="row" role="rowheader"><div class="rname" data-col="0">${breakCode(c[0].html)}</div>${det ? `<div class="rdets">${det}</div>` : ''}</th><td role="cell"><div data-col="${texts[0]}">${breakCode(c[texts[0]].html)}</div>${more}${ex}</td></tr>`);
  }
  out.push('</tbody></table>');
  return out.join('');
}

const CELL = /<(t[dh])\b([^>]*)>([\s\S]*?)<\/\1>/g;
const textLength = (html: string) => strip(html.replace(/&[#\w]+;/g, ' ')).length;

/** Break points in every cell but the first of each row: that one is a name.
 *  A column whose longest cell is short ("The same", "Fabric") is marked, so
 *  from 1024 pixels it keeps to one line and the long columns take the rest.
 *  A column of long text is marked too, so no engine squeezes it (site.css). */
const breakCells = (table: string) => {
  const rows = table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? [];
  const longest: number[] = [];
  for (const row of rows) [...row.matchAll(CELL)].forEach((c, i) => { longest[i] = Math.max(longest[i] ?? 0, textLength(c[3])); });
  return table.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/g, (row) => {
    let i = -1;
    return row.replace(CELL, (m, tag: string, attrs: string, inner: string) => {
      i++;
      const kind = /\bclass=/.test(attrs) ? '' : longest[i] <= 16 ? 'short' : longest[i] > 45 ? 'long' : i === 0 && longest[i] > 25 ? 'mid' : '';
      const short = kind ? ` class="${kind}"` : '';
      if (i === 0) return short ? `<${tag}${attrs}${short}>${inner}</${tag}>` : m;
      return `<${tag}${attrs}${short}>${breakCode(inner)}</${tag}>`;
    });
  });
};

/** Rewrites every table in a docs page body. */
export function docsTables(html: string): string {
  return html.replace(/<table\b[\s\S]*?<\/table>/g, (t) => reference(t) ?? breakCells(t));
}

/** Columns of the widest table as written: the page gives it the room of the "On this page" column when it has three or more. */
export function widestTable(html: string): number {
  let most = 0;
  for (const m of html.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/g)) {
    const cols = /data-cols="([^"]*)"/.exec(m[1]);
    const n = cols ? cols[1].split('|').length : cellsOf(/<tr\b[^>]*>([\s\S]*?)<\/tr>/.exec(m[2])?.[1] ?? '').length;
    most = Math.max(most, n);
  }
  return most;
}
