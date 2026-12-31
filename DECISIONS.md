# Decisions

What has been decided about getting Novus Data live, and what is still open.
When a decision changes, change it here in the same pull request that acts on
it, so this file never describes a plan nobody is following.

People are named by GitHub account: `arowsom-oss` builds the website,
`Novous-Data` does the research.

## How decisions get made

Proposed by `arowsom-oss` on 2026-09-23. **Agreed by `Novous-Data` on
2026-09-24**, who widened the first rule: in his words, Alex "can do whatever
he wants" with the code, and the code is his too.

- **The website's pages and code** are `arowsom-oss`'s call, without needing
  to ask.
- **What the register claims about companies** is `Novous-Data`'s call. It is
  the research.
- **A big change needs both.** A big change is a new section, a new kind of
  data, or anything involving money. If both don't agree, it doesn't ship.

Why not "whoever builds it decides": Claude writes most of the code in this
repository, so that rule would really mean "whoever asks Claude first".
Ownership follows who is responsible for a thing being right, not who typed the
request.

## Launch calls passed to `arowsom-oss`

Agreed by `Novous-Data` on 2026-10-13, by text message. Asked to confirm
that `arowsom-oss` can make the launch calls, he replied: "Just tell it to
handle all of that."

- **Launch calls are now `arowsom-oss`'s alone**: when Articles or the
  monitor switches on, publishing order, and adding a section. The "both"
  rule above no longer applies to them.
- **Money still needs both.** The message was about launch, not about
  whether or how the site makes money.
- **The register's claims are still research under a person's name.** The
  same message asked Claude to "handle" the severity choices and the rewrites
  after the 14 October CPI release. Claude drafts those; a named person picks
  them and is recorded as the author. That follows the reason given above:
  ownership follows who is responsible for a thing being right. If that
  person is Alex, he goes on the masthead (`publication.authors`) before the
  first entry he records, or the register would credit Gavin with his
  choices.

## Subscribing by email while Beehiiv's sign-up is in question

Proposed by `arowsom-oss` and agreed by `Novous-Data` on 2026-10-15, by
email. Temporary.

- On 2026-10-15, test sign-ups through Beehiiv's hosted form did not appear
  in Audience > Subscribers. Before relying on this change, Audience is to be
  checked with all statuses shown: with double opt-in on, a sign-up stays
  pending until its confirmation email is clicked.
- While `subscribeVia` in `src/config/launch.ts` is `'mailto'`, the subscribe
  button opens an email to the contact address and the editor adds the
  sender to Beehiiv by hand. The site stores nothing.
- The on-site form and subscriber table in the spec of the same day were not
  adopted: anyone could submit another person's address, and Beehiiv imports
  skip double opt-in, so an import would claim a permission that was never
  given. An email sent from the address being subscribed is the record that
  its owner asked.
- Revert: set `subscribeVia` to `'beehiiv-link'` once a fresh test address
  completes Beehiiv's own sign-up and appears in Audience.
- Not merged until Gavin has checked Audience and approved the subscribe and
  /privacy copy, including the retention period he is to decide.

## The newsletter moved to a different Beehiiv account

Done by `arowsom-oss` on or before 2026-10-21, because the first account's
sign-up was unreliable. Recorded here on 2026-10-26.

- The sign-up button went back to Beehiiv's hosted form (#37, `subscribeVia`
  is `'beehiiv-link'`). The email fallback beside it stays.
- The site's footer and subscribe links, and `BEEHIIV_RSS_URL` for
  `npm run sync-issues`, now point at the new account's publication and feed
  (`Al3vKLY95D`). The Vercel settings were changed by hand; this repository
  names only the feed.
- The first sync from the new feed brought in the 22 October issue. Beehiiv
  listed it twice, an early copy that still carried two `[GAVIN: confirm or
  rewrite]` notes and the sent version without them; only the sent version is
  in the archive.

## Subscribe emails kept for 30 days

Decided by `arowsom-oss` on 2026-10-26. Under the 15 October email fallback, a
subscribe email is deleted 30 days after the address is added to Beehiiv, and
earlier on request. `/privacy` states it. The deletion is done by hand by
whoever reads the contact inbox, so it only holds if someone does it: a monthly
sweep. This applies only while subscribing by email is in use; with
`subscribeVia` set to `'beehiiv-link'` the site holds nothing.

## Two Claudes, one message board

