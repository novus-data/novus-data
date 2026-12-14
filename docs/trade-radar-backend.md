# Trade Radar back end

A small always-on program that listens to live ship and aircraft feeds,
refreshes every 20 minutes, flags places where traffic looks wrong against
its own history, and serves the newest snapshot as JSON for the Trade Radar
page. It runs on a machine we own (the NUC), not on Vercel, because AIS is a
long-lived socket and the history has to persist.

Format of what it serves: `src/lib/radar/types.ts`, described for the page in
the project file `trade-radar/schema.md`.

**Status: written and tested with mock feeds only.** The feeds could not be
reached from where it was built, so the first real run is the test. Run
`npm run radar:once` first and read the source table it prints.

## Run it

```sh
npm ci
cp .env.example .env.local     # then fill in AISSTREAM_API_KEY at least
npm run radar:once             # listens 60 s, writes .radar/latest.json, prints each source's status
npm run radar:run              # keeps running; serves http://127.0.0.1:8787/snapshot.json and /health
```

Keep `radar:run` alive with whatever the NUC already uses (systemd, pm2, a
tmux session). It stops cleanly on Ctrl-C or SIGTERM. Everything it writes
goes under `.radar/` (git-ignored):

- `latest.json`: the newest snapshot, replaced atomically.
- `history/YYYY-MM-DD.jsonl`: zone counts per refresh. Counts only, never
  positions. Detection reads the last 35 days. A few MB a month.

To run the page and its data as one program, set `RADAR_APP_PAGE` to the
page's `index.html` and open `http://127.0.0.1:8787/`. The page finds
`/snapshot.json` on the same origin. To open it from an iPad on the same
Wi-Fi, also set `RADAR_HOST=0.0.0.0` and use the NUC's address.

It binds to `127.0.0.1` by default. To let the page read it from elsewhere,
set `RADAR_HOST=0.0.0.0` and put it behind a tunnel or reverse proxy with
HTTPS; that choice, and any account it needs, is the founders'.

### Settings (`.env.local`)

| Name | Default | What it does |
| --- | --- | --- |
| `AISSTREAM_API_KEY` | none | The existing Novus key. Without it there are no ships outside the northern Baltic. |
| `RADAR_REFRESH_SECONDS` | 1200 | Time between refreshes. Never below 120. |
| `RADAR_WINDOW_SECONDS` | 900 | A ship counts if heard this recently. |
| `RADAR_ONCE_LISTEN_SECONDS` | 60 | How long `radar:once` listens first. |
| `RADAR_AIS_SCOPE` | world | `zones` subscribes only to the radar's ports and chokepoints (less data, no world map). |
| `RADAR_HOST` / `RADAR_PORT` | 127.0.0.1 / 8787 | Where the snapshot is served. |
| `RADAR_DATA_DIR` | .radar | Where `latest.json` and history go. |
| `RADAR_RESEARCH_DIR` | none | Folder with the research thread's `port-cargo.json` and `places-to-disruptions.json`. Without it, no cargo guesses or disruption links. |
| `RADAR_APP_PAGE` | none | Path to the Trade Radar page's `index.html`. When set, it is served at `/` on the same port, so one program runs the page and its data. |
| `RADAR_ADSB_TYPES` | B77L,B748,B744,MD11 | Aircraft types followed worldwide. |
| `OPENSKY_CLIENT_ID` / `_SECRET` | none | Leave unset: OpenSky's terms are non-commercial. |

## Sources and their terms (checked 7 Dec 2026)

| Source | What it gives | Commercial use | Notes |
| --- | --- | --- | --- |
| AISStream | Ships worldwide, from land receivers | **Unconfirmed** | No terms page found. Homepage says new sign-ups and key creation are disabled, so we reuse the existing key. 3 connections per IP and per account: the radar holds 1 for as long as it runs, and the site's own short samples use the same key. |
| Digitraffic (Fintraffic) | Ships in Finnish and northern Baltic waters | Allowed, CC BY 4.0 | Attribution required: "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY". |
| adsb.lol | Aircraft near each hub, freighter types, emergency squawks | **Unconfirmed** for the live API | Its historical data is ODbL 1.0 (commercial use allowed, attribution, share-alike for a derived database). The live API page states no licence and says keys will come for feeders. Rate limits are dynamic; the radar pauses 1.5 s between requests and stops a refresh on a 429. |
| OpenSky | Aircraft | Not allowed | Off unless both credentials are set. |

Checked and left out: adsb.fi and airplanes.live (both non-commercial only),
Kystverket's open Norwegian AIS (allowed under NLOD, but it is raw NMEA and
needs a decoder this repo doesn't have).

**Not possible on free, commercially safe terms:** every plane in the world
(adsb.lol gives no full feed to non-feeders; feeding needs a receiver), and
diverted flights (that needs flight plans; the radar uses hub traffic drops
and emergency squawks instead).

## What it flags

Rules are in `src/lib/radar/detect.ts`. In short: a zone can't flag until it
has 14 days of its own history; flags compare like with like (same hour of
day, then same hour of week); a feed outage raises `source-gap` and
suppresses drops; drops need 3 low refreshes in a row; every flag carries the
numbers it rests on and never names a cause. The thresholds are first
guesses, to tune after a few weeks.

## Publishing to the site (proposed 14 December 2026)

The radar can upload a **public** snapshot to Vercel Blob for `/radar` on
novusdata.news (behind `radarEnabled`, off). `src/lib/radar/public.ts` builds
it from the full snapshot by removing things, never adding: only feeds whose
terms allow it (Digitraffic) unless `RADAR_PUBLISH_ALSO` names more; no cargo
guesses, destinations, IMO, call signs, draught or aircraft identities;
military and law-enforcement names withheld; at most 1,500 ships; the AIS
caveats inside the file. Without `RADAR_BLOB_TOKEN` it writes
`public-snapshot.json` next to `latest.json` and uploads nothing.

- `npm run radar:publish-once`: one refresh that keeps its history, then one
  upload. The scheduled GitHub job runs this every 3 hours.
- `npm run radar:run`: uploads every `RADAR_PUBLISH_SECONDS` (default 3 h,
  never under 1 h) when the token is set.

Setup is DEPLOY.md Part 5d. Cargo guesses never reach the public file, so
decision 1 below only matters for the private radar.

## Decisions for both founders before anything goes public

1. **Cargo guesses vs CLAUDE.md §6d.** The radar guesses cargo from a ship's
   destination and the research port list (discharge ports only, always "low"
   confidence, with its basis). §6d forbids cargo claims from AIS on the
   public site. Keep the radar private, or change the rule.
2. **AISStream commercial use** is unconfirmed, and the key is shared with
   the site.
3. **adsb.lol's live API licence** is unstated; if it follows the ODbL,
   publishing a derived database means share-alike.
4. **Exposing the server** beyond the NUC (tunnel, domain, HTTPS).
