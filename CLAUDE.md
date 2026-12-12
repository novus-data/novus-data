# CLAUDE.md — Novus Data website

Working notes for anyone (human or agent) picking this repository up. Read this
before changing anything.

## 1. What this project is

**Novus Data is an information and financial-news site about supply chain
disruption.** It does three things, in this order of importance:

1. **The register** (`/disruptions`) — what is going wrong in physical trade
   right now, each entry dated, sourced and given a status.
2. **The exposure chart** (`/exposure`) — which companies and sectors each
   problem reaches, and by what mechanism.
3. **The briefing** (`/briefings`) — an email newsletter summarising movement in
   the first two. **It is one part of the site, not the whole of it.** An
   earlier version of this repository was built as an information page for the
   newsletter; that framing is wrong and has been replaced.

A notifications app (`Novus Data Alerts`) is planned and does not exist. The
`/alerts` page says so in its first sentence. See §14.2 for the seam.

Beehiiv is where issues are written and emailed. This repository is where both
the register and the issue archive live.

## 2. The two standing constraints

These are quoted verbatim from the build brief and shape every decision.

> **The reader may be evaluating the author, not just the content.** A realistic
> visitor is a finance professional forming a judgement about whether this person
> is serious. Apply this test to every line of copy and every design choice:
> *would this embarrass the author if a managing director opened it?* Overstatement,
> hype vocabulary, and unsupported claims fail badly. Understatement passes.

> **Publishing beats polish.** The publication's value comes from issues shipping
> on schedule. The site must create near-zero recurring maintenance burden. If a
> design requires hand-editing a file per issue beyond the single documented sync
> step, the design is wrong — change it.

## 3. Stack and versions

| Thing | Version | Notes |
|---|---|---|
| Next.js | **16.3.4** | App Router. `create-next-app` pinned 16.3.5, which the registry does not serve; corrected to the published latest. |
| React | **19.2.8** | |
| Tailwind CSS | **4.3.3** | **v4 convention: design tokens live in `@theme` inside `src/app/globals.css`. There is no `tailwind.config.ts` and none should be added.** |
| TypeScript | 5.9.3 | strict |
| Node | 22 (`.nvmrc`) | minimum 20 |

Route props use Next 16's generated globals: `PageProps<'/briefings/[slug]'>`
and `LayoutProps<'/'>`. `params` is a **Promise** and must be awaited.

### A second trap: `input-ledger.ts` must not reach the browser

It asserts at module load. If a client component ever imports it — directly, or
by importing something that imports it — the assertion runs during hydration,
throws, and drops every page into the global error boundary. This already
happened once, when the wordmark moved into the navigation client component and
dragged the guard along with it.

`publication.ts` is deliberately free of side effects so that client components
can read the facts. Keep it that way, and keep `input-ledger.ts` imported only by
the root layout and `/debug/content`.

### A Tailwind 4 trap that already bit once

`@tailwindcss/typography` registers `.prose` in Tailwind's **utilities** layer.
Anything in `@layer components` loses to it in the cascade. The `.prose-novus`
overrides in `globals.css` are therefore **deliberately unlayered** — if they are
moved back inside `@layer components`, issue bodies silently render in the
plugin's default grays instead of the site's tokens. (While the site was dark
that was gray-700 on navy, close to invisible; on the light theme it is
quieter, which makes it easier to miss, not safer.) Do not "tidy" them into a
layer.

## 4. Non-negotiable rules

### Rule 1 — No fabricated data, metrics, or social proof

Never generate, and never leave in the codebase: subscriber or reader counts,
open rates, growth figures, "trusted by" / "as featured in" logos, testimonials
or endorsements (including anonymised ones), named readers or institutions,
indicator values, freight rates, transit counts or anything presented as market
data, animated counters, stat blocks, "X data sources monitored" claims, or fake
issue titles anywhere that could reach production.

If a layout wants a number, use a real one or change the layout. **Empty is
better than invented.**

**This rule got stronger, not weaker, when the site became a data product.** The
register and the exposure chart do publish claims about named companies — but
only claims that carry a mechanism, a confidence level, a date and a followable
source, enforced in code (§6a). Sourced is not the same as invented. Nothing
else on the site may state a figure at all, with one fenced exception below.

**Amended by the author (21 October 2026): the Mancalë Index.** `/mancale`
publishes figures — weekly ship transits, news share, and the scores derived
from them — because every one is computed at build time from cited weekly
data (IMF PortWatch and GDELT) by a method printed on the same page. The data
file holds only sourced averages; no score is stored or typed by hand
(§14.1). It does not license a figure anywhere else.

**Proposed extension, 25 October 2026 — the Mancalë scorecard (not yet
accepted by the author; merging the change that adds this paragraph is the
acceptance).** `/mancale/scorecard` may also publish counts and rates, because
each is computed at build time from the same cited weekly data and from the
label ledger, by the method printed on that page. Nothing is typed by hand.
The ledger (`content/indicators/mancale-ledger.json`) stores **labels**
(`narrative-led`, `aligned` and so on), never scores or any figure. It exists
because a label that has only ever been recomputed from today's data cannot
show what the site said at the time. It does not license a figure anywhere
else.

**Proposed extension, 4 November 2026 — the Mancalë chokepoint pages (not yet
accepted by the author; merging the change that adds this paragraph is the
acceptance).** `/mancale/[id]`, one page per chokepoint, may publish the
same figures `/mancale` does for that chokepoint, and its share card may state
what the page states, because each is computed at build time from the same cited
weekly data by the method printed on `/mancale`. Nothing is typed by hand. It
does not license a figure, or a label, anywhere else: the home page carries
nothing from the index (a home box was proposed and held back on 4 November
2026 while two readings were in doubt).

**Proposed extension, 28 November 2026 — the monitor (not yet accepted by the
author; merging the change that adds this paragraph is the acceptance).**
`/monitor`, `/live.json` and `/vessels.json` may publish readings: report counts
and ratios from GDELT, vessel counts and positions from AISStream, hazard counts,
and the FRED energy and dollar series. Each is read from a cited public feed when
the page is regenerated, carries the time its source gave (never the time our code
ran), and is a reading, not an assessment. Nothing is typed by hand, a reading
that failed shows no number, and the page says these readings feed neither the
register nor the exposure chart. It does not license a figure anywhere else: the
home page carries a link to the monitor and no reading from it, and the register,
the briefings and the Mancalë Index carry none either. Share prices stay out (§13).

Two fenced exceptions, both `[SAMPLE]`-prefixed, both unreachable without
`CONTENT_SOURCE=fixtures`, and both throwing at module load if a production
build touches them:

- `src/lib/content/sources/fixtures.ts` — placeholder issues. **Sixteen of
  them, deliberately awkward rather than tidy**, because most of the archive's
  behaviour only appears above a threshold: `/briefings` groups by year only
  above `GROUP_ARCHIVE_ABOVE` (12), so with three fixtures that layout was
  unreachable. The set keeps a null `issueNumber`, an unparseable
  `publishedAt`, a title that wraps twice, an issue with no excerpt and one
  with no body. Keep at least one of each if you edit it — they are what make
  the layer's rules visible instead of theoretical. `npm run dev:demo` runs
  against them.
- `src/lib/disruptions/sources/fixtures.ts` — placeholder register entries.
  **Every company in it is invented.** Attaching a made-up exposure to a real
  listed company would read as a sourced claim about a real business, which is
  exactly the harm §6a exists to prevent. Keep the names fictional.

### Rule 2 — No implied organisation

**Amended by the author.** The site now uses a company voice — "we", "us", "what
we do at Novus Data" — on the marketing sections of the home page and in the
mission statement. That is a normal way for a company to speak about itself and
it is not a lie.

What the amendment does **not** license, and what stays forbidden: "our team",
"our analysts", "our research desk", a claimed office, a headcount, a founding
year that has not happened, or any phrasing that implies staff or an institution
that does not exist. "We" as the voice of the company is fine; "we" as a crowd of
people is not.

Editorial pages — `/about`, register entries, briefings — carry the byline, so
they speak as the people who wrote them: first-person singular with one author,
and naming who recorded what once there is more than one. **Two real, named
people is not an implied organisation** — the amendment's limit is inventing
staff, not having them.

`publication.authors` is the masthead and the first entry is the editor: the
byline of record, the name the build refuses to run without, and the fallback
on any register entry that names nobody. `src/config/publication.ts` exports
`editor()`, `namedAuthors()`, `hasCoAuthors()`, `authorById()` and
`formatAuthorNames()` so every surface answers "who wrote this" identically.
An author entry whose `name` is null is a placeholder, never rendered as a
person.

### Rule 3 — No unlicensed third-party assets

**Amended by the author (21 October 2026): photographs are allowed, if the
site can show its right to use each one, next to it.** The rule used to forbid
photographs outright. What it still forbids is anything the site has no right
to use, and anything served from someone else's server.

- **Allowed** (the same list the briefing already works to, and the
  allow-list in `src/lib/photos/types.ts`): your own photos; works of the US
  federal government, which have no copyright (17 U.S.C. § 105) — check the
  image is the agency's own, not a contractor's or a third party's; files
  marked public domain or CC0; Creative Commons BY and BY-SA, crediting the
  creator, linking the source and the licence, and saying if it was cropped;
  a port, canal or company press library whose written terms allow editorial
  use (the terms page is recorded); written permission from the rights holder
  (who and when are recorded; keep the email).
- **Never:** NonCommercial (NC) or NoDerivatives (ND) licences, because the
  site may not stay non-commercial and a crop can count as a change; wire and
  agency photos (AP, Reuters, Getty, AFP, Bloomberg); stock libraries and image
  services (Unsplash, Picsum, placeholder.com); anything found through a search
  engine or on social media; screenshots of other people's work; AI-generated
  images; a photo of the wrong place, or a file photo presented as current;
  identifiable private individuals.
- **Served from this repository.** Files live in `public/photos/` and their
  licence records in `content/photos/photos.json`. No hotlinking: an image
  served from another host can change or vanish without notice.
- **A photo reaches a register entry through `places`, never by hand.** A
  record may list the tracked places it shows (`"places": ["hormuz"]`);
  `getPhotoForPlaces()` returns the first photo matching an entry's own
  `places`. The home page lead and `/disruptions/[id]` use it, so a new entry
  about a place the site has a photo of picks it up, and one about a place it
  has none of shows none. A stand-in photo is not allowed: an entry with no
  geography (a tariff, say) leads without a picture rather than with one that
  does not show what the text is about.
- **Enforced in code, like the register (§6a).** `getPhoto()` drops a record
  missing any field its licence needs, with a warning naming the photo, and
  `<CreditedPhoto>` is the only component that renders one — so a photo
  without its credit cannot reach a page. Images inside Beehiiv posts arrive
  through the sync, which cannot check a licence; `npm run sync-issues` warns
  about any image whose figure caption carries no credit.
- **A photo has to show what the text is about.** Visual interest still comes
  first from typography, layout, spacing, and CSS/SVG written here; a photo is
  evidence, not decoration.

Unchanged: no copyrighted logos, marks or fonts outside Google Fonts. Icons are
inline SVG.

### Rule 4 — Ask before installing

