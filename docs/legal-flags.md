# Legal flags

A check of /partners, /privacy and /terms (and /license, which sits with
them) against what Countermark for Fabric needs them to cover:

- the Fabric workload, Countermark for Fabric;
- the licence service, which holds business data only: tenant ID, plan,
  check counts, versions, contact emails, tickets and audit log;
- that we hold no customer Fabric data.

No legal wording was changed except where the owner approved it: the
"Partners" section on /privacy (section 2 below). The other change on
these pages is a glossary term: the company name is now "Izusoft
Technologies Limited" (in `src/site.config.ts`), so /privacy reads "run by Izusoft Technologies
Limited", and the footer reads "© 2026 Izusoft Technologies Limited" and
"Countermark is a trademark of Izusoft Technologies Limited".

Every suggested wording below is for the owner's review, and none of it is
on the site, except section 2 of /privacy, which the owner approved.

## /partners

**Current text:** before this pull request there was no /partners page
(countermark.sh/partners gave the 404 page). This pull request adds one as
information only: the Partner plan in brief, how applying works, and an
"Apply with your work account" button to https://account.countermark.sh/partner,
where a signed-out visitor selects "Sign in with Microsoft". The
application itself is on the account site, which takes the organization
from the sign-in. The page links to the "Partners" section of /privacy and
makes no legal statement of its own.

**What seems missing:** who the customer is (the partner, or each client),
and who gets support. What we keep from an application and from shared
scores, and for how long, is now on /privacy (section 2 below).

**Suggested wording, for the owner's review:**

> Countermark for Fabric has a Partner plan for Microsoft partners who
> test data agents for their clients. It costs $99 per client tenant per
> month, with 5 checks per client. Each client's Agent checks run in that
> client's own Fabric tenant, and their Fabric data never leaves it. For
> each client we hold the same business data as for any organization: the
> tenant ID, the plan, check counts, versions, contact emails, support
> tickets and an audit log. If a client's admin chooses to share scores
> with the partner, we also hold each shared run's score, pass mark and
> time, and the Agent check's name. Support is for the partner, who
> supports their clients.

## /privacy

### 1. The page covers the website and the CLI only

**Current text:** "What countermark.sh and the Countermark CLI collect, and
who to ask. It's short, because the site collects very little."

**What seems missing:** Countermark for Fabric, and the licence service and
what it holds. Nothing on the page says what we keep about an organization
that uses Countermark for Fabric, or that we hold no customer Fabric data.

**Suggested wording, for the owner's review:** a new section after "The
Countermark CLI":

> **Countermark for Fabric**
>
> Countermark for Fabric runs in your own Fabric tenant. Each run reads
> your data agents and sources as the person who starts it, and writes its
> results only to cm_lakehouse in your workspace. We hold no customer
> Fabric data: no questions, answers, tables, query results or reports
> come to us.
>
> To manage your plan, our licence service holds business data only: your
> organization's tenant ID, your plan, check counts, the versions of
> Countermark for Fabric and its engine, the contact emails you give us,
> support tickets, and an audit log of changes to your plan. [How long each
> is kept, and where it is stored, for the owner to fill in.]

### 2. Partner applications and shared scores: done

The owner approved this section, with retention periods. It is on /privacy
as the "Partners" section, word for word:

> When a Microsoft partner applies, we keep the details from the
> application: the company's name, Microsoft Partner ID and tenant ID, and
> the contact's name and email. When a partner's client chooses to share
> scores, we hold each shared run's score, pass mark and time, and the
> Agent check's name, so the partner can see them. We keep partner
> application details for 2 years after our last contact, or delete them
> sooner if you ask. We keep shared scores while sharing is on, and delete
> them 90 days after sharing is turned off or the subscription ends.

### 3. Support tickets

**Current text:** none about support.

**What seems missing:** that a ticket from the Support dialog, or an email
to support@countermark.sh, is kept, with its diagnostic bundle (versions
and error codes only), and for how long.

**Suggested wording, for the owner's review:**

> When you open a support ticket, we keep what you send: the subject, what
> happened, the address to reply to, and the diagnostic bundle, which holds
> versions and error codes only. [Retention period, for the owner to fill
> in.]

### 4. "We don't run ads or sell anything."

**Current text:** "countermark.sh sets no cookies and loads no third-party
scripts, fonts or images. Every file comes from this site, except the demo
videos. We don't run ads or sell anything."

