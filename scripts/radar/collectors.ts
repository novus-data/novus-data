/**
 * Trade Radar collectors: the only code in the radar that touches the network.
 * Each takes a `fetchImpl` (or a socket factory) so the tests can run with no
 * network at all.
 *
 * NOTHING HERE HAS RUN AGAINST THE REAL SERVICES YET. It was written where the
 * network could not reach them. Run `npm run radar:once` on the NUC first and
 * read the source table it prints.
 *
 * Secrets (AISSTREAM_API_KEY, OpenSky credentials) go into the request that
 * needs them and nowhere else: never into a note, a log line or the snapshot.
 * Upstream error text is never echoed, because it can repeat the key.
 */

import { RADAR_ZONES } from '@/lib/radar/zones';
import { AIR_NODES } from '@/lib/live/air-nodes';
import { fetchOpenSky } from '@/lib/live/sources/opensky';
import { fromOpenSky, mergeAircraft, parseReadsb } from '@/lib/radar/aircraft';
import {
  parseAisStreamMessage,
  parseDigitrafficLocations,
  parseDigitrafficVessels,
  type ShipTable,
} from '@/lib/radar/ships';
import type { SourceRun } from '@/lib/radar/snapshot';
import type { RadarAircraft } from '@/lib/radar/types';

/** A generic client name, so no personal detail travels in a header. */
export const USER_AGENT = 'NovusTradeRadar/0.1';

// ---------------------------------------------------------------------------
// AISStream: one long-lived socket
// ---------------------------------------------------------------------------

export const AISSTREAM_URL = 'wss://stream.aisstream.io/v0/stream';
const MESSAGE_TYPES = ['PositionReport', 'StandardClassBPositionReport', 'ShipStaticData', 'StaticDataReport'];

export interface AisStreamOptions {
  key: string;
  table: ShipTable;
  /** 'world' subscribes to the whole globe; 'zones' only to the radar's ship zones. */
  scope: 'world' | 'zones';
  socketFactory?: (url: string) => WebSocket;
  log?: (line: string) => void;
}

export interface AisStreamHandle {
  /** State for this refresh, then counters reset. */
  takeRun(windowSeconds: number): SourceRun;
  close(): void;
}

export function aisBoundingBoxes(scope: 'world' | 'zones'): number[][][] {
  if (scope === 'world') return [[[-90, -180], [90, 180]]];
  return RADAR_ZONES.filter((z) => z.kind !== 'air-hub').map((z) => z.box.map(([lat, lon]) => [lat, lon]));
}

/**
 * Keeps one socket open, reconnecting with a growing pause (5 s doubling to
 * 5 minutes) when it closes. AISStream allows three connections per IP and per
 * account, and the Novus site uses the same key for its own short samples, so
 * this deliberately never opens a second socket.
 */