Only the dependencies listed in section 7 may be installed without asking.

### Rule 5 — Never commit secrets

`.env.local` is git-ignored. `.env.example` is committed with keys and empty
values only.

### Rule 6 — One manual step per issue, and only one

Publishing an issue takes exactly one human action beyond writing it: run
`npm run sync-issues`, review, commit, push. Nothing else may require a
hand-edit — not titles, dates, counts, ordering, sitemap entries, navigation or
social cards. If you catch yourself writing a hardcoded issue reference or a
hardcoded year, derive it instead.

### Rule 7 — Do not touch external accounts

Do not log into or configure Beehiiv, GitHub, Vercel or any DNS provider. Where a
step needs account access, write instructions in `DEPLOY.md` instead.

## 5. Directory map

```
CONTRIBUTING.md            How two people work on this without breaking the standard.
DESIGN-RUBRIC.md           The rubric a visual change is scored against, before and after. See §9.
content/issues/            The issue archive of record. One .md per issue.
content/disruptions/       The disruption register. One .md per problem.
content/indicators/        The Mancalë Index data (weekly averages only) and its label ledger. Written by npm run mancale.
content/photos/            Licence records for every photo the site shows directly. See Rule 3.
public/photos/             The photo files those records describe. Never hotlinked.
scripts/sync-issues.ts     Pulls new issues from Beehiiv RSS. The ONLY Beehiiv code.
scripts/build-preview.ts   Review tooling. Folds the built site into one HTML file.
scripts/doctor.ts          State of the project + the next action. Reads INPUT_LEDGER.
scripts/new-disruption.ts  Register scaffolder. Mirrors the loader's validation.
scripts/review-register.ts The review worklist, by how close each entry is to stale.
scripts/mancale.ts         Weekly refresh of the Mancalë data. Run by hand. See §8.
scripts/filing-watch.ts    Companies that name a register problem in their SEC filings, as leads. Never writes. See §8.
scripts/filing-watch-terms.ts  What filing-watch searches for, per entry.
scripts/build-map-land.ts  Builds src/components/world-land.ts from Natural Earth. See §6a.
scripts/build-chokepoint-land.ts  Builds src/components/chokepoint-land.ts from Natural Earth 1:10m. See §6a.
scripts/lib/cli.ts         Shared colour, prompting and .env.local reading.
src/config/                Every fact the site states, and the navigation.
  publication.ts             The facts. Pure data, no side effects, safe anywhere.
  input-ledger.ts            Where each fact came from + the launch guard. SERVER ONLY.
  coverage.ts                The tracked topics. Home and /coverage both read it.
  nav.ts                     Header, footer and sitemap routes.
src/lib/content/           The issue content layer. See section 6.
src/lib/disruptions/       The register and exposure layer. See section 6a.
src/lib/indicators/        The indicators layer (§14.1): the Mancalë Index, scored at build time.
src/lib/live/              The live layer: public feeds for /monitor, /live.json and /vessels.json. See §6d.
  vessels.ts                 Per-vessel types, ship-type categories, flag (from MMSI), text sanitiser. Pure.
  registry/                  Static vessel attributes only, behind VESSEL_STORE. SERVER ONLY.
  panel-geo.ts               The ship panels' window and projection, shared with the land build. Pure.
  vessel-filter.ts           Compact ships for the browser, and the filters. Pure.
src/lib/carriers/          Carrier fleet lists, IMO check and matching (Part 3A). types.ts is pure; the index reads files.
content/carriers/          One JSON per carrier fleet list, written by npm run carriers:import from the carrier's own page.
src/lib/photos/            Photo licence allow-list and checker. See Rule 3.
src/lib/accounts/          The account contract and its Supabase store. See 6b.
src/lib/supabase/          Supabase clients. admin.ts is SERVER ONLY. See 6b.
src/lib/env.ts             Environment access and URL resolution.
src/lib/places.ts          Beehiiv tags that file a post under a chokepoint. Pure.
src/lib/related.ts         Register entries and posts that share a tagged place, linked both ways. Server only.
src/lib/seo.ts             Meta descriptions shortened to what a search result shows. Pure.
src/lib/format.ts          Dates, issue numbers, reading time.
src/lib/og.ts              Font data and colours for generated images.
src/lib/structured-data.ts JSON-LD builders.
src/components/            Presentational components. One client component.
  chokepoint-map.tsx         The home page locator map. Static SVG. See §6a.
  chokepoint-map-base.tsx    The drawing both locator maps share (projection, coastlines, lanes).
  mancale/mancale-map.tsx    The /mancale locator map: markers are Mancalë labels, not register fills. See §6a.
  mancale/chokepoint-box.tsx One chokepoint's reading and charts, shared by /mancale and /mancale/[id]. See §14.1.
  world-land.ts              The land (Natural Earth, public domain), generated. Do not hand-edit.
  world-outline.ts           The hand-placed sea lanes.
  chokepoint-land.ts         Per-chokepoint coastlines (Natural Earth 1:10m), generated. Do not hand-edit.
  live/ships-panel.tsx       Ships at the chokepoints on /monitor (server). See §6a.
  live/ships-explorer.tsx    Its filters, marks and tables: the one client component.
src/app/account/           The signed-in page and its server actions. Dynamic.
src/app/auth/              Magic-link callback and sign-out. Dynamic.
src/proxy.ts               Session refresh. NOT middleware.ts — renamed in Next 16.
src/app/entities/          Company and sector pages, derived from the register. See 6c.
src/app/register.json/     JSON Feed of the register — the alerting seam. See 6c.
src/app/register.csv/      The register as a spreadsheet, one row per assessment. See 6c.
src/app/data/              /data: what the register publishes as files, and how to cite it. See 6c.
src/lib/indicators/mancale-places.ts  The one join between register places and Mancalë ids. See 6c.
src/lib/follow.ts          Follow feeds (RSS) per company, industry, place and the whole register. See 6c.
src/app/follow/            /follow and the industry and place feeds. See 6c.
src/app/                   Routes, metadata routes, icons, error boundaries.
src/assets/fonts/          Newsreader TTFs, for icon and social card rendering.
                           Static cuts from the variable source — see src/lib/og.ts.
```

## 6. Content architecture

**Issues live in this repository as files. This repo is the archive of record.**
Beehiiv is the authoring tool and the email sender, not a runtime dependency. The
site never fetches the feed at request time or at build time.

- Pages and components import from `@/lib/content` and nothing else.
- **Pages must never import a source implementation directly**, reference RSS, or
  know that Beehiiv exists.
- Nothing under `src/` may import the RSS parser, `sanitize-html`, or anything in
  `scripts/`.

All three of those are enforced by `no-restricted-imports` rules in
`eslint.config.mjs`, so breaking the boundary fails the lint rather than quietly
coupling the site to an external service.

Issue files are `content/issues/NNNN-slug.md`. `NNNN` is a **sort key, not the
issue number** — a numbering gap or a special issue must not corrupt ordering.
`slug` is **permanent**: once committed it is a URL someone may have linked, and
if it truly must change, add a redirect in `next.config.ts`. `issueNumber` may be
`null` and is never derived from directory position. The body is sanitised once,
at sync time, and read as-is thereafter.

### Failure modes, all handled in `local-files.ts`

- Malformed frontmatter logs a warning naming the file and is skipped. One bad
  file never takes down the build.
- An unparseable `publishedAt` means the date is omitted. **Today's date is never
  substituted.**
- A duplicate slug is refused, because slugs are permanent URLs.
- `getIssue()` returns `null` for an unknown slug and the route calls `notFound()`.

### Archive completeness

The repo holds every issue ever synced, permanently, so `/briefings` can honestly
be called a complete archive. **That depends on syncing before an issue ages out
of the feed window** (Beehiiv commonly exposes about twenty items). Any issue
published before this system existed must be back-filled — either sync it now
while it is still in the window, or write the file by hand.

### Which copy search engines index (22 November 2026)

**Every post's canonical URL is its page on this site**, not the Beehiiv copy.
It used to point at Beehiiv wherever a post had come from there, on the reading
that the email is published first. That reading belonged to the newsletter-page
framing §1 replaced, and its effect was that no synced post could appear in
search under novusdata.news. Google's guidance since 2023 is that a
cross-domain canonical is not the tool for syndicated copies anyway (it asks
the syndicating site to `noindex` instead). The Beehiiv copy stays linked under
each post. **Do not point the canonical back at Beehiiv**: it would hand every
post's search presence to a page outside the register, the map and the
subscribe flow. The other half is an account step, not code: Beehiiv's own
copies stay indexable until "Discoverable on the web" is turned off in its SEO
settings (Rule 7: the person with the login does it). Check the next sync still
picks up new posts afterwards, since it reads Beehiiv's RSS.

The sync also drops the "Powered by beehiiv" link Beehiiv's feed appends to
every post (`FEED_FOOTER` in `scripts/sync-issues.ts`). It is the feed's
footer, not the writing, and on this site it read as the article's last line.

### Links between the writing and the register

A register entry lists the briefings and articles whose writers tagged them
with its place, and a post links to the open register entries about its
tagged place (`src/lib/related.ts`). The link is the writer's tag, exactly as
on the map (§6a): never matched from the text. Posts and entries also carry
plain share links (LinkedIn, X, email) that load nothing until clicked, so
`/privacy` stays true, and each entry prints the citation `/data` asks for.

## 6a. The register and the exposure chart

`src/lib/disruptions/` is the second typed content layer, built to the same
pattern as the first: its own types, its own source, its own public API,
enforced by the same lint rule. It is deliberately **not** merged into the issue
layer — an issue is a document, a disruption is a tracked state with an as-of
date, and they fail in different ways.

### The rule that makes the chart publishable

The exposure chart tells a reader that a named problem reaches a named company.
On a site about markets, someone may act on that. So:

> **An assessment that cannot be checked does not render.**

Every exposure must carry four things or it is dropped at load time, with a
warning naming the file:

1. **a mechanism** — the sentence explaining *how* the problem reaches the
   company. "Affected" is not a finding.
2. **a confidence** — `reported`, `inferred` or `estimated`.
3. **an `asOf` date** — when the assessment was last true.
4. **at least one source** — with a followable http(s) URL and a publisher.

A disruption with no source is skipped entirely. There is no way to produce a
coloured cell without all of this, and the enforcement is in
`sources/local-files.ts`, not in editorial habit. **Do not relax it.** If a
future change makes a field optional, the chart stops being defensible.

An entry not reviewed within `STALE_AFTER_DAYS` (21) shows as stale on its own
page rather than presenting itself as current.

