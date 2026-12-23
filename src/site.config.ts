// Names, links, the copyright line and the indexing switch, in one place.
// Change them here and nowhere else.

export const product = 'Countermark';
export const command = 'countermark';
export const tagline = 'Tests for data agents';

export const person = 'Abdulrafiu Izuafa';
// The owner, named only in the footer's legal line and on the contact and
// privacy pages.
export const company = 'Izusoft Technologies Limited';
export const copyrightHolder: string = company;

// Search engines. While false, every page has noindex, every response has
// X-Robots-Tag: noindex, and robots.txt disallows everything. Turned on at
// launch.
export const indexing = true;

export const siteUrl = 'https://countermark.sh';
export const repoUrl = 'https://github.com/countermark-dev/countermark';
export const youtubeUrl = 'https://www.youtube.com/@countermark-dev';
// The GitHub Action's listing on the GitHub Marketplace.
export const actionMarketplaceUrl = 'https://github.com/marketplace/actions/setup-countermark';

// True once the repositories are public and v0.1.0 is released. Until then
// no page links to GitHub. runbooks/launch-links.md in the internal repo
// lists what changes on the day.
export const launched = true;

// Mail for countermark.sh is forwarded by ImprovMX (MX, SPF and DMARC are in
// Vercel DNS).
export const email = {
  hello: 'hello@countermark.sh',
  security: 'security@countermark.sh',
  privacy: 'privacy@countermark.sh',
  conduct: 'hello@countermark.sh',
  // Tickets from the Fabric item's Support dialog, and support by email.
  support: 'support@countermark.sh',
};

/** The footer's legal line, for example "© 2026 Izusoft Technologies Limited. Countermark is open source under the Apache 2.0 licence." */
export function copyrightLine(on: Date = new Date()): string {
  return `© ${on.getUTCFullYear()} ${copyrightHolder}. Countermark is open source under the Apache 2.0 licence.`;
}
