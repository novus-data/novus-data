/**
 * Trade Radar back end: collects ships and aircraft, refreshes on a timer,
 * flags problems, and serves the newest snapshot to the Trade Radar page.
 *
 *   npm run radar:run    keep running: refresh every RADAR_REFRESH_SECONDS and serve
 *                        GET /snapshot.json and GET /health on RADAR_HOST:RADAR_PORT
 *   npm run radar:once   listen for RADAR_ONCE_LISTEN_SECONDS, write one snapshot,
 *                        print the source table and exit (no history is written)
 *   npm run radar:publish-once
 *                        the same, but keeps the history and uploads the public
 *                        snapshot (scripts/radar/publish.ts); the scheduled job runs this
 *
 * radar:run also uploads the public snapshot every RADAR_PUBLISH_SECONDS when
 * RADAR_BLOB_TOKEN is set. Without the token nothing is ever uploaded.
 *
 * Settings come from the environment or .env.local; see .env.example and
 * docs/trade-radar-backend.md. NOTHING HERE HAS RUN AGAINST THE REAL FEEDS YET:
 * run `npm run radar:once` on the machine that will host it and read the table.
 */

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';

import { RADAR_ZONES } from '@/lib/radar/zones';
import { mergeAircraft } from '@/lib/radar/aircraft';
import { createShipTable } from '@/lib/radar/ships';
import { assembleSnapshot, type SourceRun } from '@/lib/radar/snapshot';
import type { HistoryRow, RadarAircraft, RadarSnapshot } from '@/lib/radar/types';
import { blank, heading, info, loadEnvLocal, ok, warn } from '../lib/cli';
import { DEFAULT_FREIGHTER_TYPES, collectAdsbLol, collectDigitraffic, collectOpenSky, startAisStream, type AisStreamHandle } from './collectors';
import { publishSnapshot } from './publish';
import { appendHistory, loadHistory, loadResearch, readConfig, trimHistory, writeLatest, type RadarConfig } from './store';

const DAY_MS = 86_400_000;
/** Digitraffic's vessel list (names, types, destinations) is pulled once an hour, not every refresh. */
const DIGITRAFFIC_STATIC_EVERY_MS = 3_600_000;
/** Ships not heard for two days are forgotten, so a long run cannot fill the table. */
const PRUNE_AFTER_MS = 2 * DAY_MS;

const stamp = () => new Date().toISOString().slice(0, 19) + 'Z';
const log = (line: string) => info(`${stamp()}  ${line}`);

function printSources(snapshot: RadarSnapshot): void {
  for (const s of snapshot.sources) {
    const line = `${s.id.padEnd(11)} ${s.status.padEnd(7)} ${String(s.records).padStart(6)} records  latest ${s.latestDataAt ?? '-'}${s.note ? `  ${s.note}` : ''}`;
    if (s.status === 'ok') ok(line);
    else if (s.status === 'off') info(line);
    else warn(line);
  }
  const flags = snapshot.flags.length;
  info(`${flags} flag${flags === 1 ? '' : 's'}; ${snapshot.baselineBuilding.length} of ${snapshot.zones.length} zones still building a baseline.`);
}

interface Radar {
  refresh(options: { writeHistory: boolean }): Promise<RadarSnapshot>;
  latest(): RadarSnapshot | null;
  close(): void;
}

