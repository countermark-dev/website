# countermark.sh

The Countermark website: the landing page, docs, blog, changelog and the install scripts.

Built with Astro and Starlight. The output is static HTML: no cookies, no analytics, no third-party scripts or fonts. Every page works without JavaScript.

## Run it

```sh
npm ci
npm run dev       # http://localhost:4321
npm run build     # writes dist/
```

## Where things live

- `src/pages/`: the landing page and the other site pages. `/install`, `/install.sh` and `/install.ps1` serve the install scripts; the install page is `/download`.
- `src/content/docs/docs/`: the docs, served at `/docs/...`. The sidebar is in `src/docs-sidebar.mjs`.
- `src/content/blog/`: blog posts. A post dated in the future is a draft: it builds, but isn't listed and asks search engines not to index it.
- `src/site.config.ts`: the product name, the person, the company and the copyright line, in one place.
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
- `node scripts/check-pages.mjs`: every page in Chrome. No axe problems, nothing scrolls sideways at 390 or 1400 pixels, every image has alt text, every Tab stop shows a focus ring, no cookies, nothing loaded from another site, and the page still works without JavaScript. Set `CHROME_PATH` if Chrome isn't in the usual place.
- `npx lhci autorun`: Lighthouse scores of 95 or more for performance, accessibility, best practices and SEO, on the landing page, `/download`, `/docs/quickstart` and `/example-report`.
- lychee: every link, inside the site and out (see `lychee.toml` for what's skipped and why).
- The reference drift check described above.

Run the first three after `npm run build`.

## Secrets

Turn on the pre-commit secret check once per clone:

```sh
git config core.hooksPath .githooks
```
