// The CLI's own description of itself, written by the CLI's tools/siteref
// (src/data/cli/reference.json) and checked in CI against its main branch.
import ref from './cli/reference.json';

export interface Flag { name: string; shorthand?: string; type: string; default?: string; usage: string }
export interface Command { name: string; usage: string; short: string; long?: string; flags?: Flag[]; commands?: Command[] }
export interface Message { area: string; file: string; kind: 'check' | 'config' | 'problem' | 'file'; title: string; what?: string; why?: string[]; fix?: string[] }
export interface Cause { key: string; label: string; title: string; why: string; fix: string }

export const reference = ref as unknown as {
  commands: Command[];
  global_flags: Flag[];
  exit_codes: { code: number; name: string; meaning: string }[];
  config_schema: any;
  causes: Cause[];
  usage_data: { allowed_fields: string[]; endpoint: string; timeout: string; example: any; score_bands: string[] };
  messages: Message[];
};

/** "ran fine; finished answers" → "Ran fine. Finished answers" */
export function sentence(s: string): string {
  const t = s.replace(/;\s*/g, '. ').replace(/^\w/, (c) => c.toUpperCase());
  return /[.?]$/.test(t) ? t : t + '.';
}
