// The live run behind the landing page: the example report, a real
// `countermark run --sample 60` against a Microsoft Foundry test agent over the
// demo's sample data (decision 0056). Everything the landing page says about
// that run is read from the results the report carries, so it can't drift.
import reportHtml from './example-report.html?raw';

export interface LiveTest {
  id: string;
  grade: 'A' | 'B' | 'C';
  source: string;
  question: string;
  verdict: 'pass' | 'fail' | 'unclear' | 'error' | 'conflict';
  in_score: boolean;
  expected: string;
  got?: string;
  note?: string;
  reply?: string;
  expected_query?: string;
  agent_query?: string;
  why?: string;
  fix?: string;
}

interface Results {
  countermark_version: string;
  agent: string;
  started_at: string;
  duration_seconds: number;
  score: number;
  tolerance: string;
  counts: { pass: number; fail: number; unclear: number; errors: number; grade_c: number; conflicts: number; skipped: number };
  causes: { cause: string; text: string; count: number }[];
  tests: LiveTest[];
}

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

const m = reportHtml.match(/id="cm-json"[^>]*>([\s\S]*?)<\//);
if (!m) throw new Error('The example report has no results JSON (id="cm-json").');
export const live: Results = JSON.parse(decode(m[1]));

/** "Dec 11, 2026" */
export const liveDate = new Date(live.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
/** "1m 23s" */
export const liveDuration = `${Math.floor(live.duration_seconds / 60)}m ${Math.round(live.duration_seconds % 60)}s`;
export const scored = live.counts.pass + live.counts.fail + live.counts.unclear;
export const asked = live.tests.length;

const byId = new Map(live.tests.map((t) => [t.id, t]));
export function test(id: string): LiveTest {
  const t = byId.get(id);
  if (!t) throw new Error(`The live run has no test ${id}.`);
  return t;
}

/** The failures, in the report's order: worst cause first. */
export const failures = live.tests.filter((t) => t.verdict === 'fail');
if (failures.length !== live.counts.fail) throw new Error('The live run lists a different number of failures than it counts.');

/** Cause key for each failure, from the cause label the report gave it. */
const noteToCause: Record<string, string> = {
  'fiscal vs calendar year': 'fiscal-calendar',
  'different period': 'other-period',
  'no answer in query': 'no-answer',
  'unreadable query': 'unreadable',
  unclear: 'unclear',
  unknown: 'unknown',
};
export function causeOf(t: LiveTest): string {
  return noteToCause[t.note ?? ''] ?? 'other';
}
/** The cause names, as the report heads them. */
export const causeName = Object.fromEntries(live.causes.map((c) => [c.cause, c.text]));
/** Failures with a named cause, and those Countermark marked unclear. */
export const namedCount = failures.filter((t) => !['no-answer', 'unreadable', 'unclear', 'unknown'].includes(causeOf(t))).length;
for (const c of live.causes) {
  const n = failures.filter((t) => causeOf(t) === c.cause).length;
  if (n !== c.count) throw new Error(`The live run counts ${c.count} for ${c.cause}, but ${n} failures have that cause.`);
}
