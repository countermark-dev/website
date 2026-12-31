// Lighthouse CI, on a phone with throttling, median of 3 runs: accessibility
// 100, performance 90 or more, best practices and SEO 95 or more; on the
// landing page, /platforms, the quickstart and the changelog, performance 95
// or more, SEO 100 and layout shift under 0.05. On the
// landing page, /download, /platforms, one docs page, the example report,
// /fabric, /support, /partners, /sla, /fabric/attestation, /fabric/continuity and every Countermark
// for Fabric docs page.
// Without LIVE_URL it checks the built site in dist; with LIVE_URL (like
// https://countermark.sh) it checks the deployed site.
const { readFileSync } = require('node:fs');

// While indexing is off (site.config.ts), every page has noindex on purpose,
// so the one audit that checks a page can be indexed is left out. It counts
// again as soon as indexing is turned on.
const indexing = /export const indexing = true;/.test(readFileSync('src/site.config.ts', 'utf8'));

// Every Countermark for Fabric docs page, for the screens and diagrams on them.
const fabricDocs = ['install', 'permissions', 'first-check', 'trusted-definitions', 'schedules-and-alerts', 'trial', 'buying', 'partners', 'troubleshooting', 'faq'].map((p) => `/docs/fabric-workload/${p}/`);
const pages = ['/', '/download/', '/platforms/', '/docs/quickstart/', '/changelog/', '/example-report/', '/fabric/', '/support/', '/partners/', '/sla/', '/fabric/attestation/', '/fabric/continuity/', '/docs/fabric-workload/', ...fabricDocs];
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
        // Lighthouse 13's phone user agent looks like a person's, so the
        // site's page view function would count every run. Saying
        // Chrome-Lighthouse lets it leave them out (api/src/agents.js).
        emulatedUserAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
        ...(indexing ? {} : { skipAudits: ['is-crawlable'] }),
      },
    },
    assert: {
      // The four pages of the redesign's brief must do better: performance
      // 95 or more, SEO 100, layout shift under 0.05.
      assertMatrix: [
        {
          matchingUrlPattern: '^https?://[^/]+/(platforms/|docs/quickstart/|changelog/)?$',
          assertions: {
            'categories:performance': min(0.95),
            'categories:accessibility': min(1),
            'categories:best-practices': min(0.95),
            'categories:seo': min(1),
            'cumulative-layout-shift': ['error', { maxNumericValue: 0.05, aggregationMethod: 'median-run' }],
          },
        },
        {
          matchingUrlPattern: '^https?://[^/]+/(?!(platforms/|docs/quickstart/|changelog/)?$).*',
          assertions: {
            'categories:performance': min(0.9),
            'categories:accessibility': min(1),
            'categories:best-practices': min(0.95),
            'categories:seo': min(0.95),
          },
        },
      ],
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
