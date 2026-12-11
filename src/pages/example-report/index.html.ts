// countermark.sh/example-report: a real report from `countermark run`, copied
// in by scripts/example-report.mjs with the tenant's identifiers removed.
// Only a notice bar is added on top. The report itself is what the CLI wrote
// (rebuilt from the saved run with `countermark report` after the report's
// accessibility fixes; the answers and scores are the live run's).
import report from '../../data/example-report.html?raw';
import { indexing } from '../../site.config';

const bar = `<aside aria-label="About this example" style="background:#16181D;color:#C9CED6;font:14px/1.5 system-ui,sans-serif;padding:10px 20px">
<a href="/" style="color:#2FA37A">← countermark.sh</a> · This is the report <code style="font-family:ui-monospace,monospace">countermark run</code> writes on your machine.
It's a real run of a test agent we built on Microsoft Foundry, over the demo's sample sales data: 60 questions, asked on December 11, 2026.
Not a customer. The project endpoint was removed.</aside>`;

// The site adds a description and its icons to the report's head too.
const head = `<meta name="description" content="A real Countermark report: 60 questions asked of a test agent on Microsoft Foundry, over sample sales data.">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="canonical" href="https://countermark.sh/example-report/">${indexing ? '' : '<meta name="robots" content="noindex, nofollow">'}`;

export function GET() {
  const body = report.match(/<body[^>]*>/);
  if (!body) throw new Error('The example report has no <body>.');
  if (!report.includes('</head>')) throw new Error('The example report has no </head>.');
  const html = report.replace('</head>', head + '</head>').replace(body[0], body[0] + bar);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
