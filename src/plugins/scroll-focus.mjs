// Code blocks and tables can scroll sideways on a phone. Keyboard users need
// to reach them to scroll, so after the build every <pre> and <table> gets
// tabindex="0" (axe rule scrollable-region-focusable). Done on the built HTML
// so it covers Markdown pages and components alike.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function addTabindex(html) {
  return html.replace(/<(pre|table)(?![^>]*\btabindex=)(?=[\s>])/g, '<$1 tabindex="0"');
}

function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    // The full example report is the CLI's own HTML: leave it as the CLI wrote it.
    if (statSync(p).isDirectory()) { if (!p.endsWith(join('example-report', 'full'))) htmlFiles(p, out); }
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

export default function scrollFocus() {
  return {
    name: 'scroll-focus',
    hooks: {
      'astro:build:done': ({ dir }) => {
        for (const f of htmlFiles(fileURLToPath(dir))) {
          const before = readFileSync(f, 'utf8');
          const after = addTabindex(before);
          if (after !== before) writeFileSync(f, after);
        }
      },
    },
  };
}
