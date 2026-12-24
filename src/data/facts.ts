// The facts about Countermark for Fabric and its service that more than one
// page states, in one place. Every page and doc reads them from here:
// .astro pages import them, and Markdown docs write {{facts.some.key}},
// which src/plugins/remark-facts.mjs fills in when the site is built (and
// fillFacts below for the .md copies and the search index). /facts.json
// publishes the same values, so the other repos can compare with them.
//
// scripts/check-facts.mjs fails the build when a page or doc writes one of
// these facts out by hand instead.
//
// Sources, as of 24 December 2026:
// - Plans, prices, checks, history and reply times: countermark-dev/console
//   api/src/lib/plans.ts and docs/glossary.md (Enterprise's "from $25,000").
// - The business-day clock: console api/src/lib/support/sla.ts.
// - The 7 days without the licence service: fabric-workload
//   Workload/app/items/AgentCheckItem/licence (cache.ts, logic.ts,
//   useLicence.ts: with no valid plan, runs can't start).
// - What an alert email carries: console api/src/lib/mail/messages.ts
//   (scoreDropped and runFailed).
// - Regions, the availability target, credits and the status page: the
//   owner, 24 December 2026.
//
// Plain values only (no imports, no enums), so Node can read this file as
// it is: scripts/check-facts.mjs imports it.

const planPoints = {
  team: ['5 checks', '12 months of history', 'Schedules, alerts and sign-off reports'],
  business: ['25 checks', 'Everything in Team', 'Unlimited history', 'Audit export'],
  partner: ['For Microsoft partners', '5 checks per client'],
  enterprise: ['Private offers only'],
};

export const facts = {
  checkedOn: '2026-12-24',

  plans: {
    team: { name: 'Team', price: '$299 a month or $2,990 a year', checks: 5, historyMonths: 12, points: planPoints.team, reply: '2 business days' },
    business: { name: 'Business', price: '$1,490 a month or $14,900 a year', checks: 25, historyMonths: null, points: planPoints.business, reply: '1 business day' },
    partner: { name: 'Partner', price: '$99 per client tenant per month', checks: 5, historyMonths: 12, points: planPoints.partner, reply: '1 business day' },
    enterprise: { name: 'Enterprise', price: 'From $25,000 a year', checks: null, historyMonths: null, points: planPoints.enterprise, reply: 'As agreed per deal' },
  },
  // Metered on Team and Business only.
  extraCheck: '$49 per check per month',
  trialDays: 7,

  support: {
    // How long a reply takes, by plan, counted in business days.
    replies: [
      { plan: 'Team', reply: '2 business days' },
      { plan: 'Business', reply: '1 business day' },
      { plan: 'Partner', reply: '1 business day' },
      { plan: 'Enterprise', reply: 'As agreed per deal' },
    ],
    businessDays: 'Business days are Monday to Friday, counted in UTC.',
    // How soon a partner application is decided (console api handlers/partners.ts).
    partnerReview: 'usually within 2 business days',
  },

  // After 7 days without the licence service.
  offline: {
    days: 7,
    cache: "The item keeps a signed copy of your plan for 7 days, so it keeps working when it can't reach Countermark's licence service, and says so.",
    after: 'After 7 days without reaching the licence service, every run stops, scheduled and started by hand. Schedules are paused, not deleted, and start again when the service is back. Your results and run history stay readable.',
  },

  alerts: {
    email: "An alert email carries the check's name, its score, the score before and the pass mark, with an Open the run button.",
    failed: "An alert for a run that didn't finish carries the check's name and the Open the run button.",
    short: "the check's name, its score, the score before and the pass mark",
  },

  fingerprint: 'a salted hash',

  // What reaches Countermark's service from the item.
  reachesUs: "Your tenant ID and plan, a count of active checks with a fingerprint of each (a salted hash, not its content), versions and error codes, and support tickets you write.",

  regions: {
    licenceService: 'West Europe',
    websites: 'West Europe',
    licenceDatabase: 'Sweden Central',
    keyVault: 'UK South',
    monitoring: 'UK South',
    registry: 'UK South',
    sentence: "The licence service and the websites run in West Europe, the licence database is in Sweden Central, and the Key Vault with the service's keys and secrets, the logs and monitoring, and the container registry are in UK South.",
  },

  sla: {
    target: '99.5%',
    period: 'a month',
    covers: 'the licence service (api.countermark.sh) and the account site (account.countermark.sh)',
    measured: 'Our health checks measure it: an availability test requests https://api.countermark.sh/healthz from 3 Azure locations every 15 minutes.',
    credits: 'There are no service credits during the Preview. We review this at general availability.',
  },

  // status.countermark.sh is being built. While statusPageLive is false no
  // page mentions it; set it to true when the page is live and /sla,
  // /support, the attestation and /fabric/continuity link to it.
  statusUrl: 'https://status.countermark.sh',
  statusPageLive: false,
};

export type Facts = typeof facts;

/** Fills {{facts.a.b}} in a piece of Markdown. An unknown key fails the build. */
export function fillFacts(text: string, where = 'a page'): string {
  return text.replace(/\{\{\s*facts\.([A-Za-z0-9.]+)\s*\}\}/g, (_m: string, path: string) => {
    let v: unknown = facts;
    for (const k of path.split('.')) v = v == null ? undefined : (v as Record<string, unknown>)[k];
    if (v === undefined || v === null || typeof v === 'object') throw new Error(`${where}: {{facts.${path}}} isn't a value in src/data/facts.ts`);
    return String(v);
  });
}
