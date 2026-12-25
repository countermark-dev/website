// The Countermark for Fabric legal set: the universal amendment that goes in
// Partner Center (Properties > Legal > Universal amendment terms to the
// standard contract for Microsoft Marketplace), and the subprocessors.
// /terms, /dpa and /subprocessors read them from here, and
// scripts/check-facts.mjs checks the amendment stays under Partner Center's
// limit (facts.legal.amendmentMaxChars, counting spaces).
//
// The amendment is plain text, so the words on /terms are the words pasted
// into Partner Center. amendmentText() gives that text.
//
// Sources: Microsoft's Standard Contract for Microsoft Marketplace
// (facts.legal.standardContract, "Updated February 2023"), read on
// 25 December 2026, for every section number. Subprocessor locations: Resend
// domains mail.countermark.sh and in.countermark.sh in eu-west-1 (the owner,
// 25 December 2026; in.countermark.sh MX receive-euw1); ImprovMX's own
// privacy policy (EU and US data centres); Google Workspace is the owner's
// mailbox (the owner, 25 December 2026).
import { facts } from './facts.ts';

const L = facts.legal;
const site = 'https://countermark.sh';

export const amendmentTitle = `Universal amendment to the Standard Contract for Microsoft Marketplace: Countermark for Fabric (version of ${L.versionText})`;

export const amendment: [string, string][] = [
  ['Publisher.', `The Publisher is ${L.publisher}, ${L.registration}.`],
  ['Product Terms.', `The Countermark for Fabric Product Terms at ${L.fabricTerms} (the "Product Terms") form part of this Agreement for the Offering, in the version shown there on the date Customer accepts this Agreement. They add terms specific to the Offering: the Preview, the trial, plans and checks, the licence service, Customer Data, acceptable use, support and service levels.`],
  ['Precedence.', `If the Product Terms conflict with this Agreement, this Agreement controls, except on these points, where the Product Terms control as an amendment under section 11.11: (a) the Offering is a Preview: features may change or be withdrawn before general availability, and no service credits apply during the Preview; (b) the read-only state after a trial ends or while a subscription is cancelled, suspended or unpaid; (c) every run stops after ${facts.offlineDays} days in which the Offering can't reach Publisher's licence service; (d) the trial terms.`],
  ['Customer Data.', `The Offering runs in Customer's own Microsoft Fabric tenant. Questions, answers, results and the data they are worked out from stay in Customer's OneLake and are not provided to Publisher. The data Publisher's licence service receives is listed in the Product Terms, at ${site}/privacy and in the data processing terms at ${L.dpa}.`],
  ['Standard Contractual Clauses.', `For section 2.1, the Standard Contractual Clauses are made available at ${L.dpa}#transfers.`],
  ['SLA.', `For section 4, the SLA is at ${site}/sla.`],
  ['Subprocessors.', `For section 2.3(d), the list of subprocessors is at ${L.subprocessors}.`],
  ['Notices.', `For sections 11.9 and 11.14(e), Customer may send notices to Publisher by email to ${L.noticeEmail} with "${L.noticeSubject}" in the subject. Email is expressly authorized for these notices, and such an email is a written notice.`],
  ['Changes.', 'Publisher will change the Product Terms during the term of an Order only as section 11.4 allows. Other changes apply from the next renewal or new Order.'],
];

/** The amendment as pasted into Partner Center. */
export function amendmentText(): string {
  return [amendmentTitle, ...amendment.map(([h, t], i) => `${i + 1}. ${h} ${t}`)].join('\n\n');
}

/** Who processes personal data for Countermark for Fabric. */
export const subprocessors = [
  {
    name: 'Microsoft Azure',
    what: "Hosting our service: the licence service, its database, its keys and secrets, its logs and monitoring, and the account and console sites. Where each part runs is in the table below.",
    data: 'Everything in section 3 of the data processing terms',
    where: 'The Azure regions in the table below',
  },
  {
    name: 'Resend',
    what: 'Sending alert, confirmation, plan, partner and support emails from mail.countermark.sh, and receiving email sent to in.countermark.sh so it can become a support ticket',
    data: "Each email's recipients and content. An alert carries " + facts.alerts.short + '. For received email, the sender\'s address and the message',
    where: 'European Union (Ireland)',
  },
  {
    name: 'ImprovMX',
    what: 'Forwarding email sent to our countermark.sh addresses (support, hello, security, privacy and any other address at countermark.sh) to our mailbox',
    data: "The sender's address and the message",
    where: 'European Union and United States',
  },
  {
    name: 'Google (Google Workspace)',
    what: 'The mailbox where we read and answer email sent to our countermark.sh addresses',
    data: "The sender's address, the message and our reply",
    where: 'Where Google keeps Google Workspace data, which includes the United States',
  },
];

const r = facts.regions;
/** Where each part of our service runs on Azure. Regions from facts.json. */
export const azureParts: [string, string, string][] = [
  ['Licence service', 'Azure Container Apps', r.licenceService],
  ['Account and console sites, and countermark.sh', 'Azure Static Web Apps', r.websites],
  ['Licence database', 'Azure SQL Database', `${r.licenceDatabase}, with geo-redundant backup copies in ${r.licenceDatabaseBackups}`],
  ["Licence signing key and the service's secrets", 'Azure Key Vault', r.keyVault],
  ['Logs and monitoring', 'Log Analytics and Application Insights', r.monitoring],
  ['Container images (no personal data)', 'Azure Container Registry', r.registry],
];

/** Providers for countermark.sh, the website. Not subprocessors of Countermark for Fabric. */
export const websiteProviders = [
  { name: 'Microsoft Azure', what: 'Hosting the site (Azure Static Web Apps, with its page view function) and the demo videos (Azure Storage)', data: "The visitor's IP address, to send the page or video. We don't keep server logs", where: r.websites === r.media ? r.websites : `${r.websites} (site), ${r.media} (videos)` },
  { name: 'PostHog', what: 'Counting page views', data: 'One event per page view: the page, the referring domain and the time. No IP address, location, cookie or ID', where: 'United States' },
  { name: 'GitHub', what: 'Source code, releases, issues and discussions', data: 'What people choose to post, under GitHub\'s own terms', where: 'United States' },
];