**When staleness is evaluated, and why the wording matters.** Pages are static,
so "now" is the build time, not the moment someone reads the page. A day count
rendered on the page would therefore freeze at build and could only ever
*understate* an assessment's age — the dangerous direction. So the UI never
prints a live-sounding day count: it prints the absolute review date, which is
true forever, and phrases the warning against the build ("had not been reviewed
when this page was built"). Keep it that way unless the page stops being static.

**`listDisruptions()` returns summaries, not full entries.** The home page and
`/disruptions` both render every entry; shipping each one's analysis body into
those payloads would carry content nothing on the page displays. Use
`getDisruption()` when you need the body.

**Components import labels from `@/lib/disruptions/types`, not the layer index.**
The index pulls in the filesystem-backed source, so importing a label constant
from it drags `node:fs` into the module graph — which breaks the day a client
component uses one of those components. `types.ts` is pure data and safe
anywhere.

### Register file format

`content/disruptions/NN-id.md`. The numeric prefix is a filing convenience; the
`id` is the permanent URL.

```markdown
---
id: "panama-slot-restrictions"      # permanent, URL-safe
title: "Panama Canal slot restrictions"
shortLabel: "PAN"                   # 2–4 chars, the chart column header
status: "active"                    # watch | active | easing | resolved
category: "chokepoint"              # see DISRUPTION_CATEGORIES
startedAt: "2026-08-01"
updatedAt: "2026-09-10"             # the review date. Required.
summary: "One or two plain sentences."
author: "editor"                    # an id from publication.authors, or omit
sources:
  - title: "Advisory to Shipping No. 31-2026"
    url: "https://pancanal.com/..."
    publisher: "Panama Canal Authority"
    retrievedAt: "2026-09-10"
exposures:
  - entity:
      id: "example-co"
      name: "Example Co"
      kind: "company"               # company | sector
      ticker: "EXCO"                # or null — never invented
      sector: "Marine shipping"
    severity: "high"                # low | moderate | high
    confidence: "reported"          # reported | inferred | estimated
    mechanism: "How the disruption reaches this company, in a sentence."
    asOf: "2026-09-10"
    sources:
      - title: "Q3 trading statement"
        url: "https://..."
        publisher: "Example Co"
        retrievedAt: "2026-09-10"
---
<p>Optional sanitised analysis body.</p>
```

**`author` is how the register stays traceable with more than one writer.** It
holds an `id` from `publication.authors`; an id not on the masthead is warned
about and nulled rather than rendered, because inventing an attribution is
worse than falling back to the editor. The entry page shows **Recorded by** and
the feed carries `_novus.recordedBy` only once `hasCoAuthors()` is true — with
one author a per-entry byline just repeats the masthead on every page.

Posts carry the same optional `author` field (an id from the masthead,
falling back to the editor), and the post page shows **Written by** once
`hasCoAuthors()` is true. A post's structured data names that one writer,
never the whole masthead.

Add the second author *before* the first co-written entry. Retro-fitting
attribution to files that never carried it means guessing who wrote what.

`/debug/content` and `npm run doctor` list every warning the register raised.
Note that the warnings array mixes two things — claims the site **refused**
(an exposure missing one of its four fields) and values it **corrected** (an
unknown author id falling back) — so neither surface may describe all of them
as refusals. Each line says which it was.

### The chart's colour encoding

Severity is **magnitude**, so it uses a sequential single-hue ordinal ramp, not
a categorical palette and not a traffic light. Defined and justified in
`globals.css` (monotone lightness, L* gaps of 16.2 and 22.4, and the lightest
step clear of 3:1 on every surface a cell can sit on).

| Level | Token | Hex | On a box (`--surface`) | On the ground (`--ink`) |
|---|---|---|---|---|
| Low | `--sev-low` | `#6D89B8` | 3.55:1 | 3.25:1 |
| Moderate | `--sev-moderate` | `#44608F` | 6.33:1 | 5.81:1 |
| High | `--sev-high` | `#1E2C47` | 13.94:1 | 12.78:1 |

On a light ground the ramp runs light → dark as severity rises, because the
darkest step has to be the one that reads as "most". It ran the other way
while the site was dark; if the ground ever changes again, the ramp's
direction changes with it. Severity is **never
carried by colour alone**: every cell states its level in visually-hidden text,
the legend is always present, a full table view sits below the chart, and a
texture channel takes over under `forced-colors`, `prefers-contrast: more` and
print.

Confidence is the second, non-colour channel: a solid cell edge for `reported`,
a dashed edge for `inferred` and `estimated`.

`--status-active` (`#B06F00`) is the one warm value in the system and is
reserved for the "active" disruption status. **It is not available as a chart
series colour.** A status dot never appears without its word beside it.

The matrix is capped at nine columns so it never needs a horizontal scroll
container, which would clip the CSS hover cards. Past the cap, the grid keeps only
the rows that have a cell in its own columns (18 November 2026): a name reached
only by a disruption beyond the cap would otherwise be a row of empty cells,
which reads as "no exposure". Every name stays in the per-company list and the
table below. Below `lg` the matrix is
replaced by a per-entity list — same data, read down instead of across.

**The table is also capped in width, at roughly one column-width per
disruption**, and that is not cosmetic. `table-layout: auto` divides all
remaining width between however many columns exist, so at two disruptions each
cell was ~360px wide and the chart read as a bar chart, with a severity fill
large enough to dominate the page. That is not an edge case — it is the state
the register is in for its first months, which is exactly when the chart is
being judged. Capping the table rather than the cells keeps `table-layout:
auto`, so headers still size to their titles, and once there are enough columns
the cap exceeds the container and `w-full` takes over again.

### The chokepoint locator map

`src/components/chokepoint-map.tsx`, on the home page under the lead. It
plots the ten chokepoints in `src/lib/live/nodes.ts` and fills a marker when
an **open** register entry lists that id in `places`. That is its only state,
so it adds no data model and states no figure: a marker is a position, and
"an open entry names this place" is something a human wrote and dated.
Resolved entries do not fill a marker.

- **The coastlines are Natural Earth's, simplified** (amended by the author, 12 November
  2026; they used to be hand-drawn and coarse, on the reading that Rule 3 ruled out any
  third-party map dataset). Natural Earth is in the public domain, which is on Rule 3's
  allowed list, so its 1:50m land layer is used, committed only as the generated
  `src/components/world-land.ts` (one SVG path, even-odd, in the maps' own projection).
  Regenerate it with `npx tsx scripts/build-map-land.ts <ne_50m_land.geojson>` (the
  script says where to get the file) whenever the map window changes. Do not hand-edit
  the path, and do not add a second dataset without the same check against Rule 3. The
  chokepoint positions still come from `src/lib/live/nodes.ts`; the sea lanes in
  `world-outline.ts` are still hand-placed and loose, and on real coastlines a lane may
  cross a corner of land. They are context, not a route.
- **A status colour never appears without its word.** A filled marker's label
  reads "Panama · Active", and the list under the map repeats the status with
  a link to the entry. Labels are hidden below `sm`, where a line of names
  under the map stands in for them and the markers scale up 2.5×.
- **Label positions are set for the worst case**: every marker filled, so
  every label at its longest ("Bab el-Mandeb · Active", semibold). A shorter
  label always sits inside its longest version, so if that case is clear no
  combination of states collides. Moving a label or adding a chokepoint means
  re-checking that case, against the other labels, every marker (its own ring
  included) and the frame.
- **The sea lanes are context, not data.** Dashed, faint and unlabelled; they
  carry no volumes, counts or claims. (Firmed up on 27 October 2026, stroke
  0.45 to 0.6 opacity, because they vanished on a tablet; still faint.)
- **The map has a key** (27 October 2026): a filled marker is a place an open
  register entry names, a ring is a place watched with none open, and a dashed
  line is a sea lane. It is drawn in neutral ink because a status colour never
  appears without its word.
- **To put a disruption on the map,** list the chokepoint's id in the entry's
  `places` (`npm run new-disruption` prompts for it). Ports and industrial
  clusters in `places` are valid but are not drawn on this map.
- **Selecting a place opens a card** with its open register entries and the
  latest posts tagged with it in Beehiiv (`PLACE_TAGS` in `src/lib/places.ts`;
  WRITING.md lists the tags for writers). A post reaches a place only through
  a tag a writer chose, never by matching the text: a briefing that mentions
  Panama in passing is not about Panama. The cards use the browser's Popover
  API (a `popovertarget` button, no script), so the home page stays static
  and the map still ships no JavaScript. Only a place with something to show
  gets a button, so an empty register and archive leave a plain map.
  Articles reach the cards only while `articlesEnabled` is on, so a card
  never links to a page that 404s. Below `sm` the targets over the markers
  are hidden, because Suez and the Bosphorus sit closer than a fingertip
  there; the names under the map open the same cards.

### The Mancalë map (26 October 2026)

`src/components/mancale/mancale-map.tsx` draws a second map on `/mancale`, from the
same `chokepoint-map-base.tsx`. **Its markers mean something different from the
home map's**: the home map fills a marker when an open register entry names the
place; this one marks each of the seven chokepoints the index scores by its latest
Mancalë label, by shape (solid circle: ships ahead of news or disrupted; solid
square: news ahead of ships; open ring: anything else), never by colour. Do not
carry register fills onto it or Mancalë shapes onto the home map: a reader would
take one for the other. Mancalë's `malacca` is the map's `singapore-strait`; a
missing id throws at build. Its marker links are HTML links over the SVG, hidden
below `sm` like the home map's, because an `<svg role="img">` hides anything inside
it from assistive technology.

### The ships panel (Vessels Part 2, drafted 28 November 2026, behind `monitorEnabled`)

"Ships at the chokepoints" on `/monitor`, directly after the Chokepoints
table, which stays. One card per chokepoint: a zoomed coastline, the sampling
box, every ship heard drawn as a shape, a computed summary, a counts-by-type
table, a ship table, and the open register entries naming the place. Built
in `src/components/live/ships-panel.tsx` (server) and
`ships-explorer.tsx` (the one client component). Public once `monitorEnabled` is
on: DECISIONS.md, "Monitor switched on" (proposed 28 November 2026) records the
decision, and merging it is the agreement.

- **A finer coastline, generated.** The locator maps' 1:50m land is about a
  quarter of a degree per unit, so a one-degree sampling box would be a blob.
  `src/components/chokepoint-land.ts` is Natural Earth **1:10m** (public
  domain, the same Rule 3 basis as `world-land.ts`), clipped and simplified
  per place by `scripts/build-chokepoint-land.ts`. Do not hand-edit it. The
  GeoJSON is not committed. At this detail the Suez and Panama canals are
  narrower than the data and draw as land; ships in them plot over it.
- **One projection.** `src/lib/live/panel-geo.ts` holds the window (the box
  padded 35% a side, widened to a 4:3 panel) and `project()`, cos-latitude
  corrected. The build script and the panels both use it, so a ship and its
  coast cannot drift apart.
- **Shapes, not colour.** Every ship is one ink (`--accent-text`); the type
  is the shape (`ship-shapes.tsx`), not under way is smaller and lighter, and
  the key gives every shape its words. **The register status colours are never
  used on a ship**: they mean register status, as on both locator maps.
- **Place to register, nothing finer.** A card lists the open entries whose
  `places` include its chokepoint. A ship is never connected to a company, by
  proximity, name or anything else.
- **The dots are decorative** (`aria-hidden`); the counts-by-type table
  (server-rendered, always visible) and the ship table (in `<details>`, at
  most 100 rows, the rest counted) carry the information. Without JavaScript
  every summary, count and mark is still on the page; only the filters stop.
- **What a ship's details may show:** name (or "Name not heard"), MMSI, flag
  (from MMSI), type and how it is known, under way or not with the speed it
  reported, course if reported, and the time it was heard. Nothing else: no
  company, cargo, destination, owner or trail.
- **Copy rules.** The section says, in its own words, that everything is
  reported by the ship and unchecked (GPS interference is documented in the
  Gulf and Red Sea); that coverage is from receivers on land, so a gap is no
  signal, not no ship; that ships not under way are under-represented; that
  type says nothing about what a ship carries (never write "carrying" as a
  claim); that flag (from MMSI) usually but not always matches registration;
  how many ships had a known type (computed); and that it is one short sample
  about every fifteen minutes.
- **Names of military (type 35) and law-enforcement (type 55) ships are not
  sent to the browser** (`NAME_WITHHELD_TYPES` in `vessel-filter.ts`). A
  proposed default awaiting both founders.
- **Carriers, by IMO only (Part 3A, drafted 28 November 2026).** A ship can
  show that its broadcast IMO number appears in a carrier's own published fleet
  list (`src/lib/carriers/`, files in `content/carriers/`). Matching is by IMO
  number only, checked with its check digit, never by name, MMSI, call sign,
  flag or proximity. The wording is "Reports an IMO number that appears in
  {carrier}'s published fleet list", with the list's wording, date and source,
  because crews type the IMO in. A carrier is words only: no logo, no colour.
  **Never join a carrier to the register** (no register entry looked up by
  carrier name, no status beside a carrier): that would read as an exposure
  claim nobody has checked. A carrier record cannot load without a followable
  source, its dates, and a note that the page's terms were read; lists are
  loaded by a person with `npm run carriers:import` (DEPLOY.md Part 5b), never
  written by an assistant or from memory. A transparency table lists every list
  held, with its date and source.
- **Aircraft at air-cargo hubs (Part 3B, drafted 28 November 2026).** A second
  hidden section, `id="air"`, from OpenSky (`src/lib/live/sources/opensky.ts`,
  `air.ts`, `air-nodes.ts`, `components/live/air-panel.tsx`): counts by
  category at eight hubs named by place. **OpenSky's terms are not confirmed
  for a product that may charge; it stays hidden until both founders hold
  OpenSky's written answer.** No call is made unless both
  `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` are set; one token and one
  query per hub, sequentially; a 429 stops with no retry. **Unmatched aircraft
  are counted, never identified**: their callsign and transponder address
  never leave the server. An aircraft is listed only when its callsign begins
  with a designator from an `air-operator` record citing FAA Order JO 7340.2,
  worded as an inference. Not in `LIVE_SOURCE_IDS` or the snapshot, so
  `/live.json` is unchanged. No coastlines, runways or map.
- **Payload.** Ships travel as compact `ShipDot`s (projected position, flag
  as an index, times as offsets). `scripts/tests/ships-panel.ts` fails if the
  island's props exceed 250 KB at the 2,000-vessel cap.

## 6b. The account layer

`src/lib/accounts/` is a **contract with no implementation behind it**, built
the same way as the other two layers so that wiring real accounts later is
mechanical rather than a redesign. Nothing in the site imports it yet, and that
is correct — `sign-in-panel.tsx` is still a shell that sends nothing anywhere.

Four rules, written into `types.ts` and enforced where they can be:

1. **There is no credential field, and there must never be one.** No
   `password`, `passwordHash`, `salt`, `apiSecret`. An `Account` is a reference
   to an identity that a provider owns; `id` is the opaque subject that provider
   issues. There is structurally nowhere to put a secret, so nobody can
   accidentally persist one. The in-memory implementation also throws at runtime
   if an input object carries a credential-shaped key, because a value arriving
   as JSON is `unknown` until something checks it.
2. **No account record may be stored in this repository.** Account records are
   personal data; git history is permanent and widely readable. The real
   implementation belongs to a service with a database, per §14.2.
3. **Do not write bespoke authentication.** Hashing, session rotation, reset
   flows, rate limiting and breach response are a specialist job and the failure
   mode is other people's accounts. Use an established identity provider.
4. **Deletion ships with creation.** `deleteAccount` is in the interface from
   the first version, and it removes the record rather than flagging it.

`ACCOUNT_STORE` defaults to **`none`**, and `getAccountRepository()` then throws
a message naming what is missing. That is deliberate: a store that silently
accepted a signup and dropped it would be worse than having none.
`ACCOUNT_STORE=memory` is development only and `sources/memory.ts` refuses to
load in a production build, like both fixture sources.

### The Supabase implementation

`ACCOUNT_STORE=supabase` is the real store. Identity lives in Supabase's
`auth.users`; four tables hold everything else. Schema, policies and setup are
in **DEPLOY.md Part 4**.

**Sign-in is a magic link, and there is no password anywhere in the system.**
Not in the types, not in the database, not in the form. A password that does
not exist cannot be leaked, reused or mishandled, and it removes reset flows,
strength rules and breach response from the project entirely. `sign-in-panel.tsx`
therefore has no password input — adding one back would be a regression.

**Row-level security is the actual guard, not the code being careful.** Every
table has a policy restricting rows to `auth.uid()`. This is why the anon key
is safe to ship to browsers: it can only ever reach the signed-in reader's own
rows. Two consequences worth knowing:

- Under RLS, *not found* and *not permitted* are indistinguishable. That is
  correct — it means one reader cannot probe for another's account.
- `findByEmail()` only ever resolves the signed-in reader's own address. There
  is deliberately no way to ask this system whether an arbitrary address has an
  account, because that is an enumeration hole.

**`SUPABASE_SERVICE_ROLE_KEY` bypasses every policy.** It is used for exactly
two things — deleting from `auth.users`, which the anon key cannot do, and the
optional vessel registry (§6d), a table with RLS on and no policies. The
realistic way it leaks is not theft but somebody prefixing it with
`NEXT_PUBLIC_` to silence an undefined variable, which inlines it into the
browser bundle. `src/lib/supabase/admin.ts` **throws at module load** if it
sees such a variable, and again if it is ever reached from the browser.

That check alone is not enough on its own, because `admin.ts` is reached only
through a dynamic `import()` in `getAccountRepository()` — so a production build
never evaluates it, and the prefix mistake produces a green build that only
fails later, on the first request to an account route. `input-ledger.ts` carries
the same check, and that file *is* imported by the root layout, so the build
refuses at the moment the key can still be rotated before anything is served.
It is deliberately **not** gated on `NOVUS_ALLOW_INCOMPLETE`: that flag means
"facts I have not supplied yet", which is legitimate; a credential in the
browser bundle never is.

**Session refresh lives in `src/proxy.ts`, not `middleware.ts`** — Next 16
renamed the convention and every Supabase guide still shows the old name. It
does nothing but rotate the token; authorisation is `getUser()` in the route
that needs it, which revalidates against Supabase rather than trusting a
cookie.

When accounts are genuinely live, delete `memory.ts` — do not extend it.

## 6c. Entity pages and the register feed

Two surfaces derived from the register rather than stored separately. Neither
adds a content layer: both read `@/lib/disruptions` through its public API.

### `/entities` and `/entities/[id]`

A company or sector is the second thing a reader arrives looking for, after a
disruption, and it is a different question — *what reaches this name, and how
well established is it*. It gets its own permanent URL.

`entity.id` is already validated URL-safe at load time (`ID_PATTERN` in
`sources/local-files.ts`), so the route space is enforced, not hoped for.

Three rules this page holds to:

1. **No composite score, ever.** The page shows the *strongest* single
   assessment — a real maximum across the open claims — and the count. It never
   blends severities into one number. A composite would be the one invented
   figure on a site whose entire argument is that it publishes none: it would
   look like data, travel like data, and trace back to nothing. The same applies
   to the social card, which travels further than the page and is read with less
   care.
2. **Resolved exposures stay visible.** When a disruption resolves it leaves the
   chart, but the entity page keeps it under *Resolved*. An assessment that
   simply vanishes is indistinguishable from one that was wrong, and being
   checkable after the fact is the whole claim.
3. **The URL outlives the exposure.** `listEntityIds()` includes entities whose
   every disruption has resolved, so a page that was linked does not start
   404ing. It says the exposure resolved instead.

There is deliberately **no JSON-LD on entity pages.** Marking up a company you
neither own nor represent as a schema.org `Organization` asserts a relationship
to that business that does not exist. The register entry pages, which describe
Novus Data's own analysis, keep theirs.

Reached from the chart's row headers, the register entry's exposure list, the
home page's "most exposed" rows, and the footer. **Not in the header** — a sixth
header item to reach a seventh page costs more than it earns, and a reader is
already on the chart when the question occurs to them.

### `/register.csv` and `/data` (18 November 2026)

`/register.csv` is the register as a spreadsheet: one row per assessment, with
mechanism, severity, confidence, as-of date and sources in their own columns,
and one row with empty entity columns for an entry that has no assessment yet.
It is built from `listDisruptions()` like the JSON feed, statically, and holds
no derived value: no score, rank or count. `/data` describes the files, how
fresh they are and how to cite them, and states no figure (Rule 1). It is in
the footer's "The record" group, so the sitemap picks it up with no edit.

### The register and the Mancalë Index link to each other, and only link

`src/lib/indicators/mancale-places.ts` is the single join between a register
entry's `places` and the index's chokepoint ids (the only difference is
`malacca` = `singapore-strait`); the Mancalë map reads it too. A register entry
page shows a box linking to each chokepoint it names that the index scores, and
`/mancale/[id]` lists the open register entries that name its place, as titles,
status words and review dates. Neither direction carries a Mancalë label or
figure off `/mancale`, and the register's assessments never feed the index.

### Follow feeds (26 November 2026): `/follow`

The first working piece of Novus Data Alerts, built without the service §14.2
describes, because a feed needs nothing stored: the reader's feed reader keeps
the list of what they follow. `src/lib/follow.ts` builds RSS 2.0 for the whole
register (`/disruptions/feed.xml`), one company or sector
(`/entities/<id>/feed.xml`), one industry, meaning an entity's `sector`
(`/follow/industry/<slug>/feed.xml`), and one place in an entry's `places`
(`/follow/place/<id>/feed.xml`). All are static; `/privacy` is unchanged.

**A feed reader sees a change through the `<guid>`, and the guid is built only
from values a person wrote.** On a company or sector feed it is the
disruption, its status, and that name's severity, confidence and `asOf`; on
the other feeds it is the disruption, its status, its strongest severity and
a fingerprint of the ids it reaches. So a new entry, a status change, a
revised assessment or a company added shows up as a new item, and a review
that changes none of those does not. That is the first version `/alerts`
promised, and it invents no events (the reason `/register.json` is state, not
an event log). Guids are tag URIs, not addresses; an item's `<pubDate>` is
the record's own date (`asOf` or the review date), never the build date.
Do not add a figure to an item: a feed travels without its page.

### `/register.json`

JSON Feed 1.1 of the register. This is the seam described in §14.2, and it is
**the register rather than the briefings** because alerts do not fire on
newsletters — they fire on a disruption opening, escalating or being
re-reviewed.

**Items are current state, not events.** There is no event log in this
repository: a register entry is a file holding the assessment as it stands, not
a history of how it got there. Emitting `opened` / `escalated` transitions would
mean inventing events nobody recorded. So a watcher diffs instead — it keeps the
last `date_modified` and `_novus.severity` it saw per `id` and fires when an id
is new or either value moves. Every value it compares is one a human wrote and
dated.

`_novus.entities` carries the entity ids reached, which is what lets a watcher
match a disruption against a reader's `watchlist.entityIds` (§6b) and link
straight to `/entities/<id>`. That closes the loop between the three layers.

**`_novus.entityNames` maps those same ids to display names**, and it exists
because building the alerts prototype made the gap obvious. `entities` stays a
plain id array — matching a watchlist is the common case and an array of
strings is the cheapest thing to intersect — but a notification has to name
something a person recognises, and a client holding ids alone has two bad
options: title-case the slug, which gets "Bhp Group" wrong the first time it
matters, or fetch one entity page per id on every poll. It is a map rather than
a parallel array so it cannot fall out of order with `entities`, and so a
consumer that does not need names can ignore one key.

Nothing else in the feed is derived. `severity` is a real maximum across the
open exposures rather than a blend, matching the entity pages; there is no
composite score, no trend and no count-based ranking, because a number that
travels without its page is read with far less care than one sitting next to
its sources.

It is statically generated (`dynamic = 'force-static'`) like everything else.

**Feed discovery is a `<link>` in the root layout's tree, not
`metadata.alternates.types` — and that is not a style preference.** Declaring it
as metadata looked correct and rendered nothing: Next merges metadata per
top-level field, so any page that sets its own `alternates` replaces the
layout's object wholesale and takes `types` with it. Every page here sets
`canonical`, so the feed link never appeared on a single route. Declared as an
element instead, React hoists it into `<head>` everywhere. **Do not "tidy" it
back into metadata** — it fails silently, on every page, with nothing in the
build output to say so.

## 6d. The live layer, and per-vessel records

`src/lib/live/` reads public feeds for `/monitor` and `/live.json`, both
hidden behind `monitorEnabled` (`src/config/launch.ts`). Its rules are in the
header of `src/lib/live/types.ts`: a reading's age comes from a timestamp
inside the upstream data, never from when our code ran, and a reading that
failed carries no data and no stale placeholder. `monitor/page.tsx` and
`sources/gdelt.ts` cite "§6d findings" from the first real GDELT runs; those
findings were never written into this file and are not reconstructed here.
Add them if someone has them.

### Per-vessel records (27 November 2026, data layer only)

Part 1 of a vessel map (`docs/vessels-part-1.md`). **Nothing visible was
built.** What exists:

- **The sample.** `sources/ais.ts` still opens one socket per regeneration
  and listens 30 seconds. It now also subscribes to static messages
  (`ShipStaticData`, Class B `StaticDataReport`) and keeps, per MMSI, the
  latest position heard inside a box and any static attributes. **The
  chokepoint counts are made by exactly the old code**: static messages are
  diverted before it, and `scripts/tests/vessels.ts` holds a copy of the
  accumulator from 951df0c and proves the counts match. `/live.json`'s shape
  is unchanged: vessels never enter `AisData`.
- **Pure tables** in `src/lib/live/vessels.ts`: a coarse category from the
  AIS ship-type code (cited to the GPSD AIVDM document, which reproduces
  ITU-R M.1371), MMSI validation, "flag (from MMSI)", and a sanitiser for
  crew-typed text. The MID → country table (`mid-table.ts`) is **empty** until
  `scripts/build-mid-table.ts` is run against the ITU's own page, so every
  flag is null in this build.
- **The hidden feed** `/vessels.json`: `force-static`, literal
  `revalidate = 900`, 404 unless `monitorEnabled`. At most 400 vessels per box
  and 2,000 in all, under way first then lowest MMSI, and the number left out
  is always reported (`capped`). `caveats` travels with the data.
- **The registry** (`src/lib/live/registry/`), chosen by `VESSEL_STORE`:
  `none` (default), `memory` (development) or `supabase` (table
  `vessel_static`, DEPLOY.md "Vessel registry (optional)"). It exists only so
  a ship's type survives between samples. A registry that is down or
  misconfigured degrades to `none` with a note and never fails the reading.

Rules that hold this together:

1. **Static attributes only, never a track.** The registry stores name, call
   sign, IMO, ship type and when they were broadcast. No position, course,
   speed or box, not now and not as a convenience. `VesselStatic` has no field
   for one.
2. **No cargo, owner or operator claims from AIS.** AIS carries none. The
   hazard digit of a type code is not a cargo. Company names belong to the
   register (and to a sourced carrier table in a later part), never to a ship
   in this layer.
3. **Unknown is a displayed state.** A type not heard is `unknown`; a MID not
   in the table is `null`. Neither is ever guessed.
4. **Crew text is untrusted.** Names and call signs are sanitised, but are
   still radio input: never `dangerouslySetInnerHTML`, never into a URL or
   query without encoding.
5. **Every AIS caveat travels with per-vessel output**: no signal is not no
   ship; stationary vessels are undercounted; coverage is terrestrial.

**Part 2 (28 November 2026)** draws this on `/monitor` ("The ships panel",
§6a). The page builds the vessel feed from the same AIS sample as its counts
(`readMonitor({ vessels: true })`, `getLiveSnapshotWithVessels`), so it still
opens one socket; `/live.json` does not ask for vessels and never touches the
registry.

Switching any of this on, or showing ships by name, is a decision for both
founders (DECISIONS.md, "Per-ship data on the monitor"). Switching the monitor
on is proposed in "Monitor switched on" (28 November 2026), where merging the
entry is the agreement. Until the first real capture (`npm run ais:capture`)
is read, the layer has only run on fixtures.

## 6e. Ripples: links between register entries (proposed 30 November 2026)

**Proposed, not settled.** See DECISIONS.md, "Ripples (proposed 30 November
2026)": merging the pull request that adds this section is the acceptance.