**What seems doubtful:** with paid plans for Countermark for Fabric, "sell
anything" may read as untrue. It may mean "we don't sell your data".

**Suggested wording, for the owner's review:** "We don't run ads, and we
don't sell data about you."

### 5. "Who we are"

**Current text:** "Countermark and countermark.sh are run by Izusoft
Technologies Limited. For any question about privacy, email
privacy@countermark.sh."

**What seems missing:** for a paid product, the company's registered
address and country may be expected here.

**Suggested wording, for the owner's review:** "Countermark and
countermark.sh are run by Izusoft Technologies Limited, [registered
address]. For any question about privacy, email privacy@countermark.sh."

## /terms

**Current text:** "The terms of use for Countermark for Fabric are being
written, and will be published on this page." and "Countermark for Fabric
is in development. Its terms of use will appear here before anyone can
install it."

**What seems missing:** the terms themselves. They should cover at least:
the plans and their prices, extra checks, the 7-day trial (once per
organization) and read-only from day 8, support and response times, that
customer Fabric data stays in the customer's tenant, what the licence
service holds, and how the terms relate to the Microsoft Marketplace
listing.

**Suggested wording, for the owner's review:** until the terms are
published, one more sentence under "Countermark for Fabric":

> Countermark for Fabric runs in your own Fabric tenant, and we hold none
> of your Fabric data. Our licence service holds only the business data
> needed for your plan, listed in the [privacy policy](/privacy).

## /license

**Current text:** "Countermark for Fabric is in development. Its licence
terms will appear here, and with its Microsoft Marketplace listing, before
anyone can install it."

**What seems missing:** nothing yet, while it is in development. "Licence"
here means the legal licence, not our signed record of a plan, so the
glossary rule ("plan" in customer copy) doesn't apply. Left as it is.

## Values to confirm

These are on the site now, each from one data value, and need the owner's
yes or a change.

| Value | On the site | Where it's set | Status |
|---|---|---|---|
| Support address | support@countermark.sh | `email.support` in `src/site.config.ts` | Check that ImprovMX forwards it |
| Marketplace link | Not shown | `marketplaceUrl` in `src/data/fabric.ts` | Empty until the listing is live |

## Preview site: claims checked against the product

Every claim on /fabric, /partners, /sla, /fabric/attestation and the
Countermark for Fabric docs was checked against fabric-workload `main`
(d8bbc04) and console-api `license-service` (716ad0b; its `main` is
behind). These are the ones that aren't exactly true, or that we couldn't
confirm. Where the site's wording was changed to stay true, it says so.

### Not exactly true

1. **"Most popular" on the Business plan.** The owner asked for it, and
   it's on /fabric. No plan has sold yet, so nothing backs it. Consider
   "Recommended" or "Best for most teams" until there are sales.
2. **"A paid tenant is never locked out by our outage"** (console-api
   docs/architecture.md). The item says, after 7 days without reaching our
   service: "Paid features are paused until we can reach Countermark
   again: schedules are paused, not deleted. Hand runs still work." /sla
   and the docs say exactly that. **The attestation's Business Continuity
   answer** ("after that the notice stays and runs still work") is shown
   word for word on /fabric/attestation and needs the same fix in
   fabric-workload docs/fabric/attestation.md.
