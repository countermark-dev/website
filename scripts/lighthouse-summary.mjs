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

// Then every audit that cost an accessibility, best practices or SEO point,
// with the elements it named, so a failure on CI can be fixed from the log.
const lost = [];
for (const r of runs.filter((r) => r.isRepresentativeRun)) {
  const lhr = JSON.parse(readFileSync(r.jsonPath, 'utf8'));
  for (const c of cats.slice(1)) {
    for (const ref of lhr.categories[c].auditRefs) {
      const a = lhr.audits[ref.id];
      if (ref.weight > 0 && a.score !== null && a.score < 1) {
        const items = (a.details?.items ?? []).map((i) => i.node?.snippet ?? i.url ?? '').filter(Boolean).slice(0, 5);
        lost.push(`- ${new URL(r.url).pathname} ${c}: ${a.id}, ${a.title}${items.length ? '\n  ' + items.join('\n  ') : ''}`);
      }
    }
  }
}
if (lost.length) console.log(['', 'Audits that lost points:', ...lost].join('\n'));
