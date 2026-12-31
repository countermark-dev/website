// The facts about Countermark for Fabric and its service that more than one
// page states, in one place: src/data/facts.json. Pages import `facts` from
// here; Markdown docs write {{facts.some.key}}, which
// src/plugins/fill-facts.mjs fills in the built pages (and fillFacts below
// in the .md copies and the search index). /facts.json publishes the same
// file, and the console and fabric-workload repos compare their code with it
// (console web/scripts/facts-check.mjs, fabric-workload
// tools/check_facts.py). Keep the keys those two read: plans.<id>.monthUsd,
// yearUsd, checks, historyMonths, supportReply; extraCheckUsd; trialDays;
// licenceDays and offlineDays; afterOfflineEveryRunStops;
// schedulesKeptWhenOffline; checkFingerprint; regions; and the "fabric"
// object, which only the fabric-workload check reads.
//
// scripts/check-facts.mjs fails the build when a page or doc writes one of
// these facts out by hand instead.
//
// Sources, as of 24 December 2026:
// - Plans, prices, checks, history and reply times: countermark-dev/console
//   api/src/lib/plans.ts and docs/glossary.md (Enterprise's "from $25,000"
//   is the site's own value). Business days: console api/src/lib/support/sla.ts.
// - The 7 days without the licence service: fabric-workload runner
//   (GRACE_DAYS) and Workload/app/items/AgentCheckItem/licence.
// - Alerts and the check fingerprint: fabric-workload runner/runner_core.py
//   (ALERT_FIELDS, teams_card, check_fingerprint) and console
//   api/src/lib/mail/messages.ts.
// - Regions, the availability target, credits and the status page: the
//   owner, 24 December 2026.
// - The sent-email record (sentEmails): console api/src/lib/emailLog.ts and
//   db/migrations/010_sent_emails.sql, 31 December 2026.
import data from './facts.json' with { type: 'json' };

export const facts = data;
export type Facts = typeof facts;

/** Fills {{facts.a.b}} in a piece of Markdown. An unknown key fails the build. */
export function fillFacts(text: string, where = 'a page'): string {
  return text.replace(/\{\{\s*facts\.([A-Za-z0-9.]+)\s*\}\}/g, (_m: string, path: string) => {
    let v: unknown = facts;
    for (const k of path.split('.')) v = v == null ? undefined : (v as Record<string, unknown>)[k];
    if (v === undefined || v === null || typeof v === 'object') throw new Error(`${where}: {{facts.${path}}} isn't a value in src/data/facts.json`);
    return String(v);
  });
}

/** MDX docs write a fact as {facts.a.b}, an expression; this turns those into {{facts.a.b}} for fillFacts. */
export function mdxFacts(text: string): string {
  return text.replace(/(?<!\{)\{\s*(facts\.[A-Za-z0-9.]+)\s*\}(?!\})/g, '{{$1}}');
}
