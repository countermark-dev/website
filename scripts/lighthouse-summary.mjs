// Prints the Lighthouse scores CI got, one row per page (the median run),
// for the job summary. Run after `npx lhci autorun`.
import { readFileSync } from 'node:fs';

const runs = JSON.parse(readFileSync('.lighthouseci/reports/manifest.json', 'utf8'));
const cats = ['performance', 'accessibility', 'best-practices', 'seo'];
const rows = runs
  .filter((r) => r.isRepresentativeRun)
  .map((r) => `| ${new URL(r.url).pathname} | ${cats.map((c) => Math.round(r.summary[c] * 100)).join(' | ')} |`)
  .sort();
console.log(['| Page | Performance | Accessibility | Best practices | SEO |', '|---|---|---|---|---|', ...rows].join('\n'));