A register entry may say that it **leads to** or **worsens** another entry,
in a `leadsTo:` list in its frontmatter, and may list dated **milestones**
(what to watch). `/ripples` draws the linked entries as chains; each entry
page shows "Knock-on effects" (comes from, leads to) and "What to watch".

### A link is a claim, held to the exposure standard

Each link carries `to`, `relation` (`leads-to` or `worsens`), `confidence`,
`mechanism`, `asOf` and at least one followable source with a publisher.
`local-files.ts` refuses, with a warning that names the file and the target,
a link that:
- lacks any of those fields, or has a relation or confidence outside the lists;
- points at itself, or repeats a target the entry already links to;
- points at an id no register entry has (checked after every file is read);
- closes a cycle. The walk is deterministic (ids sorted, links in file
  order), so the same link is always the one refused, and the warning prints
  the whole loop.

A link to a resolved entry is kept: a disruption that has ended can still
have caused one that has not. The refusals show in `/debug/content` and
`npm run doctor` like any other register warning, and
`scripts/tests/ripples.ts` covers each one.

**The source must say the first disruption produced or deepened the second.**
Two facts that sit side by side in one article are not a link. Where the
source implies the step but does not state it, the link is `inferred`, and
the mechanism says which step is the inference. This is why several links
proposed for launch were dropped; the reasons are in the commit bodies and
the pull request.

