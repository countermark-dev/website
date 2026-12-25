# Placeholder inventory

Every unfinished or placeholder phrase found on a public surface of countermark.sh, and what replaced it. Scanned on 24 December 2026: every page in `src/pages`, every docs page in `src/content/docs` (including the changelog and roadmap pages), `src/data` (attestation, platforms, Fabric plans, support, media captions), image alt text and screenshot captions, `public/`, and the built Markdown copies and `llms.txt`.

The phrases: "To be set", "To be completed", "TBD", "TODO", "coming soon", "not yet", "None yet", "planned", "there's no ... yet", "we'll publish", "placeholder", "lorem", a "Draft." badge and the `todo` CSS class. `scripts/check-placeholders.mjs` now fails the build on any of them; the only exceptions are in `scripts/placeholder-exceptions.json`, each with its reason.

Lines in code comments, HTML `placeholder=""` attributes on search boxes (not visible text) and TypeScript identifiers such as the `planned` stage ID aren't public copy and aren't listed.

## Fixed earlier in PR #84

| Where | Exact text | Fix |
|---|---|---|
| `src/data/attestation.ts`, `/fabric/attestation` (Release Date) | "To be completed" (`todo` badge) | "Preview, February 2027" |
| `src/data/attestation.ts`, `/fabric/attestation` (Presence, Data Residency) | "region: To be completed" | The Azure regions of each part of the service |
| `src/data/attestation.ts`, `/fabric/attestation` (Microsoft Entra Access) | "To be completed" for the workload app | Publisher tenant, multitenant app, scope `License.ReadWrite`, frontend endpoint |
| `src/data/attestation.ts`, `/fabric/attestation` (BCDR) | "To be completed" | Link to the new `/fabric/continuity` page |
| `src/pages/fabric/attestation.astro`, `/fabric/attestation` | "To be completed marks N fields we're still filling in." and the `.note-todo` and `todo` styles | Removed |
| `src/data/attestation.ts`, `/fabric/attestation` (Conditional Access) | "Not yet tested against a tenant with a Conditional Access policy." | How tokens and policies work, and that no option is ticked until the test runs |
| `src/data/attestation.ts`, `/fabric/attestation` (B2B) | "Not yet tested with guest users from another tenant." | How the plan is checked for a guest, and that no option is ticked until the test runs |
| `src/data/attestation.ts`, `/fabric/attestation` (Service health) | "None yet. Planned notices ..." | Replaced (and reworded again below) |
| `src/pages/sla.astro`, `/sla` (Availability target) | "To be set. We'll publish a monthly availability target here ..." | Replaced (and replaced again below) |
| `src/pages/sla.astro`, `/sla` (Service credits) | "To be set. There are no service credits yet." | Replaced (and replaced again below) |

## Fixed in this change

