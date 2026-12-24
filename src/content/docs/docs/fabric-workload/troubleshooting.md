---
title: Troubleshooting Countermark for Fabric
description: What the messages in a Countermark for Fabric Agent check mean and what to do about each, from a paused capacity to a missing runner notebook.
kind: reference
---

Each message in the item names the problem and the next step. These are the common ones.

## Your Fabric capacity is paused, so checks can't run

Ask your capacity admin to resume the capacity, then choose **Check again**.

## This workspace isn't on a Fabric capacity

Agent checks need a Fabric capacity (an F capacity or a Fabric trial). Fabric workloads don't run in Power BI Pro workspaces. Move the workspace to a Fabric capacity, or set up Countermark in another workspace.

## You can't add items to this workspace

Setup needs Contributor, Member or Admin on the workspace. Ask a workspace admin to open the item once, or to make you a Contributor.

## You can't read the model yet

Testing an agent over a semantic model needs Build on the model. Ask the model's owner for Build permission; it's read only. See [Permissions per source](/docs/fabric-workload/permissions/).

## You can't open the agent

Ask the agent's owner to share it with you, or pick another agent.

## The runner notebook is missing, or the engine is missing

Someone deleted cm_runner or cm_env. Choose **Recreate it**. Your results and settings are safe in cm_lakehouse.

## The results store is missing

Someone deleted cm_lakehouse, so past results are gone. **Recreate it** starts an empty one; your settings in the item are kept.

## The Countermark engine needs an update

A newer version of the item needs a newer engine in cm_env. Choose **Update engine**. It rebuilds and publishes cm_env, which takes about 5 minutes. Runs wait until it's done, and your results and settings are kept.

## This workspace blocks outbound internet

Use the Countermark environment, cm_env: it carries the engine, so no download is needed. Choose **Create environment**.

## The last run failed

Choose **Open log** to see why, then **Run again**. Scheduled runs that fail also show as Failed in the Monitoring hub.

## Scheduled runs fail

Fabric runs a scheduled check as the person who saved the schedule. If that person lost access to the agent, the model or the workspace, save the schedule again as someone with access.

## We couldn't check your plan

The item keeps a signed copy of your plan for 7 days, so it keeps working when it can't reach Countermark. After 7 days, runs stop, scheduled and started by hand. Schedules are paused, not deleted, and start again when it can reach us. Your results and run history stay readable. Choose **Try again**. How Countermark's service is backed up and recovered: [Continuity and recovery](/fabric/continuity).

## Fabric is busy, or took too long to answer

Wait a minute and try again. If it keeps happening, the capacity may be overloaded.

## Still stuck

Open the item's **Support** button to send a ticket. It adds the versions and error codes you saw, which you can read and change before sending. Or email [support@countermark.sh](mailto:support@countermark.sh).
