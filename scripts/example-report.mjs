// Copies a report from a live `countermark run` into the site, with the
// tenant's identifiers taken out.
//
//   node scripts/example-report.mjs path/to/countermark-report.html
//
// It replaces the Foundry project endpoint (which names the Azure resource and
// project) and fails if anything that looks like an Azure host, a GUID or an
// email address is left.
import { readFileSync, writeFileSync } from 'node:fs';

const [, , src] = process.argv;
if (!src) {
  console.error('Usage: node scripts/example-report.mjs path/to/countermark-report.html');
  process.exit(2);
}
let html = readFileSync(src, 'utf8');
html = html.replace(/https:\/\/[a-z0-9-]+\.services\.ai\.azure\.com\/api\/projects\/[A-Za-z0-9._-]+/g, 'test project (endpoint removed)');

const left = [
  [/[a-z0-9-]+\.(services\.ai|openai|cognitiveservices)\.azure\.com/i, 'an Azure host'],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'a GUID'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'an email address'],
  [/\/subscriptions\//i, 'a subscription path'],
].filter(([re]) => re.test(html));
if (left.length) {
  console.error(`The report still has ${left.map(([, what]) => what).join(', ')}. Not written.`);
  process.exit(1);
}
writeFileSync('src/data/example-report.html', html);
console.log('wrote src/data/example-report.html');
