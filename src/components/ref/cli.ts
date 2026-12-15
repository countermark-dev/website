// The CLI's commands and flags, with the help text the CLI's own --help
// shows: when to use each flag, an example of each, and examples of each
// command. All of it comes from src/data/cli/reference.json, which the CLI's
// tools/siteref writes from the command tree.
import { reference } from '../../data/reference';

export interface Example { title: string; command: string }
export interface Flag {
  name: string; shorthand?: string; type: string; default?: string; usage: string;
  when: string; example: string; platform?: string;
}
export interface Command {
  name: string; usage: string; short: string; long?: string;
  examples: Example[]; flags?: Flag[];
}

export const commands = reference.commands as unknown as Command[];
export const globalFlags = reference.global_flags as unknown as Flag[];

/** The command as people type it: "auth signout", "run". */
export const path = (c: Command) => c.usage.replace(/^countermark /, '').split(' ').filter((w) => !/^[[<]/.test(w)).join(' ');
/** Its page: /docs/commands/auth-signout. */
export const href = (c: Command) => `/docs/commands/${path(c).replace(/ /g, '-')}`;

export function command(name: string): Command {
  const c = commands.find((x) => x.name === name || path(x) === name);
  if (!c) throw new Error(`No command "${name}" in the CLI's reference.json. Run the CLI's tools/siteref again.`);
  if (!c.examples || c.examples.length < 2) throw new Error(`countermark ${path(c)} has no examples in reference.json. Regenerate it from a CLI with command examples.`);
  for (const f of c.flags ?? []) {
    if (!f.when || !f.example) throw new Error(`countermark ${path(c)} --${f.name} has no when or example in reference.json.`);
  }
  return c;
}

const typeName: Record<string, string> = { stringSlice: 'list', int64: 'int', bool: '' };
/** "--sample <int>" */
export const flagName = (f: Flag) => {
  const t = typeName[f.type] ?? f.type;
  return `${f.shorthand ? `-${f.shorthand}, ` : ''}--${f.name}${t ? ` <${t}>` : ''}`;
};

/** "fail (exit 1) when..." → "Fail (exit 1) when....", for table cells. */
export const sentence = (s: string) => {
  const t = s.charAt(0).toUpperCase() + s.slice(1);
  return /[.?]$/.test(t) ? t : `${t}.`;
};

/** Flags for every platform first, then one group per platform. */
export function groups(flags: Flag[]): { platform: string; flags: Flag[] }[] {
  const out: { platform: string; flags: Flag[] }[] = [{ platform: '', flags: [] }];
  for (const f of flags) {
    const p = f.platform ?? '';
    let g = out.find((x) => x.platform === p);
    if (!g) out.push((g = { platform: p, flags: [] }));
    g.flags.push(f);
  }
  return out.filter((g) => g.flags.length > 0);
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