| Where | Exact text | Fix |
|---|---|---|
| `src/pages/sla.astro`, `/sla` | "Draft." badge (`todo` class): "We haven't set an availability target or service credits yet. Until this page shows them, we make no uptime promise beyond what's written here." | Removed. The page states the target and credits |
| `src/pages/sla.astro`, `/sla` (description) | "A draft until the targets are set." | Describes the 99.5% monthly target |
| `src/pages/sla.astro`, `/sla` (Availability target) | "There is no availability target during the Preview. A monthly target, with how we measure it, will be published here before the Marketplace listing goes live." | 99.5% a month for the licence service and the account site, and how the health checks measure it (`facts.sla`) |
| `src/pages/sla.astro`, `/sla` (Service credits) | "If we add them, they will be set here together with the availability target." | "There are no service credits during the Preview. We review this at general availability." (`facts.sla.credits`) |
| `src/pages/sla.astro`, `/sla` | "Planned maintenance" (heading) | "Scheduled maintenance" |
| `src/pages/sla.astro`, `/sla` | "There's no status page yet." | Removed. The status page link shows only when `facts.statusPageLive` is true |
| `src/styles/product.css` | `.pp-doc .todo` rule | Removed |
| `src/data/attestation.ts`, `/fabric/attestation` (Monetization) | "Not yet. The Marketplace SaaS offer is being prepared ..." and "will point to the offer once it is live" | "No. The Marketplace SaaS offer is being prepared in Partner Center and is not published. ... go to the offer when it is published." |
| `src/data/attestation.ts`, `/fabric/attestation` (Conditional Access, B2B) | "A test ... is planned before submission" | "A test ... runs before submission" |
| `src/data/attestation.ts`, `/fabric/attestation` (Microsoft Entra Access) | "The production Entra app is registered before the workload is uploaded; its application ID is added to this attestation then." | Removed. Listed under Decisions needed |
| `src/data/attestation.ts`, `/fabric/attestation` (BCDR, Monetization Experience) | "Terms of Service, being written and published before the workload can be installed" and "Terms, being written" | Removed. `/terms` is listed under Decisions needed |
| `src/data/attestation.ts`, `/fabric/attestation` (Monetization Experience) | "The Marketplace SaaS offer is not published yet ... Until it is" | "... is not published ... While it is not" |
| `src/data/attestation.ts`, `/fabric/attestation` (Accessibility) | "no manual pass with a screen reader yet" | "there has been no manual pass with a screen reader" |
| `src/data/attestation.ts`, `/fabric/attestation` (Security, Compliance) | "No third-party assessment report yet." and "No ISO, SOC 2 or HIPAA certification yet." | The same without "yet" |
| `src/data/attestation.ts`, `/fabric/attestation` (Supportability) | "Not yet on a Marketplace offering, which is not published." | "It is not on a Marketplace offering, because the offer is not published." |
| `src/data/attestation.ts`, `/fabric/attestation` (Service health) | "There is no public service health dashboard. ... Planned notices" | The availability target and how it is measured, the status page link when `statusPageLive` is true, "Notices of scheduled work" |
| `src/data/attestation.ts`, `/fabric/attestation` (Item Definition Portability) | "not supported yet" | "not supported" |
| `src/pages/fabric.astro`, `/fabric` (hero) | "Coming to Microsoft Marketplace." | "Countermark for Fabric is in Preview." with the Preview list |
| `src/pages/fabric.astro`, `/fabric` (plans badge) | "Coming to Microsoft Marketplace" | "Preview: plans go on sale in Microsoft Marketplace when the offer is published" |
| `src/pages/fabric.astro`, `/fabric` (FAQ, billing) | "The listing isn't live yet." | "... once the Marketplace offer is published. During the Preview, join the Preview list." |
| `src/pages/fabric.astro`, `/fabric` (closing section) | "in Preview and coming to Microsoft Marketplace" | "in Preview. Join the Preview list and we write when you can add it." |
| `src/pages/fabric.astro`, `/fabric` (screenshots of the item, the alert email and the Teams card) | No caption; example data (for example "Sales agent scored 82") could be taken for real | Caption "Example data." on each; the real-tenant screenshot is captioned "A Fabric tenant we test in, not a customer's." |
| `src/pages/partners.astro`, `/partners` (hero) | "Coming to Microsoft Marketplace." | "In Preview. $99 per client tenant per month, through Microsoft Marketplace once the offer is published." |
| `src/pages/partners.astro`, `/partners` (FAQ, billing) | "The Partner plan is coming to Microsoft Marketplace; the listing isn't live yet." | "You can buy it once the Marketplace offer is published." |
| `src/pages/partners.astro`, `/partners` (portal and approval screenshots) | Example data named only in the alt text | Caption "Example data." |
| `src/pages/terms.astro`, `/terms` | "The terms of use for Countermark for Fabric are being written, and will be published on this page." and "Its terms of use will appear here before anyone can install it." | What covers the software today: the CLI's Apache License 2.0, and that Countermark for Fabric is in Preview and can't be added from the Workload Hub. Content is under Decisions needed |
| `src/pages/license.astro`, `/license` | "The licence for Countermark for Fabric will be published on this page." and "Its licence terms will appear here ..." | The same approach as `/terms` |
| `src/content/docs/docs/fabric-workload/buying.md`, `/docs/fabric-workload/buying` | "Countermark for Fabric is coming to Microsoft Marketplace. The listing isn't live yet; this is how it will work." | "Countermark for Fabric is in Preview. Plans are bought through Microsoft Marketplace once the Marketplace offer is published. These are the plans and how buying works." |
| `src/content/docs/docs/fabric-workload/index.md`, `/docs/fabric-workload` | "in Preview and coming to Microsoft Marketplace" | "in Preview." |
| `src/content/docs/docs/fabric-workload/install.md`, `/docs/fabric-workload/install` | "isn't listed in the Workload Hub yet. These are the steps once it is." | "These are the steps to add it from the Workload Hub when it's listed there." |
| `src/content/docs/docs/fabric-workload/faq.md`, `/docs/fabric-workload/faq` | "once the listing is live" | "once the Marketplace offer is published" |
| `src/data/platforms.json`, `/platforms`, `/docs/release-stages` and every Public preview platform page | "Not yet run against a real workspace." | "Not run against a real workspace." |
| `src/components/stage/StageDefs.astro`, `/docs/release-stages` | Planned row: "No: not built yet", "Not yet" | The Planned stage shows only when a platform has it (none does) |
| `src/pages/platforms.astro`, `/platforms` | Planned in the stage legend | Shows only when a platform has it |
| `src/content/docs/docs/release-stages.mdx`, `/docs/release-stages` (description, also in `llms.txt`) | "What Generally available, Public preview and Planned mean" | "What Generally available and Public preview mean" |
| `src/content/docs/docs/glossary.md`, `/docs/glossary` | "Generally available, Public preview or Planned" | "Generally available or Public preview" |
| `src/pages/index.astro`, `/` | "What GA, Public preview and Planned mean" | "What GA and Public preview mean" |
| `src/pages/roadmap.astro`, `/roadmap` | Countermark for Fabric "In development" (the rest of the site says Preview) | "In Preview" |
| `src/content/docs/docs/bigquery.md`, `/docs/bigquery` | "Not yet checked live." | "Not checked live." |
| `src/content/docs/docs/install.mdx`, `/docs/install` (twice) | "Not yet tested on macOS." | "Not tested on macOS." |
| `src/pages/download.astro`, `/download` (twice) | "Not yet tested on macOS" | "Not tested on macOS" |
| `src/content/docs/docs/test-snowflake.md`, `/docs/test-snowflake` | "not yet run against a real Snowflake account" | "and not run against a real Snowflake account" |
| `src/pages/changelog.astro`, `/changelog` (0.4.0 KQL entry) | "not yet a real cluster" | "not against a real cluster" |