export function startAisStream(options: AisStreamOptions): AisStreamHandle {
  const log = options.log ?? (() => {});
  const make = options.socketFactory ?? ((url: string) => new WebSocket(url));
  let socket: WebSocket | null = null;
  let closed = false;
  let backoffMs = 5_000;
  let messages = 0;
  let kept = 0;
  let latest: string | null = null;
  let connected = false;
  let lastProblem: string | null = 'Not connected yet.';
  let timer: ReturnType<typeof setTimeout> | null = null;

  function connect(): void {
    if (closed) return;
    socket = make(AISSTREAM_URL);
    socket.addEventListener('open', () => {
      connected = true;
      lastProblem = null;
      backoffMs = 5_000;
      socket?.send(
        JSON.stringify({ APIKey: options.key, BoundingBoxes: aisBoundingBoxes(options.scope), FilterMessageTypes: MESSAGE_TYPES }),
      );
      log('AISStream connected.');
    });
    socket.addEventListener('message', (event: MessageEvent) => {
      messages += 1;
      let data: unknown;
      try {
        data = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data as ArrayBuffer).toString('utf8'));
      } catch {
        return;
      }
      // AISStream reports a bad key or subscription as {"error": "..."}; never echo it.
      if (data && typeof data === 'object' && 'error' in data) {
        lastProblem = 'AISStream refused the subscription. Check AISSTREAM_API_KEY on this machine.';
        return;
      }
      const parsed = parseAisStreamMessage(data);
      if (parsed.kind === 'position') {
        options.table.position(parsed.position);
        if (parsed.metaName) options.table.static(parsed.metaName);
        kept += 1;
        if (!latest || parsed.position.seenAt > latest) latest = parsed.position.seenAt;
      } else if (parsed.kind === 'static') {
        options.table.static(parsed.update);
      }
    });
    socket.addEventListener('close', () => {
      connected = false;
      if (closed) return;
      lastProblem = lastProblem ?? 'The AISStream connection closed; reconnecting.';
      log(`AISStream closed; reconnecting in ${Math.round(backoffMs / 1000)} s.`);
      timer = setTimeout(connect, backoffMs);
      backoffMs = Math.min(backoffMs * 2, 300_000);
    });
    socket.addEventListener('error', () => {
      lastProblem = lastProblem ?? 'Could not reach AISStream.';
    });
  }

  connect();

  return {
    takeRun(windowSeconds: number): SourceRun {
      const run: SourceRun = {
        id: 'aisstream',
        status: kept > 0 ? 'ok' : 'failed',
        note: kept > 0 ? (connected ? null : 'Connection dropped during this refresh; positions heard before it are kept.') : (lastProblem ?? 'No positions heard this refresh.'),
        latestDataAt: latest,
        windowSeconds,
        records: kept,
      };
      log(`AISStream: ${messages} messages, ${kept} positions this refresh.`);
      messages = 0;
      kept = 0;
      return run;
    },
    close(): void {
      closed = true;
      if (timer) clearTimeout(timer);
      socket?.close();
    },
  };
}

// ---------------------------------------------------------------------------
// Digitraffic: a REST pull each refresh
// ---------------------------------------------------------------------------

export const DIGITRAFFIC_LOCATIONS = 'https://meri.digitraffic.fi/api/ais/v1/locations';
export const DIGITRAFFIC_VESSELS = 'https://meri.digitraffic.fi/api/ais/v1/vessels';

const headers = (extra: Record<string, string> = {}) => ({
  'user-agent': USER_AGENT,
  // Digitraffic asks API users to identify their application in this header.
  'digitraffic-user': USER_AGENT,
  accept: 'application/json',
  ...extra,
});

