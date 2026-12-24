// Fills {{facts.some.key}} in the built pages with the value from
// src/data/facts.ts, so the Markdown docs can use the shared facts. Runs on
// the built HTML (text and attributes alike), before scrollFocus and
// swaConfig, which hash the final HTML. A key that isn't there fails the
// build. The .md copies and the search index fill the same keys with
// fillFacts from the source.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fillFacts } from '../data/facts.ts';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) htmlFiles(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function fillHtml(html, where) {
  if (!html.includes('{{')) return html;
  return html.replace(/\{\{\s*facts\.[A-Za-z0-9.]+\s*\}\}/g, (token) => esc(fillFacts(token, where)));
}

export default function fillFactsIntegration() {
  return {
    name: 'fill-facts',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        for (const f of htmlFiles(root)) {
          const before = readFileSync(f, 'utf8');
          const after = fillHtml(before, relative(root, f));
          if (after !== before) writeFileSync(f, after);
        }
      },
    },
  };
}