## Kept, with an exception the owner approves

| Where | Exact text | Reason |
|---|---|---|
| `src/pages/changelog.astro`, `/changelog` (0.2.7) | "dbt (MetricFlow) is now Public preview, from Planned." | Release history: Planned was the release stage's name then |
| `src/pages/changelog.astro`, `/changelog` (0.2.3) | "release stage (Generally available, Public preview or Planned) ... lists dbt as Planned." | Release history: what the README's table showed in that release |

## Facts that were stated differently

Not placeholders, but the same fact written differently on different pages. They now all read `src/data/facts.ts`.

| Where | Exact text | Fix |
|---|---|---|
| `src/content/docs/docs/fabric-workload/faq.md` | "for alert emails, the check's name and score" | `facts.alerts.short`: name, score, score before and pass mark |
| `src/pages/privacy.astro`, `src/data/attestation.ts` | "Alert emails carry the check's name, its score and the pass mark" | `facts.alerts.short` |
| `src/pages/fabric.astro` | "An alert carries the check's name and the score." | `facts.alerts.email` |
| `src/content/docs/docs/fabric-workload/faq.md` | "so scheduled runs keep going. After 7 days, runs stop ..." | `facts.offline.cache` and `facts.offline.after` |
| `/sla`, `/fabric/continuity`, `/docs/fabric-workload/troubleshooting`, the attestation | Four wordings of the 7 days | `facts.offline` |
| `/fabric/continuity` | "An availability test calls the licence API from 3 locations every 15 minutes" | `facts.sla.measured` |
| `/docs/fabric-workload/faq` | "the service's keys and secrets, logs and monitoring, and container images are in UK South" | `facts.regions.sentence` |
| `src/pages/privacy.astro`, `src/data/attestation.ts` (One Lake), `/fabric` (What reaches us), `/docs/fabric-workload/faq` | "a fingerprint ... (a salted hash, not its content)" | The check fingerprint isn't salted: "a SHA-256 hash of the tenant ID and the item's ID" (`facts.fingerprint`). The salted hash of each alert email address stays, since that one is salted |
| `/fabric`, `/docs/fabric-workload/schedules-and-alerts`, the attestation (Data Residency) and `/privacy` | "the score before" in what an alert email carries | Alerts carry no previous score: the check's name, its score, the pass mark and a link to the run (`facts.alerts`) |
| `/fabric` (alert screenshots) | Email and Teams renders showing "Before 91"; alt text "the score before (91)" | The email is now the item's alert email board (S38, fabric-workload screens, labelled Example data), and the Teams card is described in words (`facts.alerts.teams`) instead of a picture that showed a previous score |

## The status page

`facts.statusPageLive` is true in this change, so `/sla`, `/support`, the attestation (Service Health, BCDR and References) and `/fabric/continuity` link to https://status.countermark.sh. Setting it to false removes every mention, and no page says there is no status page.