async function createRadar(config: RadarConfig): Promise<Radar> {
  const table = createShipTable();
  let history: HistoryRow[] = [];
  let latestSnapshot: RadarSnapshot | null = null;
  let lastStaticPull = 0;
  let lastPrune = Date.now();

  const loaded = await loadHistory(config.dataDir, new Date());
  history = loaded.rows;
  log(`History: ${loaded.rows.length} rows loaded${loaded.skipped ? `, ${loaded.skipped} damaged lines skipped` : ''}.`);

  let ais: AisStreamHandle | null = null;
  if (config.aisKey) {
    ais = startAisStream({ key: config.aisKey, table, scope: config.aisScope, log });
  } else {
    warn('AISSTREAM_API_KEY is not set: no live ships outside the Baltic (Digitraffic) this run.');
  }
  const adsbTypes = config.adsbTypes.length ? config.adsbTypes : DEFAULT_FREIGHTER_TYPES;

  return {
    latest: () => latestSnapshot,

    async refresh({ writeHistory }) {
      const nowMs = Date.now();
      const since = new Date(nowMs - config.windowSeconds * 1000).toISOString();

      const withVessels = nowMs - lastStaticPull >= DIGITRAFFIC_STATIC_EVERY_MS;
      if (withVessels) lastStaticPull = nowMs;

      const [digitraffic, adsb, opensky, research] = await Promise.all([
        collectDigitraffic(table, { withVessels, windowSeconds: config.windowSeconds }),
        collectAdsbLol({ types: adsbTypes }),
        collectOpenSky(config.openSkyId, config.openSkySecret),
        loadResearch(config.researchDir, RADAR_ZONES),
      ]);
      for (const problem of research.problems) warn(problem);

      const aisRun: SourceRun = ais
        ? ais.takeRun(config.windowSeconds)
        : { id: 'aisstream', status: 'no-key', note: 'No AISStream key is set on this machine.', latestDataAt: null, windowSeconds: config.windowSeconds, records: 0 };

      table.expire(since);
      if (nowMs - lastPrune >= DAY_MS) {
        const removed = table.prune(new Date(nowMs - PRUNE_AFTER_MS).toISOString());
        lastPrune = nowMs;
        if (removed) log(`Forgot ${removed} ships not heard for two days.`);
      }
      if (table.overflow()) warn(`The ship table is full; ${table.overflow()} ships were not tracked.`);

      const aircraft: RadarAircraft[] = mergeAircraft([adsb.aircraft, opensky.aircraft]);
      const { snapshot, newHistory } = assembleSnapshot({
        generatedAt: new Date().toISOString(),
        zones: RADAR_ZONES,
        runs: [aisRun, digitraffic, adsb.run, opensky.run],
        ships: table.ships(since),
        aircraft,
        history,
        cargoList: research.cargoList,
        zoneDisruptions: research.zoneDisruptions,
      });

      if (writeHistory && newHistory.length) {
        await appendHistory(config.dataDir, newHistory);
        history = trimHistory([...history, ...newHistory], new Date());
      }
      const file = await writeLatest(config.dataDir, snapshot);
      latestSnapshot = snapshot;
      log(`Snapshot written to ${file}: ${snapshot.ships.length} ships, ${snapshot.aircraft.length} aircraft.`);
      return snapshot;
    },

    close() {
      ais?.close();
    },
  };
}

function serve(config: RadarConfig, radar: Radar): http.Server {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://radar.local');
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    };
    if (req.method === 'OPTIONS') {
      res.writeHead(204, headers).end();
      return;
    }
    if (req.method !== 'GET') {
      res.writeHead(405, headers).end();
      return;
    }
    if (config.appPage && (url.pathname === '/' || url.pathname === '/index.html')) {
      // Serve only this one file, so the page and its data share an origin and no folder is exposed.
      const page = config.appPage;
      stat(page)
        .then((info) => {
          if (!info.isFile()) throw new Error('not a file');
          res.writeHead(200, { ...headers, 'content-type': 'text/html; charset=utf-8', 'content-length': String(info.size) });
          createReadStream(page).on('error', () => res.destroy()).pipe(res);
        })
        .catch(() => res.writeHead(404, headers).end());
      return;
    }
    const snapshot = radar.latest();
    if (url.pathname === '/snapshot.json') {
      if (!snapshot) {
        res.writeHead(503, { ...headers, 'content-type': 'application/json' }).end(JSON.stringify({ error: 'The first refresh has not finished yet.' }));
        return;
      }
      res.writeHead(200, { ...headers, 'content-type': 'application/json' }).end(JSON.stringify(snapshot));
      return;
    }
    if (url.pathname === '/health') {
      const body = snapshot
        ? { ok: true, generatedAt: snapshot.generatedAt, sources: snapshot.sources.map((s) => ({ id: s.id, status: s.status, latestDataAt: s.latestDataAt, records: s.records })) }
        : { ok: false, generatedAt: null, sources: [] };
      res.writeHead(snapshot ? 200 : 503, { ...headers, 'content-type': 'application/json' }).end(JSON.stringify(body));
      return;
    }
    res.writeHead(404, headers).end();
  });
  server.listen(config.port, config.host, () => {
    log(`Serving http://${config.host}:${config.port}/snapshot.json`);
    if (config.appPage) log(`Serving the Trade Radar page at http://${config.host}:${config.port}/`);
  });
  return server;
}

