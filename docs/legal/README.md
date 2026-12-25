# Legal pages

The Countermark for Fabric legal set is published on the site. The pages
are the only copy: there are no drafts in this folder.

| Page | Source | What it is |
|---|---|---|
| https://countermark.sh/terms | src/pages/terms.astro | The CLI's terms, and the Countermark for Fabric terms: the intro, the universal amendment and the Product Terms (anchor `#fabric`) |
| https://countermark.sh/dpa | src/pages/dpa.astro | Data processing terms for Countermark for Fabric |
| https://countermark.sh/subprocessors | src/pages/subprocessors.astro | Who processes personal data for us, what for and where |
| cookies.md (this folder) | | Why there's no cookie notice: what we checked |

The universal amendment text, the subprocessor rows and the Azure parts
are in src/data/legal.ts. The amendment is the text entered in Partner
Center under Universal amendment terms to the standard contract for
Microsoft Marketplace; scripts/check-facts.mjs keeps it under 4,000
characters and checks /terms shows it word for word.

The version date, the page addresses and the notice periods are in the
`legal` block of src/data/facts.json. To publish a new version: change the
pages, set `legal.version` and `legal.versionText` to the day it goes
live, and paste the amendment into Partner Center again if it changed.
Under section 11.4 of the Standard Contract, a change applies to a
subscription from its next renewal or a new Order.
