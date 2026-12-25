# Writing the Countermark docs

For everyone working on the docs rework (branch `docs-rework`). The plan is internal `docs/countermark-docs-and-site-brief.md`: read it first, all of it. This file adds the house mechanics. Don't redesign the plan.

## Where things are

- Pages: `src/content/docs/docs/<slug>.md` (or `.mdx` when you import a component). The menu is `src/docs-sidebar.mjs`, and it already lists every page of the brief's sitemap with its slug. Placeholder pages ("Placeholder.") exist for every new slug: replace them, keep the slug.
- Release stages and limitations: only `src/data/platforms.json`. Never type a stage or a limitation into a page. A platform page sets `platform: <id>` in its frontmatter and the stage pill, the limitations line and "Written for Countermark 0.2.x" appear under the title by themselves. To show stages elsewhere, use `src/components/stage/Stage.astro` or `StageTable.astro`.
- Current version: `src/data/release.json`. Install commands: `src/data/install.ts`. CLI facts (commands, flags, config keys, exit codes, causes, messages): `src/data/cli/reference.json`, written by the CLI's `tools/siteref`.
- `scripts/check-copy.mjs` (banned words, em dashes), `scripts/check-site.mjs`, `scripts/check-placeholders.mjs`, `scripts/check-facts.mjs` (shared facts come from `src/data/facts.ts`; in Markdown write `{{facts.some.key}}`), `scripts/check-stages.mjs` and `scripts/check-snippets.mjs <countermark binary>` (every command and flag on the site exists in the CLI) must pass.

## Frontmatter

```yaml
---
title: Add Countermark to GitHub Actions     # sentence case; guides are tasks
description: One sentence: what the reader gets from this page. Unique across the site.
kind: how-to            # tutorial | how-to | reference | explanation
platform: fabric        # platform pages only: an id from platforms.json
---
```

## Templates (brief section 8, in order, as H2 headings)

- **Platform page (8.1):** intro "What you can test" (two sentences, no heading needed) · `## Prerequisites` (licences, roles, permissions, tenant settings, cost: becomes a box automatically) · `## Set up` · `## Run your first test` · `## Sign-in options` (table: Method, When to use it, Setup) · `## CI setup` · `## Permissions` (table: Permission, Why Countermark needs it, Read-only?) · `## Cost` (measured figures with the date measured) · `## Limitations` · `## Troubleshooting` (Symptom, Cause, Fix) · `## Related pages`.
- **How-to guide (8.2):** one line "At the end, you'll have ..." · `## Before you start` (prerequisites, time needed, cost if any: becomes a box) · `## Steps` with numbered `### 1. ...` steps, each: what and why in one line, the command or file, the expected result · `## Check it worked` · `## Undo or clean up` · `## Troubleshooting` · `## Next steps`.
- **Command page (8.3):** see the brief; flags table columns exactly **Flag**, **What it does**, **When to use it**, **Example**, defaults in the Flag column, platform flags under a subheading per platform.
- **Concept page (8.4):** plain explanation · one diagram or example · `## Why it matters` · `## Related pages`. No step lists.
- **Troubleshooting entry (8.5):** `### "<what the reader sees, quoted>"` · Cause · Fix (steps) · How to confirm it's fixed.

Every page ends with `## Next steps` (guides and tutorials) or `## Related pages` (others), as bullets: `- [Title](/docs/slug): what you'll do there.`

## Callouts (Microsoft Learn names)

```md
:::note
Plain extra information.
:::
:::tip
A shortcut.
:::
:::caution[Important]
Something the reader must know to succeed.
:::
:::danger[Warning]
Before anything that costs money, needs admin rights, or can't be undone.
:::
```

Put a Warning before every step that costs money or needs admin rights.

## Code

- Shell blocks: ` ```sh ` with the command alone (no `$`). Show expected output in a separate ` ```text ` block right after, introduced by "You'll see something like:" when it's trimmed. Real output only: run `countermark demo` and the real commands with a CLI binary, or copy from `src/data/cli/demo-full.json`, `src/data/cli/screens/`, the existing pages, or the live-test records in the internal repo (`testing/fabric-live-test`, `testing/databricks-live-test/README.md`, `reports/`). Never invent output, numbers, IDs or hosts. Placeholder hosts use the existing patterns, like `https://adb-1234567890123456.7.azuredatabricks.net`.
- Copy buttons are added to code blocks by the site.

## Docs screenshots

- Every product screen in the docs is a `<ProductScreen id>` from `src/data/docs-screens.json`, cut from a CI screen harness run in fabric-workload or console. The manifest has each image's run, commit, crop box and callouts. `scripts/check-docs-screens.mjs` fails the build for any other image.
- They're refreshed by hand at each release. There's no scheduled job. With the GitHub CLI signed in to read both private repositories:
  1. Run `node scripts/sync-docs-screens.mjs`. It takes the latest successful main run of each harness.
  2. Run `node scripts/check-docs-screens.mjs`.
  3. Look at every changed image in `src/assets/docs`, light and dark. Check each callout still sits on its control and the screen shows only example data.
  4. Open a pull request with the images and the manifest.

## Words (brief sections 3.2 and 9)

- "you", active voice, present tense, sentence-case headings, one idea per sentence, short paragraphs, lists only for steps and options. Lead with what the reader wants to do.
- Glossary words only: agent, source of truth, test, phrasing, run, score, right every time, flip rate, cause, gate, report. "sign in" (not log in), "service principal", "semantic model" (not dataset), "release stage" (not status). Product names exactly: Microsoft Fabric, Power BI, Azure Databricks, Databricks Genie, Snowflake Cortex Analyst, Snowflake Cortex Agents, Microsoft Foundry, dbt, GitHub Actions, Azure DevOps.
- No em dashes. None of: powerful, robust, cutting-edge, seamless, delve, leverage, unlock, elevate, comprehensive, transformative, groundbreaking, game-changing, revolutionary, state-of-the-art. No invented numbers, customers, quotes or features. Only what works today; say plainly what doesn't.
- No "see above" or "see below": link to the heading.
- Measured costs (keep the dates): Fabric data agent answers about $0.05 each (F2, East US, December 13 and 14, 2026: about 300 answers, $15.46 of Copilot and AI capacity usage). Databricks Genie: about 0.7 DBU a user question, free through January 31, 2027; about 0.5 DBU a service principal question, about $0.036 an answer at the $0.07 a DBU list price (December 14 and 15, 2026), plus warehouse time.

## Keep what's right

The current pages hold checked facts (permissions, limits, sign-in methods, config keys). Move them into the new templates; don't drop facts unless they're wrong. When a fact moves, link to its new home.

## Working in parallel

- Work in your own git worktree on your own branch from `docs-rework` (for example `docs-rework-guides-a`). Only touch the files your task lists. If you need a change to a shared file (`src/docs-sidebar.mjs`, `src/data/*`, `src/styles/*`, `src/components/*`, `astro.config.mjs`, scripts), don't make it: say so in your report.
- For node_modules, link the main checkout's folder instead of installing: from your worktree, `cmd //c mklink /J node_modules ..\website\node_modules` (Git Bash). The disk is nearly full.
- Commit with `git commit -s` as Abdulrafiu Izuafa <108173781+Ramseyxlil@users.noreply.github.com> (set the GIT_AUTHOR_* and GIT_COMMITTER_* variables). Small, one-line, plain-English messages. Never mention AI or add Co-Authored-By lines. Push your branch. Don't open pull requests and don't merge.
