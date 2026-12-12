// countermark.sh/example-report/full: a real report from `countermark run`, copied
// in by scripts/example-report.mjs with the tenant's identifiers removed.
// Only a notice bar is added on top. The report itself is what the CLI wrote
// (rebuilt from the saved run with `countermark report` after the report's
// accessibility fixes; the answers and scores are the live run's).
import report from '../../../data/example-report.html?raw';
import { indexing } from '../../../site.config';

const bar = `<aside aria-label="About this example" style="background:#16181D;color:#C9CED6;font:14px/1.5 system-ui,sans-serif;padding:10px 20px">
<a href="/example-report/" style="color:#9EE6C4">Back to the example report on countermark.sh</a>. This is the report <code style="font-family:ui-monospace,monospace">countermark run</code> writes on your machine.
It's a real run of a test agent we built on Microsoft Foundry, over the demo's sample sales data: 60 questions, asked on December 11, 2026.
Not a customer. The project endpoint was removed.</aside>`;

// The site adds a description and its icons to the report's head too.
const title = 'Full example report · Countermark';
const description = 'A real Countermark report: 60 questions asked of a test agent on Microsoft Foundry, over sample sales data.';
const url = 'https://countermark.sh/example-report/full/';
const card = 'https://countermark.sh/social-card.png';
const head = `<meta name="description" content="${description}">
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="canonical" href="${url}">${indexing ? '' : '<meta name="robots" content="noindex, nofollow">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="Countermark"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${card}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Countermark: tests for data agents">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${card}">`;

export function GET() {
  const body = report.match(/<body[^>]*>/);
  if (!body) throw new Error('The example report has no <body>.');
  if (!report.includes('</head>')) throw new Error('The example report has no </head>.');
  const html = report.replace('</head>', head + '</head>').replace(body[0], body[0] + bar);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
