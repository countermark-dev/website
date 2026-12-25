// Section III of Microsoft's vendor attestation for Countermark for Fabric,
// from the fabric-workload repo's docs/fabric/attestation.md (main, d8bbc04).
// Microsoft hosts no copy: Section III is the part a publisher hosts for
// customers, and its URL goes in the workload's Product.json.
//
// The headings, statements and options are Microsoft's, apart from three
// changes listed in docs/legal-flags.md: two of Microsoft's statements use
// words our copy never uses, so one is summarised and one loses a word, and
// the "Microsoft placeholder" column of the live site table is left out.
// The fields marked "Owner to fill" in the source are filled here with the
// owner's values of 2026-12-24: the release date, the Azure regions, the
// workload app and endpoint, and the BCDR plan (/fabric/continuity).
// Conditional Access and B2B have no option selected until their test
// (fabric-workload docs/launch/conditional-access-and-guests-test-plan.md)
// has run.

// The regions, the 7 days without the service, alert emails, the
// availability target and the status page come from src/data/facts.ts.
import { facts } from './facts';
const r = facts.regions;
const regions = `the licence service (Azure Container Apps) and the websites (Azure Static Web Apps) in ${r.licenceService}; the licence database (Azure SQL) in ${r.licenceDatabase}; and the Key Vault that holds the licence signing key and the service's secrets (${r.keyVault}), the logs and monitoring (Log Analytics and Application Insights, ${r.monitoring}) and the container registry (${r.registry})`;

export type Item =
  | { kind: 'h'; level: 3 | 4 | 5; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'options'; items: [boolean, string][] }
  | { kind: 'answer'; lines: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] };

const answer = (...lines: string[]): Item => ({ kind: 'answer', lines });
const opts = (...items: [boolean, string][]): Item => ({ kind: 'options', items });
const h = (level: 3 | 4 | 5, text: string): Item => ({ kind: 'h', level, text });
const p = (text: string): Item => ({ kind: 'p', text });

export const workloadInfo: [string, string, string][] = [
  ['Workload Version:', '(Required)', '0.1.0 (Preview)'],
  ['Workload Name:', '(Required)', 'Countermark.AgentChecks (development builds: Org.AgentChecks)'],
  ['Release Date:', '(Required / Email Alias OK)', 'Preview, February 2027'],
];

