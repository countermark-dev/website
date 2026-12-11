// Names, links and the copyright line, in one place.
//
// The company Izuafa Labs, Inc. exists from January 1, 2027. Builds before
// that date credit Abdulrafiu Izuafa. Builds from that date credit the
// company. Change the names here and nowhere else.

export const product = 'Countermark';
export const command = 'countermark';
export const tagline = 'Tests for data agents';

export const person = 'Abdulrafiu Izuafa';
export const company = 'Izuafa Labs, Inc.';
export const companyFrom = new Date('2027-01-01T00:00:00Z');

export const siteUrl = 'https://countermark.sh';
export const github = 'https://github.com/countermark-dev';
export const repo = `${github}/countermark`;
export const websiteRepo = `${github}/website`;
export const actionRepo = `${github}/setup-countermark`;
export const email = 'hello@countermark.sh';
export const securityEmail = 'security@countermark.sh';
export const conductEmail = 'conduct@countermark.sh';

/** Who the copyright line names on a given day. */
export function copyrightHolder(on: Date = new Date()): string {
  return on >= companyFrom ? company : person;
}

/** The footer line, for example "© 2026 Abdulrafiu Izuafa · Apache 2.0". */
export function copyrightLine(on: Date = new Date()): string {
  return `© ${on.getUTCFullYear()} ${copyrightHolder(on)} · Apache 2.0`;
}