### Milestones

`date`, `what` and a source, each required; sorted by date. A milestone is a
date the source prints, never one worked out. A date whose year no source
gives is dropped, not guessed. On a static page "passed" is judged at build
time, so the absolute date is the thing to trust.

### What the pages may and may not do

- **No totals along a chain.** "Who it reaches along this chain" lists each
  entry's own claim on an entity (severity, confidence, date) one by one. A
  "high" from one entry and a "low" from another are two assessments; adding
  them would invent a third. There is no chain score.
- **No figures in the components.** The relation is a word, confidence is
  carried twice (line style and words, and in words again under forced colours),
  and the arrow is `aria-hidden`.
- **A node reached by two paths is drawn once**, in the column of its
  shortest path from a cause; opening its card lists every link into it.
- **The layout (v1.1, 1 December 2026, from Gavin's review).** Each chain is
  a flow in columns: Cause, First effects, Knock-on effects, Who's hit, side
  by side from lg up and stacked top to bottom below it. A card shows only
  the entry's title and status (and "Inferred link" when every link into it
  is inferred); the mechanism, confidence, date and sources open on tap with
  plain `<details>`. Who's hit is grouped by the step whose entry names the
  entity, each group closed by default, and every claim names its entry in
  full, never by its short label.
- **The summary line.** The chain's headline is the anchor entry's
  `rippleSummary`: one sentence in words that states only what the entry's
  sourced links say. The loader drops one that carries a digit, so a figure
  can never sit on `/ripples` without its source and date. A chain without
  one falls back to the anchor's title.
- **Smaller chains.** A chain of one link is not drawn as a flow; it is one
  line under "Smaller chains", with the mechanism and sources on tap.
- **Server components only.** `/ripples` ships no client JavaScript, and no
  client component imports `@/lib/disruptions` (the layer index); the
  components import types from `@/lib/disruptions/types` only.

### Staleness

A link carries its own `asOf`, but for v1 it is reviewed with the entry it
sits on: the entry's 21-day window covers its links. Whether a link should
go stale on its own date is open (DECISIONS.md).

### In `/register.json`

`_novus.leadsTo` lists `{ to, relation }` and `_novus.milestones` lists
`{ date, what }`. The follow feeds (§6c) do not include links yet; adding
them would change item guids, so it is open (DECISIONS.md).

## 7. Dependencies

Runtime: `gray-matter`, `clsx`, `@tailwindcss/typography`, and — only because
accounts were authorised (§13) — `@supabase/supabase-js` and `@supabase/ssr`.

The Supabase packages were added under Rule 4 with the author's explicit
instruction to build sign-in. They are the *only* reason a database client
appears in a project that otherwise forbids one, and they are loaded through
dynamic `import()` at every call site, so a build with `ACCOUNT_STORE` unset
never pulls them into its graph.

**There is no charting library and there should not be one.** The exposure chart
is a `<table>` of styled cells, which is why each cell can be a link, hold
visually-hidden text and take keyboard focus. A canvas or SVG chart library
would lose all three and add a client bundle to a page that currently ships no
JavaScript at all.
Dev (sync script and review tooling only): `fast-xml-parser`, `sanitize-html`,
`@types/sanitize-html`, `tsx`.

Forbidden without asking: any UI kit, animation library, state library, CMS,
any *further* database client, `moment`/`date-fns` (use `Intl.DateTimeFormat`),
analytics package, test framework, MDX tooling, or icon library.

## 8. The publishing workflow

This is the one recurring manual step in the project.

```
1. Write and send the issue in Beehiiv, as normal.
2. npm run sync-issues
3. Review the new file in content/issues/ — check the HTML converted cleanly.
4. git add content/issues/ && git commit -m "content: add issue N"
5. git push   (Vercel deploys automatically)
```

**Sync promptly after each send.** An issue that falls out of the feed window
before syncing is not recoverable by the script and has to be copied by hand.

