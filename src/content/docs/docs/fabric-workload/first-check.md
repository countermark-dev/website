---
title: Run your first check
description: Set up an Agent check in Fabric, pick the data agent, confirm the trusted definitions, choose the questions and pass mark, run it and read the score.
kind: tutorial
---

This takes about 15 minutes, most of it waiting for the first run. You need [the workload added](/docs/fabric-workload/install/) and an Agent check item open in a workspace of its own.

## 1. Set up the workspace

The first time you open an Agent check in a workspace, it shows **Set up Countermark in** and the workspace name. Choose **Set up**. It adds three items to the workspace and changes nothing else:

- **cm_lakehouse**, where questions, answers, results and history are kept;
- **cm_runner**, the notebook that runs each check;
- **cm_env**, the environment that holds the Countermark engine, so runs need no downloads.

Setup takes about a minute. You can leave the page; it carries on and picks up where it left off.

## 2. Pick the agent

Choose the data agent to test. Countermark reads which sources it uses. If you can ask the agent but can't test it, the item says what to ask for. See [Permissions per source](/docs/fabric-workload/permissions/).

## 3. Find and confirm measures

Countermark finds the measures your agent answers about and lists them on the **Measures** page, like "5 of 8 will be tested". Each row says where the definition comes from and how sure Countermark is. Confirm the ones you agree with, and choose a reading or write a formula where a row asks for it. See [Trusted definitions](/docs/fabric-workload/trusted-definitions/).

## 4. Choose the questions and pass mark

On the **Questions** page, pick the kinds of question (totals, split by, top N, compare periods, reworded), how many times to ask each, and the pass mark: a score at least this high, and the same answer every time on at least this share of questions. The page shows example questions and roughly how long a run takes.

## 5. Run it

Choose **Run** in the ribbon. The item shows the progress, and the run is also in the Fabric Monitoring hub. A run uses your capacity, as you, and you can stop it at any time.

## 6. Read the score

The **Overview** shows the score from 0 to 100 and whether it's above your pass mark. The score is passed ÷ (passed + failed). Answers with no clear number, and questions that got two different readings, are shown but not counted.

Below the score: the share passed for each measure, and the answers that need a look, with what the agent said, the right answer and why it differs. **Runs** keeps every run, so you can follow the score over time and compare two runs.

Next: [schedule it and turn on alerts](/docs/fabric-workload/schedules-and-alerts/).