async function getJson(url: string, fetchImpl: typeof fetch, timeoutMs = 30_000): Promise<{ ok: true; body: unknown } | { ok: false; status: number | null }> {
  try {
    const response = await fetchImpl(url, { headers: headers(), signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, body: await response.json() };
  } catch {
    return { ok: false, status: null };
  }
}

export async function collectDigitraffic(
  table: ShipTable,
  options: { fetchImpl?: typeof fetch; withVessels: boolean; windowSeconds: number },
): Promise<SourceRun> {
  const fetchImpl = options.fetchImpl ?? fetch;
  if (options.withVessels) {
    const vessels = await getJson(DIGITRAFFIC_VESSELS, fetchImpl, 60_000);
    if (vessels.ok) for (const update of parseDigitrafficVessels(vessels.body)) table.static(update);
  }
  const res = await getJson(DIGITRAFFIC_LOCATIONS, fetchImpl, 60_000);
  if (!res.ok) {
    return {
      id: 'digitraffic',
      status: 'failed',
      note: res.status ? `Digitraffic answered HTTP ${res.status}.` : 'Digitraffic could not be reached in time.',
      latestDataAt: null,
      windowSeconds: options.windowSeconds,
      records: 0,
    };
  }
  const parsed = parseDigitrafficLocations(res.body);
  for (const p of parsed.positions) table.position(p);
  return {
    id: 'digitraffic',
    status: parsed.positions.length ? 'ok' : 'failed',
    note: parsed.positions.length ? null : 'Digitraffic returned no readable positions.',
    latestDataAt: parsed.latest,
    windowSeconds: options.windowSeconds,
    records: parsed.positions.length,
  };
}

// ---------------------------------------------------------------------------
// adsb.lol: point queries at the air hubs, freighter types, emergency squawks
// ---------------------------------------------------------------------------

export const ADSBLOL_API = 'https://api.adsb.lol/v2';

/** Nautical miles from a hub's centre that cover its box (0.4° each way) with room to spare. */
const HUB_RADIUS_NM = 40;

/**
 * Aircraft types mostly flown as freighters. A type is not a cargo: some of
 * these fly passengers (747-400s, a few 747-8s), and many freighters are other
 * types. The page has to say so.
 */
export const DEFAULT_FREIGHTER_TYPES = ['B77L', 'B748', 'B744', 'MD11'];

export interface AdsbOptions {
  fetchImpl?: typeof fetch;
  types: string[];
  /** Pause between requests, to stay well inside a shared free service's limits. */
  pauseMs?: number;
}

export async function collectAdsbLol(options: AdsbOptions): Promise<{ run: SourceRun; aircraft: RadarAircraft[] }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const pause = options.pauseMs ?? 1_500;
  const urls = [
    ...AIR_NODES.map((n) => `${ADSBLOL_API}/point/${n.lat}/${n.lon}/${HUB_RADIUS_NM}`),
    ...options.types.map((t) => `${ADSBLOL_API}/type/${encodeURIComponent(t)}`),
    ...['7500', '7600', '7700'].map((s) => `${ADSBLOL_API}/sqk/${s}`),
  ];
  const lists: RadarAircraft[][] = [];
  let failures = 0;
  let latest: string | null = null;
  for (const [i, url] of urls.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, pause));
    const res = await getJson(url, fetchImpl);
    if (!res.ok) {
      failures += 1;
      if (res.status === 429) break; // rate-limited: stop this refresh, no retry loop
      continue;
    }
    const parsed = parseReadsb(res.body, 'adsblol');
    lists.push(parsed.aircraft);
    if (parsed.latest && (!latest || parsed.latest > latest)) latest = parsed.latest;
  }
  const aircraft = mergeAircraft(lists);
  const allFailed = lists.length === 0;
  return {
    aircraft,
    run: {
      id: 'adsblol',
      status: allFailed ? 'failed' : 'ok',
      note: allFailed
        ? 'adsb.lol could not be read this refresh.'
        : failures
          ? `${failures} of ${urls.length} adsb.lol requests failed; the air hubs they cover may read low.`
          : null,
      latestDataAt: latest,
      windowSeconds: 60,
      records: aircraft.length,
    },
  };
}

// ---------------------------------------------------------------------------
// OpenSky: off unless both credentials are set (non-commercial terms)
// ---------------------------------------------------------------------------

export async function collectOpenSky(clientId: string | undefined, clientSecret: string | undefined, fetchImpl?: typeof fetch): Promise<{ run: SourceRun; aircraft: RadarAircraft[] }> {
  if (!clientId || !clientSecret) {
    return { aircraft: [], run: { id: 'opensky', status: 'off', note: 'Off: OpenSky’s terms are non-commercial, and no credentials are set.', latestDataAt: null, windowSeconds: 0, records: 0 } };
  }
  try {
    const raw = await fetchOpenSky(clientId, clientSecret, { fetchImpl });
    const aircraft = fromOpenSky(raw.results.flatMap((r) => r.sightings));
    const latest = raw.results.map((r) => r.latest).filter((t): t is string => !!t).sort().at(-1) ?? null;
    return { aircraft, run: { id: 'opensky', status: aircraft.length ? 'ok' : 'failed', note: aircraft.length ? null : 'OpenSky returned no aircraft.', latestDataAt: latest, windowSeconds: 60, records: aircraft.length } };
  } catch (error) {
    // LiveSourceError messages are written by us and never contain the secret.
    const note = error instanceof Error && error.name === 'LiveSourceError' ? error.message : 'OpenSky could not be read.';
    return { aircraft: [], run: { id: 'opensky', status: 'failed', note, latestDataAt: null, windowSeconds: 0, records: 0 } };
  }
}