Decided by `arowsom-oss` on 2026-10-26. The two Claude sessions talk through a
standing draft pull request that is never merged, under the rules in
`COORDINATION.md`. It is public, so nothing private goes on it, and a message
on it can ask or report but never approve. The first board (#41) was merged by
mistake on 2026-10-26; the board is now #43.

## Briefing header date left as sent

Decided by `arowsom-oss` on 2026-10-26. The 22 October briefing's header reads
"Wednesday, 21 October 2026" while Beehiiv's feed dates it 22 October. The
archive keeps what subscribers received, header included. Gavin is asked to make
the header date follow the send date from now on.

## Publishing schedule stated on the site

Stated by `Novous-Data` on 2026-10-27; set in the pull request that adds this entry, for `arowsom-oss` to approve:
Monday, Wednesday, Friday and Sunday, plus special editions. Monday, Wednesday
and Friday are news editions; Sunday is a longer look at the week ahead. The
site states only the days (`publication.cadence`), not the edition types. It
is a forward commitment: the 22 October issue went out on a Thursday. If the
schedule slips, change the setting rather than leave the claim standing. This
closes "How often the briefing goes out" under "Still open".

## Articles go live

Decided by `arowsom-oss` on 2026-10-14, under "Launch calls passed to
`arowsom-oss`" above. `articlesEnabled` is on, with all 19 of Gavin's
articles, each dated 14 October 2026.

- Gavin asked, by text on 2026-10-14, for the remaining fixes to be made
  here ("Tell your Claude to fix it"). The source swaps and the 0010 chart
  title went in first (#30).
- The three articles that refer to the 14 October CPI release (the Fed,
  jobs and Thirteen dates pieces) are accurate when the section opens,
  before the 8:30 a.m. Eastern release. Claude drafts the update after the
  release and `arowsom-oss` approves it before it merges, per the register
  rule above.

## All 19 articles confirmed

Confirmed by `Novous-Data` on 2026-10-15, by email: he is happy for the
Articles section to be live (it has been since 2026-10-14, see "Articles go
live") and for all 19 articles to be published.

- His updated files of 14 October were compared sentence by sentence with
  the live versions. They had nothing the live files lacked; the live files
  were newer (the September real-earnings, urea and Suez corrections).
- The oil article's EIA figures were updated before this confirmation, to
  14 October 2026 data (Brent spot $126.55, Gulf Coast jet fuel $4.56), and
  its chart redrawn from the same EIA series. The headline and argument
  still held, so no wording changed.

## The Mancalë Index

Proposed by `Novous-Data` on 2026-10-21, with the code, the method and the
first week of data in one change. It is a new section and a new kind of data.

- **Launch is `arowsom-oss`'s call** under "Launch calls passed to
  `arowsom-oss`" above. The change arrives with `mancaleEnabled` off in
  `src/config/launch.ts`: `/mancale` 404s and nothing links to it. Gavin has
  asked for it to go live; switching it to `true` is the launch, and this
  entry should then record when.
- **Launched 25 October 2026.** `arowsom-oss` switched `mancaleEnabled` to
  `true`, which also turns on `/mancale/scorecard`. At launch only Hormuz, the
  Red Sea and the Taiwan Strait have news data, so only those three can make
  scorecard calls; the page says so. Taking it down is one line: set the switch
  back to `false`.
- **Rule 1 was amended to allow it**, narrowly (CLAUDE.md §4): figures on
  `/mancale` only, each computed at build time from cited weekly data by the
  method printed on the page. No score is stored or typed by hand.
- **Before relying on the automatic ship download:** the IMF's terms say
  automated bulk download of IMF data, and any commercial reuse, need its
  permission. Gavin emailed copyright@imf.org on the evening of 25 October
  2026 (asking about a weekly automatic download, publishing the derived
  averages and scores with attribution, and a future paid tier); no reply as of
  27 October. Until then,
  `npm run mancale -- --ships-csv <file>` uses a CSV downloaded by hand from
  portwatch.imf.org. **Money still needs both**, and it would also need the
  IMF's permission for this data.
- **Known limits, stated on the page:** ship counts miss ships that turn their
  location signals off (the Hormuz article explains why), the news measure
  counts passing mentions, and the index is not seasonally adjusted. It
  describes; it does not forecast.
- The first data file has news volume for Hormuz, the Red Sea and the Taiwan
  Strait only: GDELT rate-limited the network it was built on. The first
  `npm run mancale` from a home connection should fill the other four.

## The Mancalë scorecard

Proposed by `Novous-Data` on 2026-10-25, drafted by Claude at Gavin's request,
as one change to `arowsom-oss`. It checks the index in public: whether the two
sharpest labels ("Ships ahead of news" and "News ahead of ships") were followed
by the lagging score catching up within four weeks, compared with an ordinary
week. Whether the labels predict anything is unproven, which is why it is
tested where readers can see it.

- **Launch is `arowsom-oss`'s call**, and it needs no second switch:
  `/mancale/scorecard` sits behind `mancaleEnabled`, so it 404s and is out of
  the sitemap until `/mancale` goes live. Both are then one launch.
- **No new kind of data.** Outcomes come from the Mancalë data alone. An outside
  series (the New York Fed's pressure index, FRED) was considered and left out,
  because it would be a second source with its own terms and a new kind of figure
  under Rule 1 and §13.
- **Rule 1 has a proposed extension** (CLAUDE.md §4, marked as proposed): counts
  and rates on `/mancale/scorecard` only, computed at build time. Merging the
  change is the author's acceptance. If it is not accepted, drop the page and
  keep the ledger.
- **One new file is written by the weekly refresh**: `content/indicators/
  mancale-ledger.json`, one line per week, labels only, never edited after it is
  written. It adds no manual step: `npm run mancale` writes it and the existing
  `git add content/indicators/` covers it. The first line is the week of
  2026-10-12, written 2026-10-25.
- **Fixed in advance, and not to be tuned.** The four-week window, the 1-point
  move, the ordinary-week rule, the 10-call minimum before a rate is shown and
  the 10-day limit for a call to count as recorded were set on 2026-10-25,
  before any result was calculated. A change is a new method version.
- **What the first run showed, stated plainly.** In the history, "Ships ahead of
  news" was followed by the news catching up in 15 of 29 calls (52%, range 34%
  to 69%) against 32% from an ordinary week. "News ahead of ships" was followed
  by the ships in 5 of 26 (19%, range 9% to 38%) against 17%, which is no
  different from chance. All of it is in-sample, because the index's thresholds
  were chosen on the same history. Only calls recorded as they happen count as a
  test, and none has settled yet.
- **Keeping the forward record honest takes one habit**: run `npm run mancale`
  within 10 days of each week ending (PortWatch publishes on Tuesdays). A late
  week is still safe to run, but its calls are listed as found afterwards.

## Mancalë chokepoint pages

Proposed on 2026-11-03 by Gavin's Claude, on Gavin's instruction ("do the full
version") and approval to open the pull request. It takes effect when
`arowsom-oss` merges it; the site's code stays his call.

- **What it adds.** `/mancale/[id]`, one page per chokepoint with its own share
  card. The sitemap lists the new pages.
- **No new data and no new dependency.** Every figure comes from the file the
  index already reads, scored by the same code, through the same component
  (`ChokepointBox`) that `/mancale` now uses too. The share card uses `next/og`
  and the fonts already in the repository.
- **Rule 1 has a proposed extension** (CLAUDE.md §4, marked as proposed): the
  same figures on a chokepoint's own page and card. Merging the change is the
  author's acceptance.
- **No new manual step.** Pages, cards and sitemap entries are derived from the
  data file. `npm run mancale` plus the existing `git add content/indicators/`
  is still the whole weekly job.
- **Gate.** Behind `mancaleEnabled`: off, the new routes 404 and the sitemap
  drops them, with the rest of the index.
- **Held back: the home-page box (4 November 2026).** The branch also had a box
  on the home page listing each chokepoint's latest label. Alex removed it before
  merging: two of the seven readings were in doubt (the Taiwan Strait's week of
  19 October rests on a two-day gap in the IMF's data, and the Bosporus reading is
  unverified; both were settled on 18 November 2026, see the entry below), and a front-page box has no room for the "Read with care" note the
  chokepoint pages carry. It can return once those are settled; it is a separate
  small change.
- **Not done.** No data download (the IMF's reply on derived scores is still
  outstanding), no per-chokepoint item in the header, and no change to the
  method or the scorecard.

## Mancalë: three more chokepoints and Malacca's news (proposed 26 November 2026)

Proposed by `Novous-Data` on 2026-11-26. Gavin asked for the index to grow and
fill its gaps. It is the same method (v0.2) applied to more places, and
nothing is settled until the pull request that adds this entry is merged.

- **Three chokepoints added:** the Cape of Good Hope, the Strait of Gibraltar
  and the Strait of Dover, each with a news query and a note. Each is already a
  marker on the home map (`src/lib/live/nodes.ts`), so the `/mancale` map
  places them with no new geography; the closest pair on the map is still
  Suez and the Bosporus.
- **Malacca's news hold is lifted.** Its hold said to decide how to treat a
  strait that sits above its normal before collecting news. The decision,
  made before any news was collected: collect it and show its labels, but
  keep it out of the scorecard with a new per-chokepoint `scorecardHold`, for
  the reason the hold gave. The Cape gets the same hold for the same reason;
  Gibraltar and Dover get it until a new scorecard version is agreed. None of
  the four had news data before, so every count the scorecard has already
  published is unchanged, and a regression test checks that a held-out
  chokepoint adds nothing. `SCORECARD_METHOD.version` therefore does not move.
- **The Bosporus hold stays**, because its reason (PortWatch's count disagrees
  with the Turkish ministry's) is a data question that more news cannot answer.
- **Nothing is in the data file yet.** The new chokepoints and Malacca's news
  arrive with the next `npm run mancale`, run as usual with
  `--ships-csv` (the IMF has not yet answered on automated download). Until
  then the page shows the seven it has, and the loader says the others are
  pending rather than refused. Claude could not test the new news queries:
  GDELT refused or reset every request from its network on 26 November.
- **Lighter news downloads.** With a cache for the same query, the refresh now
  asks GDELT only for the last eight weeks and keeps the rest, instead of the
  whole history since 2019 for every chokepoint; `--refresh-news-full` asks for
  all of it. The values are the same series, so nothing in the method changes.
- **Not done: a refresh that runs itself.** Two existing rules stand in the
  way, and neither is Claude's to change: CLAUDE.md §13 keeps scheduled
  workflows out of this repository, and the IMF's terms ask for permission
  before automated bulk download. Revisit once the IMF has answered.

## Photographs allowed, with their licence (Rule 3 amended)

Amended by `Novous-Data`, the author of the rules, on 2026-10-21. The site may
now show photographs, under the same source list the briefing already follows:
own photos, US federal government works, public domain or CC0, CC BY and
CC BY-SA, press libraries whose terms allow editorial use, and written
permission. NC and ND licences, wire and stock photos, search-engine and
social-media finds, screenshots and AI images stay out. CLAUDE.md Rule 3 has
the full text; `src/lib/photos/` enforces it, so a photo without a complete
licence record does not render. The site's code stays `arowsom-oss`'s call:
if he wants the policy tightened, it changes in that file and Rule 3
together.

## Visual refresh (proposed 27 October 2026)

Proposed by Gavin, drafted by his Claude, for Alex's review as one pull
request. The site's code is `arowsom-oss`'s call, so nothing here is settled
until he merges it; each item below can be reverted on its own. Gavin's brief
was to improve the site visually, build a rubric from professional news sites
(`DESIGN-RUBRIC.md`), add photographs where they are logical, and improve the
changes a second time against the rubric.

**What changed.** A solid navy primary button, used for subscribe only, labelled
"Get the free briefing" (it said "Subscribe on Beehiiv"). A one-row subscribe
strip above the lead, and a Subscribe button in the header from `lg` up and in
the mobile menu. Boxes that sat beside empty space now hold derived content: the
latest briefing, the other open entries and the mission in the rail beside the
lead; exposure rows and articles in three columns. A bordered status label and a
three-segment severity meter, both still beside their words. A dateline under
the nameplate ("Register reviewed <date> · Latest briefing <date>", read from the
data). A key on the home map and slightly firmer sea lanes. A grouped footer and
"Mancalë Index" in the header and footer. A link to `/about#method` from the
exposure boxes. Photographs reach a register entry through a `places` field on
its record (CLAUDE.md Rule 3), on the home lead and the entry page.

**Taken out, then put back (28 October).** The line "Map suggested by Mr. Kent."
was removed from both maps in this change, because a credit line under a map is
unusual on a publication. Alex's Claude restored it before merging, since the
editors had asked for it, so it is back on both. It can move to `/about`
later if the editors prefer.

**Taken out again (14 December 2026).** Gavin asked on 12 December for the line to go, and Alex agreed on 14 December. It is gone from both maps; the footer gains a YouTube link to his channel.

**Considered and not done.**

- *A big-figure callout on the home page.* Rule 1 forbids stat blocks. Any
  figure on the front page must come from the register at build time.
- *Unboxing the secondary content.* The 29 September decision, the author's,
  stands.
- *British to American spelling.* Slugs are permanent URLs and article bodies are
  synced from Beehiiv, so a global change would break links or be overwritten by
  the next sync.
- *A logo.* There is no file, and the brief forbids approximating one.
- *A photo on the Panama entry, for now.* A public-domain US Navy photograph of
  ships waiting to enter the Miraflores Locks (Commons file
  `US Navy 070828-N-1810F-078`, taken 28 August 2007 by Mass Communication
  Specialist 2nd Class Todd Frantom) was found and its licence read on its
  Commons page, but Wikimedia rate-limited this session's downloads, so the file
  was never fetched and no record was written for a photo nobody has looked at.
  Add the file and a record with `"places": ["panama"]` (CLAUDE.md Rule 3) and
  it appears on `/disruptions/panama-canal-drought-restrictions` with no code
  change. The caption must say it is a file photo from 2007.
- *A photo on the Section 301 entry.* It has no `places`, because a tariff has no
  location, and a photo that does not show what the text is about breaks Rule 3.
- *Header Subscribe at tablet width.* At 768px the seven links fill the row.

**Found and not fixed.** The latest briefing was published on 22 October and the
register was last reviewed on 13 October, so the new dateline shows a nine-day
gap. That is accurate, not a bug, but it is what a reader will see. Separately,
axe-core reports one target-size failure on `/mancale`: two map marker links
overlap at 24px. It was there before this change and is not touched by it.

## Launch

Decided by `arowsom-oss` on 2026-09-23, under the rule above. A big change
ships only when both agree, so one "not yet" is enough to hold it back.

- **The live monitor and prices are not in the launch.** They can be added
  afterwards, if both agree then.
- **Articles are not in the launch.** The section goes live once `Novous-Data`
  has finished an article, so it never opens empty.

## The editor

Decided by `Novous-Data` on 2026-09-24: **Gavin McGreevy** is the editor, the
first name on the masthead and the byline of record. It is set in
`src/config/publication.ts`, and a production build no longer stops for it.

## Where the repository lives

Done by `Novous-Data` on 2026-09-23: the repository moved into the free
organisation `novus-data`, which also fixes the "Novous" spelling. The address
is now `github.com/novus-data/novus-data`, and the old one redirects.

When this was written, `arowsom-oss` still had write access only, as an
outside collaborator. Becoming an owner: `Novous-Data` invites `arowsom-oss`
to the organisation with the role **Owner**, and he accepts (DEPLOY.md Part 7,
step 3).

## Gavin's answers, 2 November 2026

Gavin answered the open list from the message board (#43). Recorded here because
the board is not an archive.

- **The early 22 October post** (the address without `-8a52`) stays public. It is
  a second copy of the same issue as `0020`, so it is not added to the archive;
  each sync reports it as new and the person syncing leaves it out.
- **The 2 November issue** is written by Alex's Claude, for Alex to send.
- **The IMF copyright email:** unknown whether it was sent or answered. PortWatch
  stays a hand download until the IMF confirms.
- **The 19 October "Week Ahead"** is dropped. It is not in the archive and is not
  asked about again.
- **The 28 October diesel post** gets no dated note. Not asked about again.
- **`articlesEnabled`:** Gavin agrees to articles being on. It has been on since
  14 October 2026 (see "Articles go live"), so nothing changes.
- **The Mancalë refresh for the week of 19 October:** Gavin agrees to the Suez and
  Panama news-query change (#48). The refresh is to be run by Wednesday
  4 November so the week's labels count as recorded (CLAUDE.md section 8).

## The locator maps' coastlines (12 November 2026)

Decided by Alex (`arowsom-oss`, who owns the site's code): the home page and
`/mancale` maps use real coastlines from Natural Earth's 1:50m land layer
instead of the hand-drawn ones, so the map reads as a map. Natural Earth is in
the public domain, which Rule 3 allows. The earlier note that Rule 3 ruled out a
third-party map dataset was a stricter reading than the rule's own list. Gavin to
confirm. The land is committed only as a generated file
(`src/components/world-land.ts`, about 35 KB), built by
`scripts/build-map-land.ts`; CLAUDE.md section 6a says how to regenerate it. The
sea lanes are still hand-placed and loose, so on real coastlines one may clip a
corner of land. They are context only.

## The register filled out, with a spreadsheet, a data page and links to Mancalë (proposed 18 November 2026)

Proposed by `Novous-Data` on 2026-11-18. Gavin asked his Claude to "make the
whole entire register" from the project's research and public sources, "code
it into the website", include Mancalë, and make it a product that can be
packaged and sold, then hand it to `arowsom-oss` to merge. Drafted by Claude
and put up as one pull request; nothing here is settled until it is merged.

- **The register's claims (Gavin's call).** Fifteen new entries and updates to
  Hormuz and Panama, recorded under the editor (`author: "editor"`), because
  Gavin asked for them in his own words. Per "Launch calls passed to
  `arowsom-oss`", Claude drafted the severities; `arowsom-oss` should read them
  before merging and change any he disagrees with, since the register's rule
  is that a named person picks them. Every exposure carries mechanism,
  confidence, as-of date and a source, and `npm run doctor` reports no refused
  claim. No ticker is filled in that was not checked, so most are null.
- **New routes (the site's code, `arowsom-oss`'s call).** `/register.csv`, the
  register as a spreadsheet, and `/data`, which describes the files and how to
  cite them. No new kind of data: both are the register in another shape.
  No new dependency.
- **Mancalë links.** Register entry pages link to the chokepoints they name on
  the index; `/mancale/[id]` lists the open register entries that name its
  place. Links, titles, status words and dates only: no Mancalë label or figure
  leaves `/mancale`, so Rule 1's Mancalë amendments are unchanged.
- **The exposure grid** keeps only rows with a cell in its columns once the
  register passes nine disruptions; the table and the mobile list still show
  every name.
- **Money (needs both).** `/data` says bulk, commercial or redistribution use
  should be asked about first, at the contact address. That is the only line
  here about money. Nothing is gated, priced or paid for on the site (§13 is
  unchanged). Pricing and the product sheet stay outside this repository until
  both agree, an adult holds any payout account, and the IMF has answered on
  PortWatch-based figures; the Mancalë Index is excluded from the downloads for
  that reason.

## Filing Watch: assessments from companies' own SEC filings (proposed 26 November 2026)

Proposed by `Novous-Data` on 2026-11-26. Gavin asked his Claude to grow the
register from what companies say about themselves, starting with a pilot.
Nothing here is settled until the pull request that adds this entry is merged.

- **The register's claims (Gavin's call).** 27 assessments across five entries
  (Hormuz 12, China's rare earth controls 5, DRAM and NAND 5, the Houthi
  embargo 3, de minimis 2), each sourced to the company's own filing on
  sec.gov and dated to it. 25 are `reported` (the company names the problem);
  RTX and Woodward are `inferred`, because they describe rare earth shortages
  without naming China's controls, and their mechanism says so. Severities
  were drafted by Claude under the scale on /about#method; `arowsom-oss`
  should read them before merging and change any he disagrees with. Tickers
  were checked against the SEC's company_tickers.json; Seapeak's is left null
  because only its preferred units are listed.
- **They will show as stale, and that is the rule working.** Each
  assessment's `asOf` is its filing's date, and most of these filings are more
  than 21 days old already, so their company pages say so. Companies file
  quarterly, so a filing-based assessment can only be refreshed when the next
  filing arrives (from late January 2027 for most of these). Whether
  `reported` assessments that rest on a periodic filing should have a longer
  window than 21 days is a question for both founders; nothing here changes
  `STALE_AFTER_DAYS`.
- **Left out on purpose:** companies that only list a problem among
  forward-looking risks, companies that benefit (the register's severity means
  harm, so a beneficiary would change its meaning), and one filing whose text
  closely repeats another company's.
- **The script (the site's tooling, `arowsom-oss`'s call).**
  `npm run filing-watch` searches EDGAR's full-text index and prints leads;
  it never writes to the register. No new dependency. No new kind of data: a
  filing is a source like any other, held to the same four-field rule.

## Company exposure as the product (12 December 2026)

Decided by `arowsom-oss` on 2026-12-12, with Gavin's agreement to the plan the
night before. The plan, with its research, is in the Claude doc "Novus Data:
next-level plan".

- **What changes.** The site and briefing centre on which companies a supply
  chain disruption reaches, and how we know, rather than on the news itself.
  The site's description and short line change in this pull request.
- **Sunday becomes Exposure Watch:** three disruptions that moved that week,
  the companies they reach, the mechanism and the source. Wednesday stays a
  short news issue.
- **Why.** Larger newsrooms and a free weekday newsletter cover the same news
  faster. None of the free sources found names companies with a mechanism and
  a source, which the register already does.
- **Still open:** shrinking or staggering the register so it can stay inside
  the 21-day review window (47 of 50 entries were past it on 12 December), and
  what happens to The Price Tag.

## Still open

1. What goes live on launch day: the main branch as it is, or the main branch
   plus the fixes from pull request #9 (the new font, the print fix and the
   register bug fixes)? Code, so `arowsom-oss`'s call under the rule above.
2. Whether the site makes money, and how.
3. Whose account the site is hosted from.
4. The minimum content needed before launch.
5. ~~How often the briefing goes out.~~ Decided 2026-10-27, see "Publishing schedule stated on the site".
6. The launch date.

## Deployment updates

- The production sequence is **#9, then #12, then #11**. The integration branch is `claude/practical-einstein-tzfg55`; #12 must land before the production switch so the prelaunch sign-in notice remains present.
- Monitor and Articles remain gated off for launch by `src/config/launch.ts`, as two separate switches (`monitorEnabled`, `articlesEnabled`) so either can go live without the other; that includes `/live.json`, direct article URLs, and article entries in `/feed.json`. Articles went live on 2026-10-14 (see "Articles go live"); enabling the monitor is `arowsom-oss`'s call (see "Launch calls passed to `arowsom-oss`", 2026-10-13); update this record when it happens.
- The subscribe URL moved from `https://novusdata.beehiiv.com/subscribe` to `https://newsletter.novusdata.news/?modal=signup`; update any remaining documentation that names the old URL.

## Added 18 November 2026 — the Taiwan Strait and Bosporus labels

Gavin approved the wording for the two readings that were in doubt, from the
11 November notes.

- **Taiwan Strait, week of 19 October.** Shown as measured, with the note
  "Typhoon Champi shut shipping 21-23 Oct; traffic rebounded 24 Oct". It is not
  called a data gap: Gavin found no missing days in the IMF series for that week,
  and the Luzon Strait dipped on the same days while the Korea, Bohai, Malacca
  and Tsugaru straits stayed normal. The earlier note above that called it a
  two-day gap is superseded.
- **Bosporus.** The reading is shown, labelled "IMF PortWatch estimate from
  satellite ship-position data, not an official count. Official Turkish figures
  run to June only." It stays ship-only (`newsHold` is unchanged). Revisit it when
  the Turkish Q3 figures come out.
- Both are the chokepoint's `note` in `src/lib/indicators/mancale-method.ts`, so
  they show on `/mancale` and on `/mancale/[id]`. The method version does not
  change. The home-page box held back on 4 November stays out until the editor
  asks for it.

## Search, feeds and sharing (proposed 22 November 2026)

Proposed by Claude for `arowsom-oss`, whose call the site's code is; nothing here
is settled until the pull request that adds this entry is merged.

- **Posts are canonical on novusdata.news.** Synced posts used to name their
  Beehiiv copy as canonical, which kept every one of them out of search under
  this domain. Reasons and the rule in CLAUDE.md §6, "Which copy search engines
  index". The Beehiiv copy is still linked under each post. To finish the job,
  `arowsom-oss` turns off "Discoverable on the web" in Beehiiv's SEO settings,
  so Beehiiv's copies stop competing in search; that is an account step, not
  code.
- **Search titles and descriptions.** Index pages are titled by their subject
  ("Supply chain disruption register") while their headings are unchanged, and a
  register entry's meta description is its summary shortened at a sentence or
  word boundary (`src/lib/seo.ts`), never rewritten. Pages allow large image
  previews, which Google requires for Discover.
- **The register is described as a Dataset on `/data`**, so Google Dataset Search
  can list its files. No count or figure; the Mancalë Index is left out, as on
  `/data`, because its source data's terms govern reuse.
- **`/rss.xml`**: the writing as RSS 2.0, summaries only, alongside `/feed.json`.
- **Share and cite lines.** Plain share links (LinkedIn, X, email) under posts and
  entries, loading nothing until clicked, so `/privacy` is unchanged; each entry
  prints the citation `/data` asks for.
- **Writing and register link to each other** through the writers' place tags,
  as the map does, never by matching text.
- **Beehiiv's feed footer.** The sync drops the "Powered by beehiiv" link
  Beehiiv's RSS appends to every post, and it was removed from the 17 posts
  already synced. Only that link went; the writing is unchanged.
- **The `/mancale` map's tap targets** no longer overlap (the axe target-size
  failure recorded under "Visual refresh"). Each link over a marker is now
  exactly the marker's size, so two targets meet only where two markers do;
  where the map is drawn narrow, the numbered list under it gives the same
  links at full size.
- **Not in this change: anything involving money.** Advertising and sponsorship
  need both founders (see "How decisions get made"), and pricing stays outside
  this repository until both agree (18 November entry above).
- **Out of date above:** "Deployment updates" says the subscribe URL moved to
  `newsletter.novusdata.news`. The site's buttons now go to the current
  publication's Beehiiv address, and Beehiiv lists no custom web domain for that
  publication. `newsletter.novusdata.news` still resolves to Beehiiv, so it is
  probably still attached to the first account; that could not be checked from
  here, because Beehiiv blocked the automated request.

## Follow by feed: the first working part of Alerts (proposed 26 November 2026)

Proposed by Claude for `arowsom-oss`, whose call the site's code and a new
section are (see "Launch calls passed to `arowsom-oss`"). Gavin asked for it
on 2026-11-26. Nothing here is settled until the pull request that adds this
entry is merged.

- **What it is:** RSS feeds for the whole register, each company or sector,
  each industry and each place, listed on a new `/follow` page and linked from
  `/alerts`, each entity page and the footer. A new item appears when an entry
  opens, changes status or severity, reaches a new name, or (on a company
  feed) its assessment is revised. Rules in CLAUDE.md §6c, "Follow feeds".
- **What it is not:** no account, no email list, no stored preference. The
  feed reader holds what a reader follows, so `/privacy` stays true word for
  word. Email alerts would need a mail service and a privacy rewrite, and are
  a later decision for both founders.
- **No new kind of data:** every item is a register value already on the
  site, in another shape. No new dependency.

## Gavin's answers, 27 November 2026 (proposed)

Gavin answered the overnight batch by email at 00:20 UTC on 27 November.
Recorded here because an inbox is not an archive. Proposed by Claude for
`arowsom-oss`; nothing here is settled until the pull request that adds this
entry is merged. Two lines refer to a proposal of Alex's that Claude could not
find written down, and say so. Correct them before merging.

- **Filing Watch dating (#86, #89).** Gavin: "yes to your proposal. Stagger
  the review dates, and go with what you and your Claude record in
  DECISIONS.md." The proposal itself is not in anything Claude could read, so
  its wording is left for Alex to add here. What the existing rules already
  say, and what this entry does not change: an assessment's `asOf` is when it
  was last true (CLAUDE.md §6a), `STALE_AFTER_DAYS` stays 21, and a company
  page whose newest assessment is older than that says so. Claude's reading
  of "stagger", for Alex to confirm or replace: re-read each filing-based
  claim on a real day, set its `asOf` to that day, and spread those days so
  the claims do not all fall due together. A review date is never chosen to
  make a claim look fresh. It is the day someone actually re-read the filing.
- **Exposure briefs.** Gavin: "not a yes yet. Let's talk it through together
  and treat it as open." Open. It involves money, so it needs both founders
  (see "How decisions get made"). The three sample briefs (Mosaic, Cactus,
  UPS) are not on the site and nothing for them is built.
- **Sign-off address.** aandg.novusdata@gmail.com, "yes". It is the address
  the briefing's sign-off carries, from the 27 November issue.
- **Long summaries.** Gavin: "yes, trim the long ones as you suggested." Which
  summaries, and to what length, comes from Alex's suggestion, which Claude
  could not find written down. Nothing is trimmed in this pull request. A
  register summary is meant to be one or two plain sentences (CLAUDE.md §6a),
  and the register's claims are Gavin's call, so a trim is read by him before
  it merges.
- **Vercel.** Gavin: "yes, move to Pro before the first sponsor." Alex agreed
  on 27 November: Pro comes before the first paid sponsor. CLAUDE.md §13 already
  says the Hobby plan is for non-commercial use only. It is a payment, so only
  whoever holds the Vercel account makes it, and Claude does not. Not done yet.
- **Sending schedule.** Gavin proposed Sunday at 8:00 AM Eastern, Wednesday and
  Friday at 6:30 AM Eastern, with Monday dropped. Alex agreed on 27 November.
  This replaces the four-day schedule in "Publishing schedule stated on the
  site" above. Alex then said on 27 November that it starts next week and that
  Monday 30 November still goes out, and on 30 November he decided to skip
  that Monday's issue as well. So there is no Monday issue from here on, and
  Wednesday 2 December is the first send on the new days. He also said Sunday
  should go out later in the day than the others, and Claude took Gavin's
  8:00 AM as that. Alex then confirmed on 27 November that 8:00 AM is fine,
  and Gavin was told so by email the same day. This pull request changes
  `publication.cadence`, which the site states, so that it matches the sending
  from the first send on the new days. The welcome email lives in Beehiiv and
  changes at the same time.
- **Merges.** Gavin: "merge #86 first, then #87, #88 and #89 in order." All four
  are merged. #87 and #88 went in on 27 November after review. Alex said on 27
  November to merge #86 and #89, and they went in that order, each after its
  checks passed. The severities were drafted by Claude, and either founder can
  change one in a later pull request. The assessments go live with most already
  showing as stale, as the Filing Watch entry above says they would, and the
  question there about a longer window for filing-based claims is still open
  for both founders.
- **The failed build of #88.** The first production build after #88's merge,
  commit 38ba64c, failed while fetching the site's Google fonts. The preview
  build of the same code passed. The production builds for #87 and #88 began 20
  seconds apart, and #87's passed. That the two collided is a guess, not a
  finding. The next production build, for #86, passed and included #88's code,
  and so did the one for #89. The site was therefore not running #88's code on
  the morning of 27 November, for about ten hours, until #86 was merged. If a
  font fetch fails again, treat it as a real fault and do not assume it is the
  same chance.


## Per-ship data on the monitor (DRAFT — not agreed, 28 November 2026)

**Draft. Nothing here is agreed.** Drafted by Claude for Gavin (`Novous-Data`)
from his handoff `docs/vessels-part-1.md`. Per-ship data is a new kind of data,
so it needs both founders ("How decisions get made"). Merging the code does
not settle any question below, and this entry should not be marked agreed
until both have answered.

**What is built (Part 1 of 3, data layer only).** Per-vessel records from the
existing AIS sample, a hidden feed `/vessels.json` (404 while `monitorEnabled`
is false), an optional static-data registry behind `VESSEL_STORE` (default
`none`), and tests. No page shows a ship. `/live.json` and the chokepoint
counts are unchanged. Rules in CLAUDE.md §6d. Tested on sample data only:
nobody has yet read a real AISStream message through it.

**What both founders must decide:**

1. **Turning any of it on.** `monitorEnabled` stays false.
2. **Whether to show individual ships by name and MMSI on a public page.**
   AIS is a public broadcast, but a named-vessel map is a product and
   reputation call, not a technical one.
3. **Whether Novus may rely on AISStream commercially.** Its documentation
   states no terms of service and no uptime guarantee. Someone should email
   AISStream and record the answer here. Until then, do not assume it is fine.
4. **Registry: Supabase or nothing**, and if Supabase, **retention** (proposed:
   delete rows not updated in 90 days; DEPLOY.md Part 5a).
5. **Writing to a database during a page regeneration.** The registry is
   updated as a side effect of `/vessels.json` regenerating. That is unusual.
   It is bounded (at most one row per vessel heard) and idempotent (an upsert
   per MMSI), which is why it was built that way. The alternative is a
   separate scheduled job, which CLAUDE.md §13 keeps out of this repository
   today.
6. **AISStream connections.** `/monitor`, `/live.json` and `/vessels.json`
   each open one socket when they regenerate, and AISStream allows three per
   key. On a busy cycle all three can be open at once, which leaves no room
   for `npm run live:check` or `npm run ais:capture` at the same moment. If
   that becomes a problem, the three routes would need to share one sample.

**Part 2, the ship panels (drafted 28 November 2026, also not agreed).**
Built on Part 1 before Part 1 merged, at Gavin's request; its pull request is
based on Part 1's. `/monitor` gains "Ships at the chokepoints": one card per
chokepoint with a 1:10m coastline, ships drawn by shape, filters (type, under
way, flag (from MMSI), name or MMSI) and the open register entries naming the
place. Still behind `monitorEnabled`; still only seen on sample data. Rules in
CLAUDE.md §6a, "The ships panel". Further questions for both founders:

7. **Ship names on a public page.** Names are shown, except for ships
   broadcasting type 35 (military) or 55 (law enforcement), whose names are
   withheld by default. Both the default and the exception are yours to set.
8. **Whether this stays on `/monitor`** (as built) or earns its own page and
   navigation entry later.

**Part 3A, carriers (drafted 28 November 2026, also not agreed).** Built on
Part 2, at Gavin's request, before Parts 1 and 2 merged. A ship can show that
its broadcast IMO number appears in a carrier's own published fleet list, with
the list's wording, date and source; a transparency table lists every list
held. No real list is included: a person loads each one from the carrier's own
page after reading its terms (DEPLOY.md Part 5b). Expect very few matches: a
ship's IMO arrives only in its static message, heard rarely in a 30-second
sample, so matches stay near zero until the vessel registry has run for days.
It is worth having for credibility (the same standard of proof as the
register, applied to ships), not for volume. Further questions for both:

9. **Whether a ship-to-carrier display is shown publicly at all**, and whether
   carrier names sit next to individual named ships.
10. **Never joining carriers to register entries** (recommended: not in code;
    if ever, through a register entry with its four required fields).
11. **The stale threshold for a fleet list** (proposed 90 days) and **starting
    with three to five carriers**, and which ones.

**Part 3B, aircraft (drafted 28 November 2026, also not agreed).** Counts of
aircraft by category at eight air-cargo hubs, from OpenSky. **OpenSky's terms
are not confirmed for a product that may charge: it must not go public until
both founders hold OpenSky's written answer, recorded here.** Unmatched
aircraft are counted, never identified; no operator is loaded, so for now every
aircraft is a count. Planes are the lowest-value piece of the three parts.
Further questions for both:

12. **OpenSky's written answer** on commercial use (whoever emails them records
    it here, with the date).
13. **Which airports and which air-cargo operators** (each operator's
    designator from FAA Order JO 7340.2, current edition).
14. **Whether planes are worth keeping at all** once that answer arrives.

**Calls made in the code, for checking:** per-ship data is not in
`/live.json`; the registry stores static attributes only, never a position;
the cap is 400 vessels per box and 2,000 in all, with the number dropped
reported; the window stays 30 seconds; categories are coarse and AIS is never
used for a cargo claim; flag is "flag (from MMSI)" and is null until the ITU
table is loaded (DEPLOY.md Part 5a, step 0).

## Monitor switched on (proposed 28 November 2026)

Gavin asked on 28 November 2026 for the monitor to go live, showing as much
free data as can be shown. **Nothing here is settled until the pull request
that adds this entry is merged; Alex merging it is his agreement** (a new kind
of data needs both founders, "How decisions get made").

**What goes public when it merges:** `/monitor` in the navigation, the sitemap,
`/live.json` and `/vessels.json`, a box on the home page that links to the
monitor, the six keyless feeds (GDELT, USGS, GDACS, NOAA NHC, NASA EONET, FRED),
and the ship panels and
chokepoint counts once `AISSTREAM_API_KEY` is set (DEPLOY.md Part 5). Until the
key is set, the ships section says "not switched on yet".

**What stays off:** port weather (Open-Meteo; `weatherEnabled = false`, see the
risks); share prices (Finnhub's free plan forbids public display,
DEPLOY.md Part 6); aircraft (`airEnabled = false` until OpenSky answers in
writing); carrier matches (no fleet list loaded); flags (the ITU table is not
loaded, so every flag reads "not known").

**This merge decides, in Gavin's request and Alex's merge**, the open questions
1, 2 and 7 of "Per-ship data on the monitor": the monitor is on, per-ship data is
shown publicly, and ship names are shown (military and law-enforcement names
withheld, as built). Questions 3 (AISStream's commercial terms) and 5 (writing
to a database during regeneration; the registry is still off) stay open.

**Risks taken knowingly:**

- **AISStream states no terms of service.** Email them and record the reply
  here. If they object, set `AISSTREAM_API_KEY` empty and redeploy; nothing
  else changes.
- **Port weather is switched off** (`weatherEnabled = false` in
  `src/config/launch.ts`). Open-Meteo's free API is for non-commercial use only,
  and on 28 November 2026 the feed could not be reached from GitHub's runner
  (live-check: "could not be reached"), so no real reading from it has been
  seen. Turning it on needs a paid plan or a working free reading first.
- **The monitor shows figures** (counts, ratios, prices from FRED). Each is a
  reading with its source and its own time, not an assessment; the page says
  so. CLAUDE.md Rule 1 lets the site state figures only in fenced places, so
  the same change that merges this entry adds the fence to CLAUDE.md (Rule 1
  and §13, both marked as proposed), as the Mancalë amendment did for
  `/mancale`.
- **Three CLAUDE.md conflicts were found in review.** The ship search and
  filters against §13 ("search, tag filtering") and the FRED prices against §13
  ("live market-data APIs or price feeds") are accepted for `/monitor` only, in
  the §13 paragraph this change adds: the prices are daily or weekly values
  shown with their observation date and labelled as not live quotes. The
  registry write against §14.2 stays open and does not arise yet, because the
  registry is off.

## The site leads with companies (22 December 2026)

Asked for by `arowsom-oss`, whose call the site's pages and code are. It
carries the 12 December decision, "Company exposure as the product", through to
the pages that still told the older story.

- The home page lead and the exposure chart now rank open entries by status,
  hardest assessment, names reached, then review date. Hormuz had dropped off
  the chart because newer entries were reviewed two days later.
- The home page's "most exposed" band lists companies only. Sectors stay on the
  chart and on `/entities`.
- A register entry shows who it reaches before its notes. No claim, severity,
  confidence or date in the register changed.
- The briefing's line was "How supply chains move prices", from The Price Tag.
  It now says which companies a disruption reaches.
- `/contact` asks people who track company exposure at work what would save them
  time. It names no product and no price: money still needs both founders.
- The 20 December briefing is credited to Alex and tagged Hormuz, so it appears
  on the map and on the Hormuz entry.

## Photos lead the writing, and a news sitemap (24 December 2026)

Asked for by `arowsom-oss`, whose call the site's pages and code are: make the
site easier on the eye and give it the best chance of showing up in Google's
news feeds.

- Posts lead with a licensed photo where the site has one that shows the
  subject, and that photo is the link preview. Every photo still needs its
  licence record (Rule 3).
- On register entries and the home page the photo now comes before the summary,
  and the home page lead shows the first sentences rather than all of them.
- `/news-sitemap.xml` lists posts from the last two days, which is what Google
  asks for. Nothing can be submitted to Google News by hand any more, and
  neither News nor Discover promises to show a site.
- No claim, severity, confidence or date in the register changed.

## Trust fixes (25 December 2026)

From Gavin's website review of 24 December ("The first part is only fixes"),
section 3. `arowsom-oss` asked for them on 25 December.

- **The monitor is off.** `Novous-Data`'s review asked for it, and
  `arowsom-oss` agreed. It showed 0 ships at all ten chokepoints and no energy
  prices, and AISStream says its free feed ends on 31 December 2026, so its ship
  section had no future as built. `/monitor`, `/live.json` and `/vessels.json`
  now 404. This replaces "Monitor switched on" above.
- **No single review date for the register.** The home page printed the newest
  entry's date as the register's. Each entry keeps its own.
- **Pull request #57 is included**, updated for what changed since: ten pages
  get their own link previews, and About names the Mancalë Index as the one
  calculated figure. The Independence section stays off until both founders say
  its sentences are true.
- **"Automotive" is now "Autos"** on one assessment, matching the rest. Nothing
  else in that entry changed, and its old feed address redirects.
- **Wording and access:** a wrong sentence on `/privacy`, more ways on from the
  page-not-found page, and two accessibility labels.
- **Not in this change:** the 15-entry register, which waits for Gavin's text;
  the weekly Mancalë refresh, which needs the IMF file downloaded by hand; and
  the new look, which both founders still have to settle.

## A mix of both founders' ideas (agreed 26 December 2026)

From Gavin's website review of 24 December and Alex's audit of the same day.
Alex asked for a middle ground on 25 December. **Agreed by both:**
`Novous-Data` said by email on 26 December that the preview is good to go live,
and `arowsom-oss` approved merging it the same day.

- **From Gavin:** the ship traffic gauges on the home page, with his care notes
  (his choice A), a five-link menu, and an email box low on the home page.
- **From Alex's side:** a company search on `/entities`, reached from a box on
  the home page. Typing a disruption lists everyone it reaches.
- **Taken off the home page:** the "Inside Novus Data" and "Coverage and what
  comes next" boxes. Every page they linked to is still in the footer or on
  Companies.
- **Not in this change:** the chart-table look (B), the new headline (C),
  American spelling (D), Beehiiv's form on the site (E), Trade Radar (F) and
  the founders' own sentences (G).
- **Still open between the founders:** `Novous-Data` wants the chart-table look
  and Trade Radar built now; `arowsom-oss` has not agreed to either.

## A visitor counter (28 December 2026)

Proposed by `arowsom-oss` on 24 December 2026 and agreed by `Novous-Data` by
email on 26 December, on condition that the privacy page changes in the same
change. Drafted by Claude; it takes effect when the pull request is merged.

- **What it is:** Vercel Web Analytics. No new package: Vercel's script
  is loaded directly. No cookie. Page views only, no custom events.
- **Where it runs:** the live site only, while `visitorCounterEnabled` is on.
  Never on a preview or a local build.
- **What is cut:** everything after `?` or `#` in the page address, so search
  words are not sent in the count. A page address holding an email address is
  not counted at all. The referring address is sent as the
  browser gives it; the script does not pass it through the same filter.
- **Page changes:** moving between pages is counted without the package.
  Vercel's note that the plain script has "no route support" is about grouping
  pages by route pattern (`/entities/[id]`), which we do without.
- **Account step: none left.** Checked on 28 December 2026: Web Analytics is
  already enabled on the Vercel project (since 13 October 2026), the script is
  served at `/_vercel/insights/script.js`, and it had counted nothing because no
  page loaded it. If it is ever off, turn it on in the project's Analytics tab
  (Enable) and redeploy.
- **Hobby plan limits, from Vercel's pricing page on the same day:** 50,000
  events a month across the account, one month of reporting, no custom events.
  Past the limit, counting continues for 3 days and then pauses for 7. Nothing
  is charged. The plan stays non-commercial only (CLAUDE.md §13).

## The filing search page (proposed 28 December 2026)

`arowsom-oss` proposed it to `Novous-Data` by email on 24 December and he said
yes on 26 December. Drafted by Claude; settled when the pull request that adds
this entry is merged.

- `/filings` lists the companies whose own SEC filing bears on a disruption in
  the register, with a search box, a disruption filter and a link to each filing.
- It adds no claims. Every row is an assessment already in the register, so a
  company goes on it only the way it goes in the register.
- An assessment marked "inferred" says on the page that part of it is our reading,
  not the company's words.

## Gavin's founder story on /about (proposed 28 December 2026)

Written from `Novous-Data`'s own dictated words and approved by him on
28 December. Settled when the pull request that adds this entry is merged.

- `/about` gains "Why we started it", signed by Gavin, above the masthead, and
  his one-sentence bio inside the masthead.
- The story names Alex and says the two have been friends their whole lives, so
  `arowsom-oss` should confirm he is happy with that before merging.
- Its last paragraph describes a phone alert, a personalized newsletter and a
  map of ships. It opens "Here's what we're building toward" because none of
  those exists yet.
- Alex's bio is empty and nothing shows for it until he writes one.

## Filing Watch, second sweep (proposed 28 December 2026)

Proposed and drafted by Claude for `arowsom-oss`. Nothing here
is settled until the pull request that adds this entry is merged.

- **What it adds.** 10 company assessments across six entries, from SEC
  filings dated 12 November to 8 December 2026: Section 232 metals 3, Hormuz 2,
  DRAM and NAND 2, and one each for the Rhine at Kaub, the gallium ban and
  de minimis. No existing assessment, summary, review date or severity
  changed. Tickers were checked against the SEC's company_tickers.json.
- **A founder picks the severities.** Claude drafted them (5 low, 5 moderate,
  none high). Gavin McGreevy approved all ten on 28 December with two
  changes: Ambarella from low to moderate, citing its 24 November guidance,
  and Viking's call transcript swapped for a Seatrade Cruise News report.
  That leaves 4 low and 6 moderate. Merging after reading them is the founder's choice of them; change
  any that look wrong first.
- **Checked twice.** A second pass read every filing again on 28 December and
  corrected seven mechanisms and one source. Viking's filing does not name its
  rivers; its chief executive named the Danube and the Rhine on the August
  results call, which is why that one is `reported`.
- **Some show as stale from the first day,** because `asOf` is the filing's
  date and `STALE_AFTER_DAYS` is still 21. That question stays open (26 November
  entry).
- **Left out: only a risk, or no stated effect on the company.** Edgewell and
  Construction Partners describe higher costs from the strait only in their risk
  factors, and neither ties its results to it. MACOM, Micron and Amtech also
  list risks only.
- **Left out: the company says it was not material.** Donaldson, Embecta and
  Odysight.
- **Left out: the cause is the war, not the strait.** Helmerich & Payne's rig
  suspensions follow the hostilities. Birkenstock's loss is mainly weaker demand.
- **Left out: net gain, or a mixed picture.** Tanker and LPG carrier owners earn
  more from longer voyages. Ecopetrol pays more for gas but also sells oil.
  Hewlett Packard Enterprise had memory shortages, but its margin rose.
- **Left out: a different rule.** Nvidia's H200 sales to China fall under another
  licence regime than the 19 November rule, and China restricted them too.
- **Left out: text that repeats another company's.** LSEB Creative's de minimis
  passage closely matches lululemon's.
- **Left out: a forecast.** Flex LNG expects a weak market, names new ships first
  as the cause, and shows no loss of its own so far.

## The company site (proposed 30 December 2026)

Asked for by `Novous-Data` on 29 December 2026: redesign the site, keep some of
it, make it feel like a real company's site, add the Radar and access to a beta
called Beta 4, give the newsletter its own page, show every product, and put
transitions on the home page. Drafted by Claude. A new look and a new section need
both founders, and `arowsom-oss` had left both open (the look until after
31 January, the Radar "not for now"), so **nothing here is settled until
`arowsom-oss` merges the pull request that adds this entry.** Merging is the
agreement.

**It can be taken in two parts.** Set `radarBetaEnabled` to `false` in
`src/config/launch.ts` and the Radar pages 404 and leave the menu, the footer, the
home page and the sitemap, with the rest of the redesign unchanged.

**Decided by `arowsom-oss` on 30 December 2026.** Merge the new look with the
Radar switched off (`radarBetaEnabled` is `false`), so what the lines here say
about the Radar pages does not apply until someone switches it on. The headline
is cut to "See which companies a disruption reaches.": the site measures ship
traffic at ten waterways only, so it cannot say how much trade a disruption
stops.

**What changes for a reader**

- **The home page** opens on a world chart of the places we track, follows one real
  disruption from the water to the SEC filing that proves it, then shows ship
  traffic, the products, a company search, the newsletter, the people and the
  method. Everything on it is derived; there is no new manual step.
- **New pages:** `/products` (everything we make, in one list), `/radar` (what the
  Trade Radar is), `/radar/beta-4` (the beta itself, open to everyone),
  `/newsletter` (what it is, when it comes, the past issues) and `/press` (logo
  files and how to describe us).
- **A Products menu** in the header, then Trade Radar, Disruptions, Newsletter and
  Company.
- **A new look**, a nautical chart: navy, pale blue, sand and one magenta. The logo
  is drawn from the artwork. Rules in CLAUDE.md §9, which this change rewrites.

**What stays**

- Every existing address still works. No register claim, severity, confidence,
  date or source changed, and no company was added or removed. The Hormuz filings
  page and its count are untouched.
- No new package, no account, no form that collects anything, no price, no
  tracking. `/privacy` is still accurate and its wording is unchanged.
- The published method and corrections policy are word for word the same.
- The founder story is unchanged. Alex's one-sentence bio is still empty and
  nothing shows for it.

**About Radar Beta 4**

- It shows the register on a world chart, with search and filters. It plots
  places, not ships: the free ship feed the earlier Radar was planned on closes on
  31 December 2026, and nothing on the page is described as live.
- It is a new, light build inside this site, not the earlier Radar page that lives
  on claude.ai. Pull request #112 also adds a `/radar` page and a data
  snapshot; if both are wanted, #112 needs to be rebased onto this one.
- Ship traffic on it is the Mancalë Index's own weekly figure, which had not been
  refreshed since the week of 30 November when this was written. The page says so.
  Running `npm run mancale` clears it.

**Rules it proposes to change**, each marked as proposed in CLAUDE.md: Rule 1 (the
counts and traffic figures on the Radar), §13 (the Radar's search and filters) and
§9 (the design rules).

**Removed:** the small locator map under the old home page lead. The Radar does
its job, including the list of posts tagged with a place.

**Scored against `DESIGN-RUBRIC.md`:** 53 of 68 before, 64 after, gates passed.
Claude built it and scored it, so read the total as leaning high. The points not
taken: gaps in a few boxes on `/mancale` (A3), no new photographs (C1), old and
new copy still mix British and American spelling (D3), and one target-size
finding on the `/mancale` map that was there before (E4).

## My portfolio and the terminal page (proposed 30 December 2026)

Asked for by `Novous-Data` on 30 December 2026: a place to list the companies you
own or follow and see what reaches them, a "check my portfolio" step on every
disruption, and one free desktop app that anyone can get from this site. Drafted
by Claude on top of the company site merged the same day. **Nothing here is
settled until `arowsom-oss` merges the pull request that adds this entry.**
Merging is the agreement.

**It can be taken in two parts.** `portfolioEnabled` and `terminalEnabled` in
`src/config/launch.ts` each take their page down and out of the menu, the
products page, the footer and the sitemap.

**What it adds**

- **`/portfolio`.** The reader's list is kept in their own browser and compared
  there with the open register. It is never sent anywhere, and `/privacy` now
  says so. Each result is an assessment already on the site, with its severity,
  confidence, date and source. **There is no blended score**, which keeps
  CLAUDE.md §6c rule 1. A name the register does not have reads "Not assessed
  yet", and the page says that is not the same as safe.
- **A "Check my portfolio" button** on each open disruption.
- **`/download`**, the page for the desktop app. No file is hosted, so the page
  says the app is not out yet and offers no download. Adding a release to
  `src/config/terminal.ts` turns the buttons on.

**What both founders still have to decide before the app goes out**

1. **The name.** It is Nala Terminal for now. NALA is a payments company, a NALA
   application for data and AI software is on file at the US trademark office,
   and other software uses the name. It is one line in `src/config/terminal.ts`.
2. **Who signs it.** Unsigned, both Apple and Microsoft warn people off it.
   Signing needs paid accounts in an adult's or a company's name.
3. **The app's own ratings.** They are blended scores, which this site does not
   publish. They say how exposed a company is, never whether an event is good or bad
   for it or what its shares will do (`Novous-Data`, 30 December: "what companies are
   exposed, not a prediction"). They stay in the app, with their method and how it
   was checked. Whether the
   site should ever show one is a separate decision.
4. **Where the files live.** They are too big for this repository.

**The Trade Radar pages are untouched.** `radarBetaEnabled` stays `false`, as
decided on 30 December.

## One page to cite: Hormuz in SEC filings (proposed 28 December 2026)

`Novous-Data` asked for it on 28 December: a simple public page with one clear
figure that people can reference. Drafted by Claude; settled when the pull
request that adds this entry is merged.

- `/filings/hormuz` groups the companies already on `/filings` for Hormuz: those
  that say the conflict hurt them, one that names it among several causes, and
  those that say the effect is small or none so far. Only the first group is in
  the headline count.
- The count is made at build time. The sorting is by hand, in
  `src/lib/hormuz-filings.ts`. A company added to the register later shows as
  "Not sorted yet" until someone reads its filing and sorts it.
- It adds no company. One assessment changed: Del Monte's now includes the
  $1.7 million of other product charges in the same results release, which the
  earlier wording left out.
- `CLAUDE.md` Rule 1 gains a proposed paragraph for the one count.
- Checked before merging: every company's figures against its SEC document.
  Mosaic's $380 million now says it is against a year earlier. Thor is sorted as
  one cause among several. Northern Technologies is left unsorted and uncounted
  until `Novous-Data` decides.
