// Names, links, the copyright line and the indexing switch, in one place.
// Change them here and nowhere else.

export const product = 'Countermark';
export const command = 'countermark';
export const tagline = 'Tests for data agents';

export const person = 'Abdulrafiu Izuafa';
export const company = 'Izuafa Labs, Inc.';

// Who the copyright line names. Change it to `company` by hand once the
// company is registered. It doesn't switch by date.
export const copyrightHolder: string = person;

// Search engines. While false, every page has noindex, every response has
// X-Robots-Tag: noindex, and robots.txt disallows everything. Turn it on
// only at launch, when Abdulrafiu says so.
export const indexing = false;

export const siteUrl = 'https://countermark.sh';
export const github = 'https://github.com/countermark-dev';
export const repo = `${github}/countermark`;
export const websiteRepo = `${github}/website`;
export const actionRepo = `${github}/setup-countermark`;
export const email = 'hello@countermark.sh';
export const securityEmail = 'security@countermark.sh';
export const conductEmail = 'conduct@countermark.sh';

/** The footer line, for example "© 2026 Abdulrafiu Izuafa · Apache 2.0". */
export function copyrightLine(on: Date = new Date()): string {
  return `© ${on.getUTCFullYear()} ${copyrightHolder} · Apache 2.0`;
}
