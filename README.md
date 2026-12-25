# countermark.sh

The Countermark website: the landing page, docs, changelog and the install scripts.

Built with Astro and Starlight. The output is static HTML: no cookies, no analytics, no third-party scripts or fonts. Every page works without JavaScript.

Hosted on Azure Static Web Apps (Free plan, `countermark-site` in `rg-countermark`). Pushes to `main` deploy after every check passes. A pull request from this repo gets a preview; it's removed when the pull request closes.

## Run it

```sh
npm ci
npm run dev       # http://localhost:4321
npm run build     # writes dist/
```

## Where things live

- `src/plugins/swa-config.mjs`: writes `dist/staticwebapp.config.json` after the build: the 404 page, `/install` serving the script as text, cache headers and security headers. The Content-Security-Policy allows the site's own scripts and a hash of each inline one, nothing else.
- `src/pages/`: the landing page and the other site pages. `/install`, `/install.sh` and `/install.ps1` serve the install scripts; the install page is `/download`.
- `src/content/docs/docs/`: the docs, served at `/docs/...`. The sidebar is in `src/docs-sidebar.mjs`.
- `src/site.config.ts`: the product name, the person, the company and the copyright line, in one place. Two switches live there too:
  - `copyrightHolder`: who the footer's copyright names. Change it by hand when the company is registered.
  - `indexing`: off until launch. While it's off, every page has `noindex`, every response has `X-Robots-Tag: noindex`, and `robots.txt` disallows everything. Don't turn it on without Abdulrafiu's say-so.
- `src/data/cli/`: facts copied from the CLI. Don't edit these by hand (see below).
- `src/data/example-report.html`: the example report, from a live run.

## Facts from the CLI

The reference pages (commands, flags, config keys, exit codes, failure causes, error messages, usage data), the landing page's numbers and the install scripts all come from the CLI's code. To refresh them, with the CLI repo next to this one:

```sh
cd ../countermark
go run ./tools/siteref -out ../website/src/data/cli
```

CI runs the same tool against the CLI's main branch and fails if the copy here is out of date.

## The example report

`/example-report` is a real `countermark run` report. To replace it, run the CLI against an agent, then:

```sh
node scripts/example-report.mjs path/to/countermark-report.html
```

The script removes the project endpoint and fails if any Azure host, ID, email or subscription path is left.

## Checks

CI runs these on Linux for every pull request that touches the site:

- `node scripts/check-copy.mjs`: no em dashes and none of the words we don't use, in pages and docs.
- `node scripts/check-site.mjs`: what a stranger would trip over. Notes to ourselves, claims about customers or a team, the public preview note on every preview platform page, links to private repos before launch, email links to anything but our four addresses, IDs, Azure names, local paths, tokens and source maps, and the title, description, canonical URL, share tags and icons of every page.
- `node scripts/check-placeholders.mjs`: no unfinished copy on any page (the words it looks for are listed at the top of the script), in the text, alt, title and aria-label attributes and the description. A real use of one of those words goes in `scripts/placeholder-exceptions.json` with the page, the exact phrase and the reason.
- `node scripts/check-facts.mjs`: prices, plan limits, reply times, regions, the 7 days without the licence service, what an alert email carries, the availability target and the status page are written once, in `src/data/facts.ts`. Pages import them; Markdown docs write `{{facts.some.key}}`. `/facts.json` publishes the same values for the other repos. Add `--source-only` to run it without a build.
- `node scripts/check-snippets.mjs <countermark binary>`: every `countermark` command on the site run with `--help`, every flag and config key in the prose, every `countermark.yaml` snippet against the CLI's schema, and the demo output and test file example against a real run.
- `node scripts/check-pages.mjs`: every page in Chromium, Firefox and WebKit at 320, 390, 768 and 1400 pixels: no sideways scroll, no text cut off, no script errors. In Chromium also axe in light and dark, 200% and 400% zoom, reduced motion, no JavaScript, focus rings, no cookies or outside requests, and the page weights (the landing page's budget is in `page-budget.json`). Then five visitor journeys by keyboard in each browser, the skip link and Escape on the menus. Needs `npx playwright-core install firefox webkit`, and `CHROME_PATH` if Chrome isn't in the usual place.
- `npx lhci autorun --config=lighthouserc.cjs`: Lighthouse scores of 95 or more for performance, accessibility, best practices and SEO, on the landing page, `/download`, `/docs/quickstart` and `/example-report`.
- lychee: every link, inside the site and out (see `lychee.toml` for what's skipped and why).
- The reference drift check described above.

Run them after `npm run build`. `check-pages` serves the pages with the real headers, so a script the CSP would block fails it.

After each deploy, CI checks the deployed site:

- `node scripts/check-live.mjs <url> <folder>`: security and cache headers, `/install`, `/install.sh` and `/install.ps1` byte for byte against the CLI repo's scripts and served as text, `noindex` on every page while indexing is off, the 404 page, HTTP going to HTTPS and www to the bare domain, the redirects for likely addresses, the blog's old addresses giving a 404, and the sitemap, manifest and icons.
- Lighthouse again, against the live address (`LIVE_URL=<url> npx lhci autorun --config=lighthouserc.cjs`).

Every Monday, `up.yml` checks the site answers and its certificate has more than 21 days left (`node scripts/check-up.mjs <url>`).

## Secrets

Turn on the pre-commit secret check once per clone:

```sh
git config core.hooksPath .githooks
```
