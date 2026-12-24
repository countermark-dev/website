---
title: Permissions per source
description: What you need on each data agent source to ask the agent and to test it, the Microsoft Entra permissions the item asks for, and why Countermark wants its own workspace.
kind: reference
---

Countermark runs every check as you: the person who starts the run, or who saved the schedule. Your data never leaves your organization.

## Use a workspace of its own

Set up Countermark in a workspace of its own, apart from the workspaces that hold your agents and data. Fabric can't turn on outbound access protection in a workspace that holds a partner workload's items, so keeping Countermark apart lets you keep that protection on your data's workspaces. A check reads agents, semantic models, lakehouses, warehouses and KQL databases in your other workspaces, and writes its results only to cm_lakehouse in the Countermark workspace.

## What you need on each source

To test an agent, you need what the agent needs, and on a semantic model, Build as well.

| Source | To ask the agent | To test it | Why |
| --- | --- | --- | --- |
| Data agent | Read on the data agent | The same | Countermark asks the agent your questions as you. With write access to the agent, it can also read the agent's example queries and find its semantic model by itself. |
| Semantic model | Read | Read and Build | Countermark runs its own read-only DAX to work out the right answers, and Power BI needs Build for that. Your Fabric admin must also leave the tenant setting "Dataset Execute Queries REST API" on. |
| Lakehouse | ReadData on its tables (Read all with the SQL analytics endpoint) | The same | Countermark queries the tables as you, through the SQL analytics endpoint, as the agent does. |
| Warehouse | ReadData (db_datareader) | The same | As for a lakehouse. |
| KQL database | Viewer on the database | The same | Countermark queries the database as you, as the agent does. |

When you can ask the agent but not test it, the item says so and names what to ask the owner for, like "Ask the model owner for Build permission on Sales Sample. It's read only."

Optional, for better suggestions:

- **Contributor on a lakehouse or warehouse's workspace** lets Countermark read query insights, the queries people ran in the last 30 days, as evidence for the measures it suggests.
- **Write access to the data agent** lets Countermark read the agent's own example queries. An example that works out a measure becomes that measure's definition, labelled "From your agent's examples".

## What the item asks Microsoft Entra for

All are delegated: the item acts as the person signed in, never as itself.

| Permission | API | Why |
| --- | --- | --- |
| Workspace.Read.All | Fabric | Lists your workspaces and the agents, models and data in them. |
| Capacity.Read.All | Fabric | Reads whether the workspace's capacity is a Fabric capacity, and whether it's running. |
| Item.ReadWrite.All | Fabric | Sets up cm_lakehouse, cm_runner and cm_env in the Countermark workspace, and reads a data agent's definition, which Fabric asks a write permission for even to read. Countermark never changes your data or agents. |
| Item.Execute.All | Fabric | Starts cm_runner, the notebook that runs each check, and stops it when you cancel a run. |
| Dataset.Read.All | Power BI | Runs read-only DAX on semantic models. |
| user_impersonation | Azure Storage (OneLake) | Reads and writes the results in cm_lakehouse. |
| License.ReadWrite | Countermark for Fabric's own app | Calls Countermark's licence service at api.countermark.sh, and nothing else: your plan, the trial and alert settings, a daily check-in with versions and counts, support tickets, and, only if you turn it on, scores shared with your partner. It gives no access to your data. |