/** Upload the public file. Returns false on failure; the radar keeps running either way. */
async function publish(config: RadarConfig, snapshot: RadarSnapshot): Promise<boolean> {
  try {
    const result = await publishSnapshot(snapshot, config);
    const size = `${Math.round(result.bytes / 1_000)} KB, ${result.ships} ships, ${result.flags} flags`;
    if (result.status === 'not-configured') {
      info(`Public snapshot written to ${result.localFile} (${size}). RADAR_BLOB_TOKEN is not set, so nothing was uploaded.`);
    } else {
      log(`Public snapshot uploaded (${size}): ${result.url}`);
    }
    return true;
  } catch (error) {
    // The Blob client's messages name the problem, not the token; nothing else is printed.
    warn(`Upload failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    return false;
  }
}

async function main(): Promise<void> {
  loadEnvLocal();
  const once = process.argv.includes('--once');
  const config = readConfig(process.env, process.cwd());

  heading(once ? 'Trade Radar: one refresh' : 'Trade Radar back end');
  info(`Data folder ${config.dataDir}; research lists ${config.researchDir ?? 'not set (no cargo guesses or disruption links)'}.`);
  info(`Ships heard in the last ${config.windowSeconds / 60} minutes count; AIS scope ${config.aisScope}.`);
  blank();

  const radar = await createRadar(config);

  if (once) {
    if (config.aisKey) {
      log(`Listening to AISStream for ${config.onceListenSeconds} s before the refresh.`);
      await new Promise((r) => setTimeout(r, config.onceListenSeconds * 1000));
    }
    try {
      // --keep-history: the scheduled GitHub job restores the history folder from its cache,
      // so a one-off refresh there must add to it, or no baseline would ever build.
      const snapshot = await radar.refresh({ writeHistory: process.argv.includes('--keep-history') });
      blank();
      printSources(snapshot);
      if (process.argv.includes('--publish')) {
        blank();
        const ok = await publish(config, snapshot);
        if (!ok) process.exitCode = 1;
      }
    } finally {
      radar.close();
    }
    return;
  }

  const server = serve(config, radar);
  let running = false;
  let lastPublish = 0;
  if (config.blobToken) log(`Uploading the public snapshot every ${config.publishSeconds / 3_600} hours.`);
  const tick = async () => {
    if (running) {
      warn('The previous refresh is still running; skipping this one.');
      return;
    }
    running = true;
    try {
      const snapshot = await radar.refresh({ writeHistory: true });
      printSources(snapshot);
      if (config.blobToken && Date.now() - lastPublish >= config.publishSeconds * 1000) {
        lastPublish = Date.now();
        await publish(config, snapshot);
      }
    } catch (error) {
      warn(`Refresh failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
      running = false;
    }
  };

  // Give the AIS socket one minute to fill before the first snapshot.
  const first = setTimeout(tick, config.aisKey ? 60_000 : 0);
  const timer = setInterval(tick, config.refreshSeconds * 1000);
  log(`Refreshing every ${config.refreshSeconds / 60} minutes.`);

  const stop = () => {
    log('Stopping.');
    clearTimeout(first);
    clearInterval(timer);
    radar.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5_000).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((error) => {
  warn(`Trade Radar stopped: ${error instanceof Error ? error.message : 'unknown error'}`);
  process.exit(1);
});