**Articles and long-term reviews follow the same steps**, written in the house
format in `WRITING.md` and tagged **Article** or **Long-term review** in
Beehiiv; the tag is what files them under `/articles` (`KIND_TAGS` in
`src/lib/content/types.ts`), and an untagged post becomes a briefing. When
helping write one, hold it to that file: the research sheet comes first, the
analysis is the author's, and every company named carries the same mechanism,
confidence and source the register requires. `/articles` is gated off by
`articlesEnabled` in `src/config/launch.ts` until both founders agree.

**Any post can go on the map.** Tag a chokepoint in Beehiiv (the tags are
listed in WRITING.md §7) and the post appears in that place's card on the home
page map, briefings included. Still no hand-edit: the tag arrives with the
sync.

**The Mancalë Index, weekly (added 21 October 2026).** IMF PortWatch
publishes new ship data on Tuesdays. Once a week after that:

```
1. npm run mancale            downloads ship and news data, writes content/indicators/mancale.json
                              and adds one line to mancale-ledger.json (the labels of the latest week)
2. Read the summary it prints (each chokepoint's reading, and any that changed)
3. git add content/indicators/ && git commit -m "mancale: week of <date>"
4. git push                   (Vercel deploys; /mancale and /mancale/scorecard are rebuilt)
```

The ledger line is what lets the scorecard (§14.1) say a call was recorded as it
happened. It counts as recorded only if it is written within 10 days of the week
ending, so a refresh that slips past that is still safe, but the calls from that
week are listed as found afterwards. A ledger line is never edited, and the script
refuses to run if the file no longer validates. `npm run mancale -- --ledger-only`
records the latest week from the data already on disk, with no download.

The news download is slow on purpose (GDELT asks for one request every five
seconds) and resumable: if it stops, run it again. `--ships-csv <file>` reads
a CSV downloaded by hand from portwatch.imf.org instead of the API — the IMF's
terms say automated bulk download needs its permission, so use it until
copyright@imf.org has confirmed. Skipping a week is safe: the page states the
as-of date and says when it is more than three weeks old. It is not a
scheduled job, because §13 keeps those out of this repository.

**Filing Watch (added 26 November 2026).** The register's strongest
confidence level is `reported`: the company said it. Public companies say a
great deal in their filings, so once a fortnight or so:

```
1. npm run filing-watch -- --excerpts        leads from the last 45 days, one per company per entry
2. Read each lead's passage. Keep it only if the company says how the problem
   reaches it (higher costs, delays, a curtailment, a shortage it has had).
   A problem listed among generic forward-looking risks is not an exposure.
3. Add the exposure to the entry by hand: confidence "reported" when the
   company names the problem, "inferred" when it describes the effect but not
   the cause; the filing (its sec.gov address) as the source; the filing
   date as asOf; the ticker only if it matches the SEC's company_tickers.json.
4. npm run doctor, commit, push.
```

`scripts/filing-watch-terms.ts` says which phrases are searched for each
entry; an entry not listed there is not swept. The script never writes to
`content/` (scripts/lib/cli.ts rule 2): a person decides what is an exposure.
EDGAR is a US Government source with no key; the script names itself with
the contact address and keeps well under the SEC's fair-access rate. It only
sees companies that file with the SEC, so an empty result is not evidence that
nobody is exposed.

**Subscribing by email (temporary, 15 October 2026).** While `subscribeVia`
in `src/config/launch.ts` is `'mailto'`, every subscribe button opens an email
to `NEXT_PUBLIC_CONTACT_EMAIL` (built once in `src/lib/subscribe.ts`) and the
editor adds the sender to Beehiiv by hand. Nothing is stored on the site, so
§13 and §14.2 are unchanged; an on-site form was considered and not adopted
(DECISIONS.md). Set it back to `'beehiiv-link'` once Beehiiv's own sign-up is
shown to work.

## 9. Design tokens

Defined in `src/app/globals.css`, derived from the Novus Data logo's navy.

### Light, amended by the author (4 October 2026)

The site was dark throughout, and an earlier version of this section called
that settled. The author asked for a light site instead. The reasoning that
holds it: the site is laid out as a newspaper (nameplate, ruled story boxes,
kickers), and a paper is dark ink on light stock. A navy ground was the one
thing still arguing with that.

The hues did not change; their roles did. The logo's navy moved from the
ground to the type. The page ground is a pale paper, and every story box is
white on it, so the box still reads as a backing.

| Token | Hex | Role | On a box (`--surface`) |
|---|---|---|---|
| `--ink` | `#F6F5F1` | Page ground (name kept; see below) | — |
| `--surface` | `#FFFFFF` | Story boxes, raised panels | — |
| `--surface-2` | `#EEEDE7` | Hover / secondary raised | — |
| `--border` | `rgba(11,18,38,0.12)` | Default hairline | — |
| `--border-strong` | `#C5C9D3` | Box frames, emphasised division | — |
| `--text` | `#0B1226` | Primary text | 18.6:1 |
| `--text-muted` | `#565B69` | Metadata, secondary text | 6.8:1 |
| `--accent` | `#4C618A` | **Structural** — rules, fills, non-text marks | 6.2:1 |
| `--accent-text` | `#2F4672` | Links, focus rings, interactive text | 9.4:1 |

**`--ink` is the paper now, and keeps its name on purpose.** Renaming it would
touch every `bg-ink` utility for no change in behaviour. Read it as "the page
ground".

**`--accent` stays structural.** On this ground it would pass AA for text, but
links and controls use `--accent-text` so they stay distinguishable from rules
and fills. Do not start using `--accent` for text because it now passes.

**One theme, no toggle.** §13 still forbids a dark/light mode toggle. The site
is light everywhere, issue pages included. Long-form legibility is handled by
type: body at `1.125rem` / `1.7` in `--text`, measure capped at 66ch.

**The social cards and icons follow the site.** `ogColors` in `src/lib/og.ts`
repeats these values, because generated images cannot read the CSS. Change
both together.

### Typography — amended by the author

This amendment left the palette alone. The **typefaces and the type scale were
replaced** on the author's instruction: the site was reading as generated
rather than as a publication, and the brief is a classic financial paper.

| Role | Was | Now |
|---|---|---|
| Editorial — headlines, ledes, summaries, issue bodies | Source Serif 4 | **Newsreader** |
| Interface — navigation, labels, metadata, buttons | Inter | **Libre Franklin** |

Three things about this, all of which are load-bearing:

1. **The serif/sans split is a division of labour, not decoration.** On a news
   page the serif is what you *read* and the sans is what you *operate*. So
   `p`, `li`, `blockquote`, `figcaption` and `dd` take the serif in
   `@layer base`; navigation, buttons, labels, table headers and `.text-meta`
   take the sans back. **A publication that sets its body copy in a UI sans
   reads as a web app about finance rather than as a financial publication** —
   that single choice was the loudest tell.
2. **Inter is the AI-default sans.** It is the face a generated page reaches
   for. Reintroducing it undoes the point of this change.
3. **The scale was pulled down, not just re-lettered.** The old top end
   (`4.125rem` display, `2.75rem` title) is landing-page scale; it made an
   index page shout. A broadsheet reserves its largest size for the lead story
   and sets everything else close to the text. Display now tops out at
   `3.25rem` and title at `2.125rem`, with looser tracking because Newsreader
   is drawn more openly than the old face and over-tightened at the old values.

**Density is part of the same change.** Section rhythm went from
`mt-20 sm:mt-28` to `mt-12 sm:mt-16` and register rows from `py-6` to `py-4`,
which fits roughly half again as much on a screen. Generous whitespace is the
other loud tell; a financial paper is dense because its readers are scanning.

**Two pieces of newspaper furniture** are defined in `globals.css` and should
be used rather than reinvented:

- `.kicker` — the small letterspaced uppercase label above a headline that says
  what *kind* of thing follows. It does a coloured pill's job but belongs to
  print. Use `.kicker-muted` where it should recede. **It is editorial
  furniture, not a general small-text style** — do not apply it to form labels
  or inline metadata.
- `.section-rule` — a 2px rule that opens a band of the page. Hairlines divide
  items; this divides sections. Having both is what gives a broadsheet its
  structure.

`PageHeader` now closes with a rule. The earlier note that "a rule under every
page title is decoration" holds for a web page, but a masthead is exactly where
a rule carries meaning: it closes the title block and opens the content.

### The story box — amended by the author (29 September 2026)

The author's brief: the site "looks too vibe coded", and text should sit on a
backing, in a boxed-article format. So **text no longer floats on the page
ground.**
Every block of reading text sits in a story box, `StoryBox` in
`src/components/story-box.tsx`, styled by `.story` in `globals.css`:

- **One grammar:** kicker, headline, optional deck, body, footer, in that
  order. Links, dates and counts go in the footer, where a paper puts a
  story's dateline. `story-lead` is the heavier-ruled main story;
  `story-compact` is a rail or list box.
- **Square corners, no shadow, a 2px `--accent` top rule** (4px on the lead)
  and a `--border-strong` frame. A rounded card with a drop shadow is the
  default component of a generated page; a ruled box is what a newspaper
  uses. Do not round it or add a shadow in a polish pass.
- **`.story` is in `@layer components` on purpose**, so a utility at the call
  site (a column span, `gap-0`) still wins. This is the opposite of
  `.prose-novus`, and for the opposite reason: nothing needs to beat `.story`.
