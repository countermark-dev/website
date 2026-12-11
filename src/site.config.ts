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

// Launch. Until then the repositories are private and there's no release, so
// no page links to GitHub and every install command says when it starts
// working. runbooks/launch-links.md in the internal repo lists what to put
// back on the day.
export const launched = false;
export const launchDate = 'January 31, 2027';

// No email address appears on the site until countermark.sh receives mail.
// It has no MX records yet. Set to true once mail is delivered.
export const mailWorks = false;

/** The footer line, for example "© 2026 Abdulrafiu Izuafa · Apache 2.0". */
export function copyrightLine(on: Date = new Date()): string {
  return `© ${on.getUTCFullYear()} ${copyrightHolder} · Apache 2.0`;
}
