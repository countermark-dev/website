// Lighthouse CI, on a phone with throttling, median of 3 runs: accessibility
// 100, performance 90 or more, best practices and SEO 95 or more. On the
// landing page, /download, /platforms, one docs page and the example report.
// Without LIVE_URL it checks the built site in dist; with LIVE_URL (like
// https://countermark.sh) it checks the deployed site.
const { readFileSync } = require('node:fs');

// While indexing is off (site.config.ts), every page has noindex on purpose,
// so the one audit that checks a page can be indexed is left out. It counts
// again as soon as indexing is turned on.
const indexing = /export const indexing = true;/.test(readFileSync('src/site.config.ts', 'utf8'));

const pages = ['/', '/download/', '/platforms/', '/docs/quickstart/', '/example-report/'];
const live = (process.env.LIVE_URL || '').replace(/\/$/, '');
const min = (s) => ['error', { minScore: s, aggregationMethod: 'median-run' }];

module.exports = {
  ci: {
    collect: {
      ...(live ? { url: pages.map((p) => live + p) } : { staticDistDir: './dist', url: pages.map((p) => 'http://localhost' + p) }),
      numberOfRuns: 3,
      // A phone on a slow 4G connection, Lighthouse's mobile defaults.
      settings: {
        formFactor: 'mobile',
        throttlingMethod: 'simulate',
        chromeFlags: '--no-sandbox --headless=new',
        ...(indexing ? {} : { skipAudits: ['is-crawlable'] }),
      },
    },
    assert: {
      assertions: {
        'categories:performance': min(0.9),
        'categories:accessibility': min(1),
        'categories:best-practices': min(0.95),
        'categories:seo': min(0.95),
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