export const items: Item[] = [
  h(3, 'Business Requirements'),
  h(4, 'Value To Customers'),
  p('The workload provides the following value to customers:'),
  answer(
    'Countermark tests a Fabric data agent against your own data. It asks the agent real business questions, works out the right answer to each from your trusted definitions (a measure in a semantic model, a SQL or KQL query, or a value you enter), and gives a score from 0 to 100 with every wrong answer listed.',
    "- Runs in your own workspace, on your own capacity, as a Fabric notebook job. Questions, answers and data stay in your organization's OneLake.",
    '- Run history, comparisons between runs, schedules, alerts when a score drops below your pass mark, and a sign-off report a reviewer can sign.',
    '- A Power BI report on the run history, built in your workspace from the results in OneLake.',
  ),
  h(4, 'Trial'),
  p('We provide an easy and fast trial experience. The trial is available to the customer without waiting time (less than 5 seconds), and provides a free and easy way to explore the offered workload for a limited time in accordance with Microsoft guidelines for Trials'),
  opts([true, 'Yes'], [false, 'No']),
  answer('A 7-day trial of the Team plan, once per organization, started from the item with one click ("Start 7-day Team trial"). It starts at once; no sign-up form and no payment details. From day 8 with no plan the organization is read-only: past runs and reports stay, new runs stop. Reminders show on day 5 and day 7.'),
  h(3, 'Monetization'),
  p('The workload is available on the marketplace for the customer to procure with or without a trial in accordance with the monetization guidelines'),
  opts([false, 'Yes'], [true, 'No']),
  answer("No. The Marketplace SaaS offer is being prepared in Partner Center and isn't published. The item's Buy Team button and the workload's licence link will point to the offer once it is live. Plans: Team, Business, Partner and Enterprise (private offers)."),

  h(3, 'Technical Requirements'),
  h(4, 'Microsoft Entra Access'),
  p('The workloads use Microsoft Entra authentication and authorization.'),
  opts([true, 'No other authentication and authorization mechanisms are used'], [false, 'Different authentication and authorization mechanisms are used for stored data In Fabric']),
  answer(`Every token comes from the Fabric host through the Workload Client SDK (\`acquireFrontendAccessToken\`). Fabric and OneLake calls use Fabric's own tokens. Countermark's licence service (https://api.countermark.sh) accepts only Microsoft Entra access tokens for the workload app with the delegated scope \`License.ReadWrite\`, and checks the signature (RS256), expiry, audience, issuer (the token's own tenant) and tenant ID. The signed plan record the service returns is not a sign-in: it only says which plan the organization has. The workload app is a multitenant Microsoft Entra app in the publisher's tenant (tenant ID 86ac46a1-56ad-4c37-945a-ff6cb2d2a780), with the delegated scope \`License.ReadWrite\`. Frontend endpoint: https://fabric.workload.countermark.sh.`),
  h(4, 'One Lake'),
  p('Workloads integrate with One Lake to store data in the standard formats supported by the Fabric platform so that other services can take advantage of it.'),
  opts([false, 'All data and metadata is stored in One Lake or Fabric Data Stores'], [true, 'Not all data and metadata is stored in One Lake or Fabric Data Stores']),
  answer(`All customer data stays in Fabric: the item's definition is a Fabric item; questions, answers, results and run history are Delta tables and files in the \`cm_lakehouse\` lakehouse in the customer's workspace. Outside Fabric, Countermark's licence service keeps the organization's tenant ID and plan, a fingerprint for each check (${facts.fingerprint}, not the check's content), run counts, support tickets the person writes and sends, a salted hash of each alert email address with the time it was confirmed (not the address itself), and, only when the customer turns on sharing with their partner, each check's label (its name), score and pass mark. Alert emails carry ${facts.alerts.short}: they pass through Countermark's service and its email provider (Resend) to reach the addresses the customer chose. The browser keeps a copy of the signed plan record for ${facts.offline.days} days so the item works when the service can't be reached.`),
  h(4, 'Microsoft Entra Conditional Access'),
  p('Enterprise customers require centralized control and management of the identities and credentials used to access their resources and data and via Microsoft Entra to further secure their environment via conditional access.'),
  opts([false, 'The service works in its entirety with even if customers enable this functionality'], [false, 'The service works in with limitations if customers enable this functionality'], [false, "The service doesn't work Microsoft Entra Conditional Access"]),
  answer("No option is selected until the test below has run. Tokens are issued by Microsoft Entra through Fabric, so Conditional Access policies apply when Fabric acquires them. Countermark's licence service never sees the policy result: it gets a token that Entra issued after the policy passed, or no token. A test in a tenant with a Conditional Access policy runs before submission, following `docs/launch/conditional-access-and-guests-test-plan.md` in the fabric-workload repository."),
  h(4, 'Admin REST API'),
  p("Admin REST APIs are an integral part of Fabric admin and governance process. These APIs help Fabric admins in discovering workspaces and items, and enforcing governance such as performing access reviews, etc. Basic functionality is supported as part of the Workload Development Kit and doesn't need any work from Partners."),
  opts([false, 'Microsoft Fabric Admin APIs are being used (/admin/*)'], [true, 'No Microsoft Fabric Admin APIs are being used']),
  h(4, 'Customer Facing Monitoring & Diagnostic'),
  p('Health and telemetry data needs to be stored for a minimum for 30 days including activity ID for customer support purposes, including Trials.'),
  opts([true, 'Minimum 30 days requirement is adhered to'], [false, 'Vendor stores the data for __ days beyond the minimum requirement']),
  answer("Each run is a Fabric notebook job, listed in the Monitoring hub with its activity ID, and its record (run ID, job ID, status, timings and errors) stays in `cm_lakehouse` until the customer deletes it. A support ticket carries the versions and error codes the person saw, which they can read and edit before sending."),
  h(4, 'B2B'),
  p("The implementation of the workload is in line with Microsoft Fabric's sharing strategy focused on allowing customers to collaborate with their business partners, customers, vendors, subsidiaries, etc. It also means users from other tenants can potentially be granted access to items partners are creating."),
  opts([false, 'Cross tenant B2B collaboration supported'], [false, 'Workload Item Access only within the tenant']),
  answer("No option is selected until the test below has run. The plan is checked against the tenant ID in the signed-in user's token. For a guest, that is the host tenant: a guest working in another organization's Fabric gets tokens from that organization's tenant, and uses its plan. A test with a guest user from another tenant runs before submission, following the same test plan."),
  h(4, 'Business Continuity and disaster recovery'),
  p('The vendor has Business Continuity and Disaster Recovery (BCDR) plans designed to tackle unplanned disasters and recovery steps.'),
  answer(`Customer data lives in the customer's own OneLake and follows Fabric's own continuity. The item gets a fresh signed plan from Countermark's licence service each time it opens. ${facts.offline.cache} ${facts.offline.after}${facts.statusPageLive ? ` Service status: ${facts.statusUrl}.` : ''} Countermark's BCDR plan for its own service (backups, restore tests, recovery targets and monitoring): https://countermark.sh/fabric/continuity.`),
  h(4, 'Performance'),
  p('The Workload implementation takes measures to test and track performance of their Items'),
  opts([true, 'Performance Metrics on workload performance are available via the monitoring hub'], [false, 'Workload includes a separate monitoring UI to test and track performance'], [false, "Performance tracking isn't currently available to the end user however vendor support personnel can monitor, test, track performance via their internal instrumentation and monitoring systems"]),
  answer("Runs show in the Monitoring hub with their duration. The item shows live progress, each run's time, and the history of scores. The editor's load time is measured in CI on every change (`Workload/e2e/layout.spec.ts`); see `requirements-matrix.md` for the figures."),
  h(4, 'Presence'),
  p('To ensure that customer expectations independent of their home or capacity region are met, vendors need to align with fabric regions and clouds. Availability in certain restrictions also impacts your Data Residency commitments.'),
  opts([true, 'Service availability and colocation/alignment in the following fabric regions']),
  answer(`The work runs on the customer's own Fabric capacity, in the customer's region. Only the item's web pages and Countermark's licence service run outside it, on Azure: ${regions}. Public cloud only.`),
  opts([false, "All or part of the service doesn't reside in Azure"]),
  answer('Alert emails are sent through Resend (a third-party email service) when a customer turns alerts on.'),
  h(4, 'Public APIs'),
  p("Microsoft's statement: Fabric Public APIs are the backbone of automation for customers and partners in the Fabric ecosystem. Its full wording is on Microsoft's publishing requirements page."),
  opts([true, 'The workload uses Fabric Public APIs']),

  h(3, 'Design / UX Requirements'),
  h(4, 'Common UX'),
  p('The workload and all item types the partner provides as part of it comply with the Fabric UX guidelines.'),
  opts([false, 'The following variance and/or exceptions have been granted by Microsoft']),
  answer('No exceptions requested. The editor is built on the Fabric Extensibility Toolkit\'s ItemEditor with Fluent UI v9 and Fabric\'s theme tokens, sizes itself to its container, keeps the ribbon on one row with a "More actions" menu, and is tested in CI in light, dark and high contrast, at 1024 to 1920 px with Fabric\'s left nav open and closed, and at 200% zoom. See `drift-fixes.md`.'),
  h(4, 'Item Creation Experience'),
  p('The item creation experience is in accordance with the Fabric UX System.'),
  opts([true, 'Yes'], [false, 'No']),
  h(4, 'Monitoring Hub'),
  p('All Long running operations need to integrate with Fabric Monitoring Hub'),
  opts([true, 'Yes'], [false, 'No']),
  h(4, 'Trial Experience'),
  p('The workload provides a Trial Experience for users as outlined in the design guidelines'),
  opts([true, 'Trial Supported'], [false, 'Trial Not Supported']),
  h(4, 'Monetization Experience'),
  p('The monetization experience is in line with the design guidelines provided'),
  opts([false, 'The monetization experience is integrated with the market place and compliant with the guidelines'], [false, 'Bring Your Own License (BYOL)'], [false, 'Free / Freemium'], [true, 'Other']),
  answer('The Marketplace SaaS offer is not published (see Monetization above). While it is not, an organization can use the 7-day trial and then has read-only access.'),
  h(4, 'Accessibility'),
  p('The user experience is in compliance with the Fabric UX design guidelines for Accessibility'),
  opts([true, 'The user experience is compliant with the guidelines'], [true, 'The following limitations exist']),
  answer('Every screen is checked with axe in CI (WCAG 2.2 AA rules) in light, dark and high contrast, with zero serious or critical issues allowed, and by keyboard (focus reaches the ribbon with a visible focus ring, arrow keys move along it, the "More actions" menu opens and closes from the keyboard). Limitation: there has been no manual pass with a screen reader.'),
  h(4, 'World Readiness / Internationalization'),
  p('English is supported as the default language. Localization through optional, should be considered.'),
  opts([true, 'English is the only supported language'], [false, 'The following languages are supported']),
  h(4, 'Item Settings'),
  p('Item settings are implemented as a part of the ribbon as outlined in the UX guidelines'),
  opts([true, 'Yes'], [false, 'No']),
  answer("The ribbon's Settings button opens Fabric's item settings pane at the Countermark tab."),
  h(4, 'Samples'),
  p('Samples are optionally provided that preconfigure items of their type to help customers get started more easily.'),
  opts([true, 'Samples not provided'], [false, 'Samples for preconfiguration of items provided']),
  h(4, 'Custom Actions'),
  p('Custom actions can be optionally provided as a part of the item editor.'),
  opts([true, "Custom Actions aren't implemented"], [false, 'Custom Actions implemented as part of Workload']),
  h(4, 'Workspace settings'),
  p('Workspace settings provide a way that workloads can be configured on a workspace level.'),
  opts([false, 'Supported'], [true, 'Not Supported']),
  h(4, 'Global Search'),
  p('Searching for items in Fabric is supported through the top search bar.'),
  opts([false, 'Supported'], [true, 'Not supported']),

  h(3, 'Security / Compliance Requirements'),
  h(4, 'Security general'),
  p('Protection of customer data and metadata is of paramount importance. Workloads must go through a security review and assessment. Vendor attests that the security review and assessment was completed and will be periodically performed as enhancements and changes are made. Security issues discovered which could have a detrimental impact on the customer should be addressed promptly and customers notified where applicable.'),
  answer("Internal review, run on every change in CI: secret scanning (gitleaks over the full history), every dependency pinned to one exact version, GitHub Actions pinned to commit SHAs, a Content-Security-Policy with frame-ancestors limited to Fabric's domains and scripts limited to the workload's own origin, HTTPS everywhere, and a check that production builds carry no development-only code. The licence service validates every token's signature, expiry, audience, issuer, tenant and scope before it answers, and keeps no customer data from the workspace. There is no third-party assessment report. Security contact: security@countermark.sh; policy: https://countermark.sh/security."),
  h(4, 'Privacy'),
  p('Partners that build workloads also have a responsibility to protect that data when they access it. Every workload goes through a privacy assessment and a privacy review. Vendor attests that privacy review was completed and is periodically performed as enhancements and changes are made.'),
  p('Extra Requirements:'),
  opts([true, "Publisher attests that the Workload uses only essential HTTP-only cookies, and only after positively authenticating the user."], [true, "Publisher attests that it's not using or relying on third-party cookies as part of their solution."], [true, "Publisher attests that's obtaining any Microsoft Entra token using the JavaScript APIs provided by the Fabric Workload Client SDK"]),
  answer('The workload sets no cookies at all. What leaves the customer\'s tenant is listed under "One Lake" above and in the privacy policy: https://countermark.sh/privacy.'),
  h(4, 'Data Residency'),
  p('Microsoft Fabric is making an Enterprise Promise around data not leaving the geography of the tenant for stored data and data in transit. As a workload in Fabric directly and users need to be aware what your commitments to Data Residency are. Define what your commitments are to the Data Residency of customer data.'),
  answer(`Customer data (definitions, questions, answers, results, run history and the data the answers are worked out from) stays in the customer's tenant: the work runs on the customer's capacity and writes to the customer's own OneLake. The exceptions are the customer's choice and are listed under "One Lake" above: an alert email carries ${facts.alerts.short}, and with sharing turned on, a partner gets each check's label, score and pass mark. Countermark's service holds only the account records listed under "One Lake", on Azure: ${regions}. Details: https://countermark.sh/privacy.`),
  h(4, 'Compliance'),
  p('The publisher attests to the following security, data, and compliance regulations and standards'),
  answer('No ISO, SOC 2 or HIPAA certification. Security and data handling: https://countermark.sh/security and https://countermark.sh/privacy.'),

  h(3, 'Support'),
  h(4, 'Live site'),
  p('Partner workloads are an integral part of Fabric that requires that the Microsoft support teams are aware of how to contact you in case customers are reaching out to us directly.'),
  p('Microsoft direct vendor outreach:'),
  {
    kind: 'table',
    head: ['Field', 'Our answer'],
    rows: [
      ['Contact Name/Team:', 'Countermark support, Izusoft Technologies Limited'],
      ['Number', 'None'],
      ['Email alias', 'support@countermark.sh'],
      ['Self Service portal', 'https://countermark.sh/support'],
    ],
  },
  h(4, 'Supportability'),
  p('Vendors are responsible for defining and documenting their support parameters (Service level agreement, contact methods, ...). This information needs to be linked from the Workload page and should always be accessible to customers. In addition, the Marketplace criteria, need to be taken into account for the listing of the SaaS offer.'),
  opts([false, 'Vendor attests that support information is published to the marketplace offering and available to user/customers directly via the workload']),
  answer("Available directly in the workload (the item's Get help button and the workload page's help link, https://countermark.sh/support). The Marketplace offering isn't published; the same support information goes on it when it is."),
  h(4, 'Service Health and Availability'),
  p('Vendors need to host a service health dashboard that shows their service health and availability to customers. This information can be included on the Supportability page.'),
  p('Service heath dashboard can be found here:'),
  answer(...(facts.statusPageLive ? [`${facts.statusUrl}. Maintenance notices also show inside the item, and the item says when it can't reach Countermark's service and links the status page.`] : ["Maintenance notices show inside the item, and the item says when it can't reach Countermark's service."]), `Availability target: ${facts.sla.target} ${facts.sla.period} for ${facts.sla.covers}. ${facts.sla.measured} Targets and support reply times: https://countermark.sh/sla.`, 'How the service is monitored and recovered: https://countermark.sh/fabric/continuity.'),

  h(3, 'Fabric Features'),
  h(4, 'Application Life Cycle Management (ALM)'),
  p("Microsoft Fabric's lifecycle management tools enable efficient product development, continuous updates, fast releases, and ongoing feature enhancements."),
  opts([false, 'Supported'], [true, 'Not Supported']),
  h(4, 'CI/CD (Continuous Integration / Continuous Deployment)'),
  p('The workload supports CI/CD pipelines to enable automated deployment and integration workflows within Microsoft Fabric.'),
  opts([false, 'CI/CD is supported via the Fabric CICD manifest section'], [true, 'CI/CD is not supported']),
  answer('The manifest declares no CI/CD section.'),
  h(4, 'Item Definition Portability'),
  p('Items can be exported with their full definition and restored in other workspaces, enabling lifecycle management and cross-workspace deployment.'),
  opts([false, 'Items can be restored with their definition in other workspaces'], [true, 'Items cannot be restored in other workspaces']),
  answer("An item's definition names the data agent, sources and lakehouse of its own workspace. Restoring it elsewhere is not supported."),
  h(4, 'Private Links'),
  p('In Fabric, you can configure and use an endpoint that allows your organization to access Fabric privately.'),
  opts([false, 'Supported'], [true, 'Not Supported']),
  h(4, 'Data Hub'),
  p("The OneLake data hub makes it easy to find, explore, and use the Fabric data items in your organization that you have access to. It provides information about the items and entry points for working with them. If you're implementing a Data Item, show up in the Data Hub as well."),
  opts([true, 'Supported'], [false, 'Not Supported']),
  answer('The item type declares `supportedInDatahubL1` and the OneLake catalog category Insight.'),
  h(4, 'Data Lineage'),
  p('In modern business intelligence (BI) projects, understanding the flow of data from the data source to its destination can be a challenge. The challenge is even bigger if you built advanced analytical projects spanning multiple data sources, data items, and dependencies. Questions like "What happens if I change this data?" or "Why isn\'t this report up to date?" can be hard to answer.'),
  opts([false, 'Supported'], [true, 'Not Supported']),
  answer("The Agent check item itself doesn't report lineage. The Power BI report and semantic model it makes are ordinary Fabric items, so Fabric's lineage view shows `cm_lakehouse`, then the model, then the report."),
  h(4, 'Sensitivity labels'),
  p("Sensitivity labels from Microsoft Purview Information Protection on items can guard your sensitive content against unauthorized data access and leakage. They're a key component in helping your organization meet its governance and compliance requirements. Labeling your data correctly with sensitivity labels ensures that only authorized people can access your data."),
  p('Extra requirements: For partners that are using Export functionality within their Item they need to follow the guidelines.'),
  opts([false, 'Supported'], [true, 'Not Supported']),
  answer("The item has no CSV export. It makes the sign-off report as a PDF, and downloads a run's results (JSON) and run report (HTML), which are the runner's own files in the customer's cm_lakehouse. The sign-off report shows the sensitivity label of the source it was checked against (the semantic model, lakehouse, warehouse or KQL database), at the top of the PDF and on screen, and tells the reader to handle the report as that label requires. The downloaded files themselves don't carry a label: Microsoft offers no browser library that writes Purview labels into a file, and Microsoft Graph labels only files stored in Microsoft 365."),

  h(3, 'Extra Notes'),
  p('Use this section to provide any further explanations, references, or notes that may be relevant to your attestation:'),
  answer('Countermark for Fabric is in Preview. `requirements-matrix.md` lists every requirement on Microsoft\'s workload and item pages with its status and evidence.'),
  h(3, 'References'),
  answer('- Website: https://countermark.sh', '- Documentation: https://countermark.sh/docs', '- Support: https://countermark.sh/support (support@countermark.sh)', ...(facts.statusPageLive ? [`- Service status: ${facts.statusUrl}`] : []), '- Security: https://countermark.sh/security (security@countermark.sh)', '- Privacy: https://countermark.sh/privacy'),
];