- **The home page is a front page, not a landing page.** A nameplate (the
  page's `h1`, closed by a double rule), a lead story with a rail beside it,
  then labelled bands of boxes (`SectionLabel`). The lead is chosen, never
  written: the top open register entry, else the latest briefing, else the
  case for the site. The hero, the two call-to-action buttons, "What we do",
  the four equal pillars and the decorative grid-line backdrop (`.grid-field`)
  were the template tells and are gone. Do not bring back a hero.
- **The explainer lead has one footer link, not buttons.** When the register
  and the archive are both empty, the case for the site leads, and it is the
  first thing every visitor sees. Two buttons under a tagline is the hero
  again, boxed. It ends in a text link like every other box.
- **A full-width box spans at `md` too.** The home page's bands are two
  columns at `md` and twelve at `lg`, so a box that spans the band uses
  `FULL_WIDTH` (`md:col-span-2 lg:col-span-12`). With `lg:col-span-12` alone it
  sits in half the row between 768 and 1023px with the other half empty.
- **A front-page box is a headline and one sentence** (amended by the author,
  5 October 2026: the page was "too wordy"). The explanation lives on the page
  the box links to: Coverage lists topic titles only, and `/coverage` says why
  each matters. The "Who it is written for" band was cut for the same reason;
  the footer carries the disclaimer it repeated. The sign-in box shows only
  once accounts are live. At this cut the empty-register front page was about
  270 words, down from about 790.
- **Lists stay one object.** The briefing archive is one box with hairlines
  between issues (a sequence reads as aligned columns); the register is one
  box per entry (each entry is a story).
- **Buttons come in three weights** (`src/components/action.tsx`, 27 October
  2026). `primary` is solid navy (`--accent-text`, the link colour, 9.4:1 against
  white) and is for the one thing the site wants a reader to do: subscribe.
  `secondary` is the old outlined box on `--surface-2`, for "read this story"
  links inside a box. `quiet` is a hairline outline for a third option. Two solid
  buttons on one screen would compete, so the lead story's links are not
  primary. The button says "Get the free briefing", not "Subscribe on Beehiiv":
  it names what the reader gets, not the vendor. (The mailto fallback still says
  "Subscribe by email".)
- **Print:** surfaces already collapse to white, so a box prints as a grey
  frame with its accent top rule. Compact boxes do not split across pages.

Tailwind utility names map onto these: `bg-ink`, `bg-surface`, `bg-surface-2`,
`text-fg`, `text-muted`, `text-link`, `border-hairline`, `border-rule`,
`border-accent`.

### The visual refresh — 27 October 2026

Drafted by Gavin's Claude and put to Alex as a pull request (the site's code is
Alex's call; see DECISIONS.md). Scored before and after against
`DESIGN-RUBRIC.md`, which a later visual change should be too. What changed, and
the reasons that should stop it being undone in a polish pass:

- **No box sits beside an empty gap.** Grid rows stretch their boxes to the
  tallest one, so a short box beside a tall one reads as a hole. The fixes use
  content, not CSS: the rail beside the lead holds the latest briefing, the other
  open entries (headlines only; the summary is on the entry page) and the
  mission, all derived; the exposure rows run in three columns across the full
  width; articles run in three columns. If a band is ever one narrow box beside
  a tall one again, change the content or the layout, not `self-start`.
- **The subscribe strip** above the lead is one row (`SubscribePanel strip`),
  down from a compact box about as tall as the lead's headline on a phone. It
  keeps the earlier reasoning that a phone reader's first screen shows the way
  in. The header has a filled Subscribe button from `lg`; at 768px the seven
  links already fill the row, so below `lg` the mobile menu and the strip carry
  it.
- **Status is a bordered label** (`StatusBadge`, 2px corners, not a pill), still
  always with its word. **Severity in a row is a three-segment meter**
  (`SeverityMeter`, one to three segments filled in the severity's colour, built
  on `.exposure-cell` so the texture channel comes with it), still always with
  its word. The chart itself is unchanged.
- **The nameplate carries a dateline**: "Register reviewed <date> · Latest
  briefing <date>", both read from the data. Absolute dates only, for the
  reason in §6a: a relative date would freeze at build and understate its age.
  Home-page card footers use the short mono date (`13 Oct 2026`) throughout;
  entry and article pages keep the long form.
- **Navigation.** The header says "Mancalë Index" from `lg` (the suffix is
  `NavItem.suffix`, hidden below `lg` where there is no room). The footer is
  three headed lists (`footerGroups` in `src/config/nav.ts`); `footerNav` is
  derived from them so the sitemap cannot drift.
- **The exposure boxes link to the published method** (`/about#method`), so a
  claim and the standard it is held to are one click apart.
- **Spelling is not changed.** The site is British English (forced-labour,
  fertiliser); slugs are permanent URLs and article bodies are synced from
  Beehiiv, so a global change would break links or be undone by the next sync.
- **Not done, and why.** A big-figure callout (Rule 1: no stat blocks). Unboxing
  the secondary content (the author's 29 September decision). A logo (there is
  no file, and the brief forbids approximating one). New social images (they
  exist).
- **Typography note.** The table below describes Newsreader and Libre Franklin;
  the live site sets IBM Plex Sans and Plex Mono (`src/app/layout.tsx`, comments
  in `globals.css`). The table predates that change and was not rewritten here.

## 10. Feed findings

**Update, 26 October 2026.** The newsletter moved to a different Beehiiv
account (`alexs-newsletter-408c44.beehiiv.com`) and its feed is now
`https://rss.beehiiv.com/feeds/Al3vKLY95D.xml`; sync from that one. It returns
full post HTML in `content:encoded`, so question 2 below is answered: yes.
The first account's feed (`q2HQCm9T6z`) still answers but has no items. What
follows is the original record, kept as written.

**Checked on 3 October 2026.** The publication's public feed,
`https://rss.beehiiv.com/feeds/q2HQCm9T6z.xml`, returns HTTP 200 and a valid RSS
channel, but no published issues. The remaining checks require the first issue:

1. How many `<item>` elements the feed returns — **0 at this check**.
2. Whether `content:encoded` carries full post HTML or only a summary — **unknown**.
   Run `npm run sync-issues -- --dry-run` after the first issue is published.
   The sync reports `has no content:encoded body` and exits nonzero before any
   writes if a pending issue has no usable body; it never substitutes a summary.
3. The exact format of `<link>` values — **unknown**; slug derivation takes the
   final path segment and falls back to slugifying the title.
4. Whether `<enclosure>` or `media:content` supplies a cover image — **unknown**;
   the script reads `enclosure`, `media:content` and `media:thumbnail`, in that order.

The script was verified end to end against a local feed server reproducing a
Beehiiv-shaped feed (CDATA titles, `content:encoded` bodies, enclosures,
categories, a summary-only item). **Run it against the real feed and record the
four answers here.**

## 11. Environment variables

| Key | Purpose | Required | Read by |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin | No — falls back to `$VERCEL_URL`, then localhost | Site |
| `NEXT_PUBLIC_BEEHIIV_SUBSCRIBE_URL` | Subscribe destination | **Yes, before launch** | Site |
| `NEXT_PUBLIC_BEEHIIV_HOME_URL` | Footer link to the publication | No | Site |
| `NEXT_PUBLIC_BEEHIIV_FEED_URL` | Footer RSS link for readers | No | Site |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact address | **Yes, before launch** | Site |
| `CONTENT_SOURCE` | `local` (default) or `fixtures` | No | Site |
| `ACCOUNT_STORE` | `none` (default), `memory` (dev) or `supabase` | No — unset means no accounts | Site |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Only with `ACCOUNT_STORE=supabase` | Site |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key. Public by design — RLS is the guard | Only with `ACCOUNT_STORE=supabase` | Site |
| `SUPABASE_SERVICE_ROLE_KEY` | Deletes from `auth.users`; reads and writes the optional vessel registry (§6d). **Bypasses all RLS — never `NEXT_PUBLIC_`** | Only to delete accounts, or with `VESSEL_STORE=supabase` | **Server only** |
| `NOVUS_ALLOW_INCOMPLETE` | Allows a production build with unanswered inputs | No — **never set on Vercel** | Site |
| `NOVUS_CONTENT_DIR` | Overrides the issue archive directory | No — review tooling only, **never set on Vercel** | Site |
| `NOVUS_DISRUPTIONS_DIR` | Overrides the register directory | No — review tooling only, **never set on Vercel** | Site |
| `AISSTREAM_API_KEY` | Chokepoint vessel counts and `/vessels.json` (§6d). **Never `NEXT_PUBLIC_`** | No — that panel says "not switched on yet" | **Server only** |
| `VESSEL_STORE` | `none` (default), `memory` (dev) or `supabase`: the vessel static-data registry (§6d) | No — unset means no registry | **Server only** |
| `NOVUS_CARRIERS_DIR` | Overrides the carrier fleet list directory | No — tests and review tooling only, **never set on Vercel** | Site |
| `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` | Aircraft at air-cargo hubs on `/monitor` (§6a). **Never `NEXT_PUBLIC_`**; terms unconfirmed, DEPLOY.md Part 5c | No — the section says "not switched on yet" | **Server only** |
| `BEEHIIV_RSS_URL` | The feed to sync from | Only to run the sync | **Sync script only** — not needed on Vercel |

## 12. Commands

```
npm run doctor           where the project stands + the next action (--next, --strict)
npm run new-disruption   scaffold a register entry (--template for a blank file)
npm run review           the register review worklist (--due for what is due)
npm run check            typecheck + lint + doctor
npm run dev              development server
npm run dev:demo         development server against the sample archive and register
npm run build            production build (strict — fails on unanswered inputs)
npm run typecheck        tsc --noEmit
npm run lint             eslint
npm run sync-issues      pull new issues from Beehiiv
npm run mancale          weekly refresh of the Mancalë Index data and ledger (§8; --ledger-only skips the download)
npm run filing-watch     SEC filings that name a register problem, as a worklist (§8; --excerpts, --since, --entry)
npm run ais:capture      raw AISStream messages to a git-ignored file, to check the shape by hand (§6d)
npm run carriers:import  turn a fleet list saved from a carrier's own page into content/carriers/<id>.json (DEPLOY.md Part 5b)
npm run test:regressions the regression cases, including the scorecard arithmetic
npm run preview          build the single-file review preview
```

The first three are author tooling, added because the information they surface
already existed but needed a dev server and a browser to read. **`doctor` reads
the same `INPUT_LEDGER` the build refuses on**, so the two cannot drift.

**`new-disruption` duplicates the loader's validation on purpose**, because the
register's strictness fails *silently on the page* — an exposure missing one of
its four required fields simply does not render. If
`src/lib/disruptions/sources/local-files.ts` ever changes what it enforces,
change `scripts/new-disruption.ts` in the same commit. A scaffolder that writes
files the loader rejects is worse than no scaffolder.

## 13. Out of scope for this repository

Do not build, scaffold or stub: gated content; payments or paid
tiers; a CMS or admin interface; self-hosted email or subscriber
management; **live market-data APIs or price feeds**; search, tag filtering or
comments; analytics or tracking; a test framework; a custom email capture form;
MDX tooling; a scheduled sync workflow; a mobile app, a
native client or push notifications; a dark/light mode toggle.

### Amended by the author: accounts, and the backend they need

This section used to forbid "a database... or any backend endpoint" outright,
and the site was purely static. The author asked for sign-in to be built, so
that is now **narrowly** permitted, on these terms:

- **The reading site stays static.** The register, the exposure chart, the
  entity pages, the briefings, the home page and the feed are all still
  prerendered and ship no session-dependent markup. Only `/account` and
  `/auth/*` are dynamic, and they are dynamic because they await `cookies()`.
  **If a static page ever starts reading the session, that is a regression** —
  the home page's signed-in state is resolved client-side after mount
  specifically to avoid it.
- **No data is stored in this repository.** Supabase holds the rows. §6b rule 2
  is unchanged and is not negotiable.
- **The alerting service is still out of scope here.** The watcher that polls
  `/register.json`, decides who to notify and sends is a separate service, for
  the reason in §14.2: it is the component that has to stay up, and merging it
  into the publication makes every notification change a deploy of the website.

What this amendment does **not** license: gated content (nothing on this site is
withheld from signed-out readers), payments, an admin interface, or storing
anything about a reader beyond what `/privacy` enumerates.

**`/privacy` was rewritten in the same change**, as §14.2 required — not
afterwards. It now lists exactly what an account holds, and it describes the
un-configured deployment accurately too.

**The sign-in panel.** `src/components/sign-in-panel.tsx` is now real when
`ACCOUNT_STORE=supabase`, and keeps its honest pre-launch behaviour otherwise —
it sends nothing and says so, before and after a submit attempt, so a
deployment without a Supabase project still cannot mislead anyone. The password
field is **gone in both states**, because sign-in is a magic link and no
password exists to collect.

**Superseded:** an earlier version of this file said "no dashboards or charts,
this is not a data product yet". That is no longer true — the register and the
exposure chart *are* the product. What remains out of scope is **live market
data**: a price, a rate or an index pulled from a feed and shown as current. The
site publishes assessments with an as-of date, not a ticker.

**Proposed amendment, 28 November 2026 — the monitor (not yet accepted by the
author; merging the change that adds this paragraph is the acceptance).** Two
lines above are relaxed for `/monitor` only:

- **Prices.** The monitor shows five FRED series (Brent, WTI, Henry Hub gas, US
  retail diesel and the broad dollar index), produced by the US Energy
  Information Administration and the Federal Reserve Board. They are daily or
  weekly values published about a business day or more after the fact; each
  shows its observation date and the page says none is a live quote
  (`sources/fred.ts`), so nothing is presented as a current price. Share prices,
  exchange prices and anything a free API tier forbids showing publicly stay out
  of scope (Finnhub is off: DEPLOY.md Part 6).
- **Filters.** The ships panel filters ships by type, whether under way, flag
  (from MMSI), name or MMSI, and carrier list. It is the one search on the site
  and does not license search or tag filtering anywhere else.
- **A feed whose terms the site cannot meet is switched off by a flag**, not
  shown with a note: `airEnabled` for OpenSky and `weatherEnabled` for
  Open-Meteo, whose free API is for non-commercial use only.

The alerts app is a real, stated direction — the seam is documented in §14.2 and
nothing here forecloses it. It is still out of scope for *this repository*,
because its state is per-user and mutable and this repo is a static site.

**Vercel's Hobby tier is non-commercial-use only.** The site as specified — free
newsletter, no transactions — is compliant. Paid subscriptions or ads would
require a Pro plan.

If a task appears to need any of the above, stop and ask.

## 14. Phase 2 seams

Documented intent. **None of this is coded, and none of it should be coded until
issues are publishing on a schedule.** The point of writing it down now is that
two decisions in v1 were made to keep these doors open, and a later change that
closes them would be expensive to undo.

### 14.1 The indicators layer

The register layer in `src/lib/disruptions/` is the first instance of this
pattern and proves it works. When *live indicator data* arrives — a freight
rate, a transit count, a price — it becomes a **third** typed layer at
`src/lib/indicators/`, built the same way. It must **not** be bolted onto either
existing layer: a document, a tracked assessment and a time series have
different shapes, different refresh characteristics and different failure modes.

Every indicator needs three things decided before the first one is drawn: a
**source**, an **as-of timestamp**, and a **defined behaviour when stale**.

**Built for one indicator, 21 October 2026: the Mancalë Index** (`/mancale`).
It is weekly, not live, and it answers the three questions in code:

- **Source:** every chokepoint carries the IMF PortWatch citation, and the
  GDELT citation once its news volume has been collected. The page states the
  transformation ("weekly averages and scores calculated by Novus Data"), which
  the IMF's terms require.
- **As-of:** `dataThrough` is the last day inside the upstream ship data, never
  the day the refresh ran.
- **When stale:** more than 21 days old at build, the page says it had not
  been refreshed and prints the absolute date (the §6a phrasing, for the same
  reason).

`content/indicators/mancale.json` holds only sourced weekly averages.
`src/lib/indicators/mancale-method.ts` scores them at build time and is also
what the page prints as the method and what the refresh script uses, so the
three cannot drift (§14a). A change to the method changes its `version`. A
publication about supply chain disruption that shows last week's freight rate as
though it were today's would destroy more credibility than this whole site
builds.

**The scorecard, 25 October 2026** (`/mancale/scorecard`, same `mancaleEnabled`
gate). It tests whether the two sharpest labels (`reality-led`, "Ships ahead of
news", and `narrative-led`, "News ahead of ships") told a reader anything about
the next four weeks, using only Mancalë data, so it adds no new kind of data.
`src/lib/indicators/mancale-scorecard.ts` holds the logic and is pure; the page
prints its constants (`SCORECARD_METHOD`), so the two cannot drift.

- **A call is the first week of a run of the same label**, not every week of it,
  so one long episode is one observation.
- **Every result is set against the ordinary-week rate**, the same outcome
  measured from every week where the score that has to move started below 1. A
  rate means nothing without it.
- **Recorded versus found afterwards.** Only calls whose label was in a ledger
  line written within 10 days of the week ending are a forward test. The rest
  are in-sample, because the index's thresholds were chosen while looking at the
  same history, and the page says so. A recorded week that upstream data later
  rescores is listed as revised and left out of the counts.
- **No rate until 10 calls are settled**, shown with a Wilson 95% interval.
- **The constants (4 weeks, a move of 1 point, the ordinary-week rule, 10
  calls, 10 days) were fixed on 25 October 2026 before any result was
  calculated. Do not tune them to a result.** A change is a new
  `SCORECARD_METHOD.version`, and earlier counts stay under the old one.

Honest reading of the first run, so nobody oversells it: in the history,
"Ships ahead of news" was followed by the news catching up in 15 of 29 calls
(52%, range 34% to 69%) against 32% from an ordinary week, and "News ahead of
ships" by the ships following in 5 of 26 (19%, range 9% to 38%) against 17%.
That is in-sample and small, and the second result is no different from
chance. The forward record started with the week of 12 October 2026.

**Chokepoint pages, 4 November 2026** (same `mancaleEnabled`
gate). `/mancale/[id]` gives each chokepoint its own permanent URL and its own
share card (`opengraph-image.tsx` beside it), so a link to one chokepoint opens on
that chokepoint and previews as it. The routes are the chokepoints in
`content/indicators/mancale.json` (`generateStaticParams`, `dynamicParams =
false`), and the sitemap lists them from the same file, so a chokepoint added by
the weekly refresh arrives with no edit (Rule 6). The page renders
`ChokepointBox`, the component `/mancale` also renders, so the two cannot
describe a week differently (§14a). The card draws the last 52 weeks of flow
stress (solid) and attention (dashed), told apart by line style and a direct
label, never by colour alone, and prints the date the ship data runs to. A
chokepoint with no news volume draws the ship line only and says why. Link
descriptions carry words and dates, never a figure.

**Three more chokepoints and `scorecardHold`, 26 November 2026.** The Cape of
Good Hope, Gibraltar and Dover joined the original seven, and Malacca's news
is collected. A chokepoint whose config carries `scorecardHold` is scored and
shown in full but adds nothing to the scorecard's calls, its ordinary-week
rate or its revisions; the box on `/mancale` prints the reason. Every
chokepoint holding one had no news before that date, so no published count
moved. Taking a hold off is a scorecard change: give it a new
`SCORECARD_METHOD.version`.

### 14.2 An app with notifications

The stated direction is a Novus Data app that notifies readers. The site is
already shaped for it; keep it that way.

**What v1 already provides.** Notifications need stable identity and honest
timestamps, and the archive has both by design:

- `slug` is permanent and unique — enforced, not merely intended. It is a usable
  notification key, and one that already matches a public URL.
- `publishedAt` is ISO 8601 and is **never** substituted with today's date when
  missing. A notification pipeline can trust it or see that it is absent.
- `issueNumber` may be `null` and is never derived from position, so nothing
  renumbers under a client that has already stored an id.
- The content layer is a typed boundary, so a second consumer — an app's API —
  reads issues through the same contract rather than reaching into files.

**The machine-readable feed — now built, and not of the issues.** This said to
build `feed.json` from `listIssues()`. That was the wrong feed: alerts do not
fire on newsletters. `src/app/register.json/route.ts` emits the **register**
instead, which is the actual trigger source, and §6c records why its items are
state rather than events. The issues feed was built later, as `/feed.json`
(JSON Feed) and `/rss.xml` (RSS 2.0, for readers and aggregators that only
read RSS), both summaries only and both linking to the pages here; neither is
a prerequisite for the app.

**Where the app's state must NOT live.** Device tokens, per-reader preferences,
delivery logs and read receipts are mutable, per-user, privacy-bearing data. This
repository is a statically generated site with no database and no backend
endpoint, and that is a large part of why it is fast, cheap, auditable and
honest about collecting nothing (see `/privacy`). Do not add a database, an API
route that writes, or a subscriber table here.

The shape that keeps both halves simple:

```
this repo (static)            separate service              clients
  content/issues/  ──►  feed  ──►  watcher + registry  ──►  push / app
  (archive of record)             (tokens, prefs, log)
```

The service polls or is webhooked by the feed, owns the subscriber registry, and
sends. The site stays a publication. If the two are ever merged, every future
change to notification logic becomes a change to the thing that has to stay up.

**Two consequences worth knowing before starting.** Push notifications put a
name and a device identifier into a system that currently stores nothing — so
`/privacy` stops being accurate the moment that ships, and it must be rewritten
in the same change, not afterwards. And a notification is a far stronger claim on
attention than an email: an alert that turns out to be stale or wrong costs more
trust than the same error in an issue nobody was interrupted for. Alerting on
indicators (14.1) should therefore come **after** the indicators themselves have
been running visibly and correctly for a while.

### 14.3 Smaller deferred items

A scheduled GitHub Action could run `sync-issues` automatically.

**The CSP is now shipped, in report-only mode**, ahead of the cutover this
section originally waited for. The reasoning changed rather than the caution:
a report-only policy blocks nothing, so it is the tool for discovering the
unknown newsletter-CDN host rather than a guess that could break the site.
`next.config.ts` carries the policy and the two deliberate loosenings —
`script-src 'unsafe-inline'`, because a nonce would force every page dynamic
and break the static-rendering rule in §13, and an `img-src` with no CDN host,
which is the thing the report-only run exists to find out. Switch to the
enforcing header once the reports are quiet against real traffic. Analytics, search and tag filtering are
listed with their reasons in `HANDOFF.md`. None is coded.

## 14a. The published standard of proof

`/about#method` states, in public, exactly what an assessment must carry to
appear on the exposure chart, what each confidence level means, how the severity
scale is defined, and when an entry is treated as too old. `/about#corrections`
states how mistakes are handled.

This is not marketing copy. It is the checkable version of the claim the site
makes about itself, and it is the first thing a sceptical analyst will look for.
If the enforcement in `sources/local-files.ts` ever changes, **change this page
in the same commit** — a published standard the code does not actually enforce
is worse than no published standard.

### The scripts may import from `src/`, and the reverse is still forbidden

`no-restricted-imports` stops `src/` reaching into `scripts/`, because that
would give the website a runtime dependency on a build tool. The other direction
is fine and is how `doctor` and `review` stay honest: they read the real ledger
and the real register loader rather than a second copy of the rules. `tsx`
resolves the `@/*` alias from `tsconfig.json`, so scripts import exactly the way
the site does.

Two mechanical notes for anyone editing them. `tsx` compiles these files as
CommonJS, so **there is no top-level await** — each script wraps its work in
`main()`. And `.env.local` must be loaded *before* any module that captures an
environment variable at load time (`DISRUPTIONS_DIRECTORY` does), which is why
the site modules are pulled in with dynamic `import()` inside `main()` rather
than static imports that would hoist above the call.

## 15. Open questions and TODOs

Tracked in `HANDOFF.md`, which is the live list. In short: verifiable bio facts,
the contact address, the three Beehiiv URLs, the publishing
cadence, the real logo file, and confirmation of the drafted topic list and
methodology statement.

Launch decisions made so far, and the ones still open, are in @DECISIONS.md.
Read it before proposing a new section, a new kind of data, or anything
involving money.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