3. **"Our service never holds item names"** (console-api
   docs/architecture.md). Alert emails carry the check's name
   (`checkLabel`, the item's display name) through our service and Resend,
   and shared scores carry its label. /fabric and the docs now say alert
   emails carry the check's name and score. **The attestation's One Lake
   answer** doesn't mention the check name in alert emails; neither does
   /privacy.
4. **"Questions, answers and data never come to us."** True for what the
   item and runner send. A support ticket is free text the person writes,
   so it can hold anything they paste. The site says "support tickets you
   write"; the earlier suggestion for /privacy (section 3 above) says the
   diagnostic bundle is "versions and error codes only", but the bundle
   also holds the plan: workload version, engine expected, engine in
   cm_env, runner build, plan and error codes.
5. **Alerts after any run.** The item has no call to send alerts; the
   runner sends them after scheduled runs only (runner/README.md). The
   alert setting "Sent after a run scores under your pass mark" reads as
   any run. /fabric and the docs now say "scheduled run".
6. **"We hold it and check with you"** for extra checks that jump. The
   glossary says held until we approve them in the console, with no
   contact promised. The site now says "we hold it and review it before
   anything is billed".
7. **Alert email addresses.** The attestation says the service keeps the
   addresses a customer enters. The code keeps alert and unsubscribe
   records by hash (`putAlertAddress({ hash, ... })`); architecture.md
   says a confirmed address is added to the tenant's confirmed list. One
   of the two is out of date.

### Couldn't confirm

8. **Installing from the Workload Hub.** Countermark for Fabric isn't
   listed yet, so the install page says so and describes the steps once it
   is. The tenant setting it names ("Users can see and work with
   additional workloads not validated by Microsoft") is from Microsoft's
   publishing overview; whether it still applies once the workload is
   listed as Preview isn't clear from Microsoft's docs.
9. **What counts as a check: "used in the last 30 days".** The code counts
   fingerprints seen in the item's daily check-in over the past 30 days.
   "Used" is our plain reading of "seen".
10. **Activation after buying.** The buying page says Marketplace sends the
    buyer to account.countermark.sh to sign in and activate. That's from
    the account site's test screens (account-activate-*); the Marketplace
    offer isn't live, so the real flow hasn't run end to end.
11. **The partner's logo on sign-off reports.** The partner portal says
    so, and the item's licence type has `partner.logoUrl`; we didn't find
    the sign-off report code that draws it.
12. **Teams alerts while our service is down.** The runner posts Teams
    cards straight to the webhook, but reads the licence first and skips
    calls it knows can't work (an expired licence). /sla says Teams alerts
    still go while we're unreachable, which holds within the 7 days.

### Screens

13. **Item screens** are the fabric-workload layout test screens (artifact
    layout-screens 17757434328, run 51560247478), with example data, in a
    stand-in Fabric frame. The site crops them to the item editor, so the
    frame and the board label don't show.
14. **Partner portal and the client's approval page** are console test
    screens (artifact web-screens-account 17742231796, run 51521501175),
    and say "Example data" on screen.
15. **One real Fabric screen**: the sign-off dialog in a real tenant, with
    the Power BI report banner (fabric-workload brand/source/screens/
    signoff.png). Light only, so it shows in light in both themes.
16. **No real screen of the Power BI report itself, or of a finished
    sign-off report**, exists in either repo (S45 and S56 are design boards
    or not in the screens artifact). None is shown, and nothing is drawn in
    their place.
17. **Board S36 (Schedule and alerts) isn't used**: in every width the
    "Runs as" note overlaps the "Tell me when" heading. That's a layout
    bug in the item, for fabric-workload.

### /fabric/attestation: what differs from Microsoft's words

Section III is shown as in fabric-workload docs/fabric/attestation.md,
with these changes:

- Microsoft's Public APIs statement uses "seamless", which our copy never
  uses. It's summarised, with a link to Microsoft's page.
- Microsoft's Business Continuity statement says "comprehensive". The
  word is left out.
- "Only essential HTTP-only cookies are used by the Workload" trips the
  site's check for claims ("used by"). It reads "the Workload uses only
  essential HTTP-only cookies".
- The live site table's "Microsoft placeholder" column is left out, and
  the empty phone number reads "None".
- "Owner to fill" reads "To be completed": release date, the production
  app's endpoint and tenant ID, the Azure region (twice; console-api says
  UK South), and a written BCDR plan.
- The answers name files in our private repositories
  (requirements-matrix.md, drift-fixes.md, Workload/e2e/layout.spec.ts),
  which customers can't open.

### Legal set

Drafts for review are in docs/legal/: Countermark for Fabric terms written
as an amendment to Microsoft's Standard Contract, a data processing
agreement, a subprocessor list and a note on cookies. None is on the site.

- **Hosting today:** the site is on Azure Static Web Apps (West Europe),
  DNS on Vercel, page views through PostHog (US). The licence service and
  the account and console sites are on Azure, UK South. Email goes out
  through Resend and comes in through ImprovMX.
- **Subprocessors:** the brief listed Microsoft Azure, Resend, Vercel (DNS)
  and GitHub. The list adds PostHog and ImprovMX, which handle personal
  data, and the mailbox ImprovMX forwards to (to be completed).
- **Cookies:** nothing we run sets a cookie, so there's no cookie notice.
  docs/legal/cookies.md says what was checked.
- **/sla** is a draft: no availability target and no credits until the
  infrastructure proposal is agreed. None was found in either repo.
