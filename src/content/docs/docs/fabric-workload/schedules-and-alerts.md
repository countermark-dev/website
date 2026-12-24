---
title: Schedules and alerts
description: Run an Agent check every day or week, and get an email or a Teams message when a scheduled run fails or the score falls below your pass mark.
kind: how-to
---

A schedule runs an Agent check by itself. An alert is an email or Teams message about a run that failed or a score that dropped. Both are in the Team plan and up, and in the trial.

## Set a schedule

1. In the ribbon, open **Schedule and alerts**.
2. Pick **Every day at** a time, **Every week on** a day and time, or **Only when someone presses Run**.
3. Pick the time zone. The dialog shows the next run.
4. Choose **Save schedule**.

Fabric runs a scheduled check as the person who saved the schedule. If that person loses access to the agent, the model or the workspace, scheduled runs fail and show as Failed in the Monitoring hub. Save the schedule again as someone with access.

## Choose when to be told

Alerts are sent after scheduled runs.

- **The score falls below the pass mark.**
- **A scheduled run doesn't finish**, so a check that didn't happen never looks like a pass.
- **Anything new fails, even above the pass mark**, so a small slip shows before it adds up.

## Email

Add up to 10 addresses, separated by commas. The first alert to a new address sends a confirmation email instead; alerts start once that address is confirmed. The link works for 7 days.

Each alert email says why it was sent and has a link to stop alert emails for that address. Someone who stops stays off until a person adds them back in the check's settings. An organization gets at most 50 alert emails a day.

An alert email carries the check's name, the score, the score before, the pass mark and a link to the run. Questions and answers stay in your workspace.

## Teams

Turn on Teams and paste the channel's incoming webhook URL. The Teams card goes from your workspace straight to that channel, never through Countermark's service.
