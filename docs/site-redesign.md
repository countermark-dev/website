# Site redesign for the Preview

What changes on countermark.sh for the Countermark for Fabric Preview, and
why. The look stays as it is: tokens.css, the light and dark themes, high
contrast, the logo, Inter and JetBrains Mono, the glass header, the cards.
This is about structure, copy and polish, not a new look.

## What we looked at

Six product sites with a reputation for clear structure. We took patterns,
not colours or type.

| Site | What it does well | What we take |
|---|---|---|
| Resend | One idea per section. A short headline, one line under it, two buttons. Real product screens, not drawings. Lots of space between sections. | The hero shape: headline, one line, a primary and a secondary button, then a large real screen. Generous section spacing. |
| Linear | Feature rows that alternate screen and text. Each row has a small label, a short title and two or three sentences. Screens are framed the same way every time. | Alternating feature rows with one consistent frame. A small mono label above each row title, like our `.eyebrow`. |
| Vercel | Pricing cards that say exactly what you get, with one plan marked as the usual choice, and the fine print right under the cards. A FAQ that answers billing questions plainly. | Four plan cards, Business marked "Most popular", trial rules and the extra-check price directly under the cards. A billing FAQ. |
| Supabase | Docs that start from the job to be done, with short pages and a clear menu per product. Security and data pages linked from the product page. | A "Countermark for Fabric" group in the docs menu with one page per task. A trust section on /fabric that links to /security and /privacy. |
| PostHog | Says plainly what data goes where, with diagrams and no fuzzy words. Long reference tables tucked away so the page stays short. | A diagram of the customer's tenant and our service, with the one exception marked. The permission tables in an expandable section. |
| Raycast | Numbered "how it works" steps, each a few words, with a simple diagram. Calls to action repeated at the end of the page. | Four numbered steps with an inline SVG that has real text labels. The main button repeated at the end of /fabric and /partners. |

What we don't take: gradients and glow, animated backgrounds, logos of
customers we don't have, counters, testimonials, or anything that suggests
users or partners that don't exist yet (scripts/check-site.mjs fails on
those).

## Page structure

### /fabric

1. **Hero.** "Test your Fabric data agents inside Fabric." One line under
   it. Buttons: **Join the Preview list** (mailto support@countermark.sh
   with a subject, until the Marketplace listing is live; then **Get it on
   Microsoft Marketplace**) and **Read the docs**. Then the Overview
   screen of an Agent check, in light or dark to match the site.
2. **How it works.** Four steps with one SVG diagram: add the workload, set
   up a workspace, pick the agent and confirm definitions, run and read the
   score.
3. **Feature rows**, alternating:
   - Measures and trusted definitions (board S16);
   - Runs and scores (board S33, score over time);
   - Schedules and alerts (the score-dropped email and Teams card);
   - The sign-off report and the Power BI report (board S44, and a real
     Fabric screen of the same dialog with the Power BI report banner).
4. **Trust band.** A diagram: your tenant on one side (agent, data,
   cm_lakehouse, cm_runner), our service on the other (plan, counts,
   tickets), and the only lines between them labelled. Shared scores are
   marked as the one optional exception. Read only, delegated permissions.
   Links to /security and /privacy.
5. **Permissions in detail.** The source table and the Entra table in a
   `<details>` element, closed by default. Same content as before. The same
   content is a docs page.
6. **Plans.** Four cards: Team, Business ("Most popular"), Partner,
   Enterprise. Extra check price and the exact trial rules under the
   cards. "Coming to Microsoft Marketplace" on the section.
7. **FAQ.** `<details>` items: the trial, read-only from day 8, what counts
   as a check, the separate workspace and outbound access protection,
   supported sources, Marketplace billing, partners.
8. **Final call to action.** The two hero buttons again.

### /partners

Hero with the partner portal screen, five steps (apply, our approval, add
clients, the client's admin approves, see scores), three benefit cards,
what the client allows and how they stop it (with the approval screen), a
FAQ, and **Apply with your work account** again at the end.

### New pages

- /sla: a short draft. No numbers until the infrastructure proposal is
  agreed; it says what is true today.
- /fabric/attestation: Section III of the Microsoft publishing
  attestation, as a clean page, with the fields still to be completed
  marked.
- Docs: a "Countermark for Fabric" group, one page per task.

## Rules every section follows

- One idea per section, a short heading, two or three sentences.
- Words from the glossary (console-api docs/glossary.md): Agent check,
  run, score, trusted definition, sign-off report, schedule, alert, plan,
  organization, admin, confirm, read-only, 7-day trial.
- No em dashes, none of the banned words, and the product isn't described
  as AI.
- The same header and footer as every other page.

## Images

- Only real screens: the item's layout test screens (fabric-workload
  layout-screens artifact, example data), the account site's test screens
  (console web-screens-account artifact, marked "Example data" on screen),
  the email and Teams renders (console docs/emails/screens), and one
  screen from a real Fabric tenant. Where there's no real screen, the page
  says so in words and shows nothing.
- The item screens are cropped to the item editor, so the test page's
  stand-in Fabric frame and its board label don't show.
- Each screen comes in light and dark. CSS shows the one that matches the
  site's theme, keyed on `data-theme` the same way tokens.css is, so it
  works without JavaScript.
- astro:assets `<Picture>`: AVIF with a WebP fallback, set widths and
  heights, `sizes` per layout, `loading="lazy"` and `decoding="async"`.
  The hero image is eager with `fetchpriority="high"`; its dark twin is
  lazy, so a light visit never downloads it.
- Real alt text that says what the screen shows, not "screenshot".

## Motion

None that carries meaning. Disclosure triangles turn and buttons change
shade on hover, both off under `prefers-reduced-motion` and the panel's
"Stop motion" (site.css already turns every transition off there).

## Accessibility and quality bars

- WCAG 2.2 AA and Nielsen's heuristics: visible state (the open FAQ item),
  match with the real world (Fabric's own names), user control (every
  expandable section is a native `<details>`), consistency (one frame, one
  card style), error prevention (buttons say what they do), recognition
  over recall (steps are numbered and repeated in the docs).
- Diagrams are inline SVG with `<title>`, a text description and real
  `<text>` labels; the same facts are in the text next to them.
- Keyboard: every control is a link, a button or a `<summary>`, in reading
  order, with the site's focus ring.
- 200% zoom and 320 to 1920 px: grids collapse to one column, tables
  scroll in their own focusable box, nothing is fixed width.
- Lighthouse 95+ in every category and zero axe issues: checked by
  scripts/check-pages.mjs, lighthouserc.cjs and scripts/screenshots.mjs
  in CI. The Lighthouse gate for performance stays at 90 on a throttled
  phone, as before; the run summary shows each page's real scores.
