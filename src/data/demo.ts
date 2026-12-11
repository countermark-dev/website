// Numbers and examples from a real `countermark demo --full` run.
//
// src/data/cli/demo-full.json is written by the CLI's tools/siteref and
// checked in CI against the CLI's main branch. Nothing on the site types these
// numbers by hand: if the demo changes, the site changes with it. The build
// fails if an example the landing page needs is no longer in the run.

import run from './cli/demo-full.json';

export interface DemoTest {
  id: string;
  grade: 'A' | 'B' | 'C';
  source: string;
  question: string;
  verdict: 'pass' | 'fail' | 'unclear' | 'conflict' | 'error';
  in_score: boolean;
  expected?: string;
  got?: string;
  note?: string;
  reply?: string;
  expected_query?: string;
  agent_query?: string;
  why?: string;
  fix?: string;
}

export const demo = run as unknown as {
  agent: string;
  score: number;
  tolerance: string;
  started_at: string;
  counts: { pass: number; fail: number; unclear: number; errors: number; grade_c: number; conflicts: number; skipped: number };
  causes: { cause: string; text: string; count: number }[];
  conflicts: string[];
  tests: DemoTest[];
};

const tests = demo.tests;

/** Every question that was asked, in run order. Conflicts aren't asked. */
export const asked = tests.filter((t) => t.verdict !== 'conflict');

/** The sources the tests came from, like "Sales semantic model". */
export const sources = [...new Set(tests.map((t) => t.source))];

export const counts = demo.counts;
export const score = demo.score;
export const inScore = counts.pass + counts.fail + counts.unclear;
export const topCause = demo.causes[0];

/** The first test that matches, or a build error naming what's missing. */
export function find(what: string, match: (t: DemoTest) => boolean): DemoTest {
  const t = tests.find(match);
  if (!t) throw new Error(`The demo run has no ${what}. Update src/data/demo.ts to pick another example.`);
  return t;
}

const failWith = (note: string) => (t: DemoTest) => t.verdict === 'fail' && t.note === note;

export const examples = {
  // The hero receipt: the agent's short answer next to the model's number.
  hero: find('wrong-measure failure answered in millions', (t) => failWith('wrong measure')(t) && /M$/.test(t.got ?? '')),
  wrongMeasure: find('wrong-measure failure', (t) => failWith('wrong measure')(t) && /M$/.test(t.got ?? '')),
  fiscal: find('fiscal-year failure', failWith('fiscal vs calendar year')),
  filterValue: find('filter-value failure on orders', (t) => failWith('filter value')(t) && /orders/i.test(t.question)),
  units: find('units failure', failWith('units')),
  doubleCount: find('double-count failure', failWith('double count')),
  missedFilter: find('missed-filter failure', failWith('missed filter')),
  unclear: find('unclear answer', (t) => t.verdict === 'unclear' && t.in_score),
  conflict: find('source conflict', (t) => t.verdict === 'conflict'),
  pass: find('passing average order value test', (t) => t.verdict === 'pass' && t.in_score && /average order value/i.test(t.question)),
};

/** The text of the conflict line for a question, from the run's conflicts list. */
export const conflictText = demo.conflicts[0] ?? '';

/** "2.6%" from a conflict line like "... (2.6% apart)". */
export const conflictGap = /\(([\d.]+%) apart\)/.exec(conflictText)?.[1] ?? '';

/** Parse "$5,355,090.31", "4.155%" or "8,009" into a number. */
export function parseNumber(s: string | undefined): number {
  if (!s) return NaN;
  return Number(s.replace(/[$,%\s]/g, ''));
}
