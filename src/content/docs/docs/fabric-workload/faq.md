---
title: Countermark for Fabric FAQ
description: Short answers about Countermark for Fabric, from the trial and what counts as a check to data, permissions, billing and partners.
kind: reference
---

## Does my data leave my organization?

No. Every run happens on your capacity, in your workspace, as you. Questions, answers and results are written only to cm_lakehouse. What reaches Countermark's service: {{facts.reachesUs}} Alert emails carry {{facts.alerts.short}}. See [Privacy](/privacy).

## Where does Countermark's service run?

On Azure. {{facts.regions.sentence}} Your questions, answers and results aren't there: they stay in your OneLake. See [Privacy](/privacy#fabric).

## What if Countermark's service is down?

{{facts.offline.cache}} {{facts.offline.after}} Backups, restore tests and recovery targets are on [Continuity and recovery](/fabric/continuity).

## What if a partner manages our plan?

If you turn on sharing, each run's score, pass mark, time and the check's name go to that partner. Stop sharing on account.countermark.sh at any time; shared scores are deleted 90 days later.

## Does Countermark change our data or agents?

No. It reads your data and agents, and writes only to the items it adds to its own workspace.

## How does the trial work?

7 days of Team, once per organization, with no payment details. From day 8 with no plan, your organization is read-only. See [The 7-day trial](/docs/fabric-workload/trial/).

## What counts as a check?

Each Agent check that isn't archived and has been used in the last 30 days.

## Why a workspace of its own?

Fabric can't turn on outbound access protection in a workspace that holds a partner workload's items. A separate workspace keeps that protection on your data's workspaces.

## Which sources does it support?

Fabric data agents over semantic models, lakehouses, warehouses and KQL databases.

## Does it use our capacity?

Yes. Each run is a Fabric notebook job on the workspace's capacity, listed in the Monitoring hub.

## How is it billed?

Through Microsoft Marketplace, once the Marketplace offer is published. See [Buying and billing](/docs/fabric-workload/buying/).

## Can a partner run it for clients?

Yes, on the Partner plan. See [Partners](/docs/fabric-workload/partners/).
