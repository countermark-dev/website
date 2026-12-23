# Legal flags

A check of /partners, /privacy and /terms (and /license, which sits with
them) against what Countermark for Fabric needs them to cover:

- the Fabric workload, Countermark for Fabric;
- the licence service, which holds business data only: tenant ID, plan,
  check counts, versions, contact emails, tickets and audit log;
- that we hold no customer Fabric data.

No legal wording was changed. The only change on these pages is a glossary
term: the company name is now "Izusoft Technologies Limited" (in
`src/site.config.ts`), so /privacy reads "run by Izusoft Technologies
Limited", and the footer reads "© 2026 Izusoft Technologies Limited" and
"Countermark is a trademark of Izusoft Technologies Limited".

Every suggested wording below is for the owner's review. None of it is on
the site.

## /partners

**Current text:** none. There is no /partners page: no
`src/pages/partners.astro`, no redirect, and countermark.sh/partners gives
the 404 page.

**What seems missing:** a page for Microsoft partners on the Partner plan:
what the plan is, who the customer is (the partner, or each client), what
we hold about a partner and its clients, and who gets support.

**Suggested wording, for the owner's review:**

> Countermark for Fabric has a Partner plan for Microsoft partners who
> test data agents for their clients. It costs $99 per client tenant per
> month, with 5 checks per client. Each client's Agent checks run in that
> client's own Fabric tenant, and their Fabric data never leaves it. For
> each client we hold the same business data as for any organization: the
> tenant ID, the plan, check counts, versions, contact emails, support
> tickets and an audit log. Support is for the partner, who supports their
> clients.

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

### 2. Support tickets

**Current text:** none about support.

**What seems missing:** that a ticket from the Support dialog, or an email
to support@countermark.sh, is kept, with its diagnostic bundle (versions
and error codes only), and for how long.

**Suggested wording, for the owner's review:**

> When you open a support ticket, we keep what you send: the subject, what
> happened, the address to reply to, and the diagnostic bundle, which holds
> versions and error codes only. [Retention period, for the owner to fill
> in.]

### 3. "We don't run ads or sell anything."

**Current text:** "countermark.sh sets no cookies and loads no third-party
scripts, fonts or images. Every file comes from this site, except the demo
videos. We don't run ads or sell anything."

**What seems doubtful:** with paid plans for Countermark for Fabric, "sell
anything" may read as untrue. It may mean "we don't sell your data".

**Suggested wording, for the owner's review:** "We don't run ads, and we
don't sell data about you."

### 4. "Who we are"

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
| Team response time | "Email support, with a reply within 2 business days" | `src/data/support.ts` | Proposal, not confirmed |
| Business response time | "A reply within one business day" | `src/data/support.ts` | Set by the owner (glossary) |
| Partner response time | "A reply within one business day, for the partner" | `src/data/support.ts` | Proposal, not confirmed |
| Enterprise response time | "As agreed in the contract" | `src/data/support.ts` | Proposal, not confirmed |
| Support address | support@countermark.sh | `email.support` in `src/site.config.ts` | Check that ImprovMX forwards it |
| Marketplace link | Not shown | `marketplaceUrl` in `src/data/fabric.ts` | Empty until the listing is live |
