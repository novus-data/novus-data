/**
 * Trade Radar storage on the machine that runs it: the latest snapshot, the
 * count history detection learns from, and the research lists it reads.
 *
 * Layout under RADAR_DATA_DIR (default .radar/, git-ignored):
 *   latest.json                 the newest snapshot, replaced atomically
 *   history/YYYY-MM-DD.jsonl    one HistoryRow per line, counts only, never positions
 */

import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { parsePortCargoList, type PortCargoList } from '@/lib/radar/cargo';
import { parsePublishAlso } from '@/lib/radar/public';
import type { HistoryRow, RadarSnapshot, RadarSourceId, Zone } from '@/lib/radar/types';

/** How much history is kept in memory: the 4-week baseline plus a week of slack. */
export const HISTORY_DAYS = 35;
const DAY_MS = 86_400_000;

export interface RadarConfig {
  aisKey: string | undefined;
  aisScope: 'world' | 'zones';
  refreshSeconds: number;
  windowSeconds: number;
  onceListenSeconds: number;
  host: string;
  port: number;
  dataDir: string;
  researchDir: string | undefined;
  /** The Trade Radar page (one HTML file), served at / when set. */
  appPage: string | undefined;
  adsbTypes: string[];
  openSkyId: string | undefined;
  openSkySecret: string | undefined;
  /** Vercel Blob read-write token. Unset means nothing is ever uploaded. Never logged. */
  blobToken: string | undefined;
  /** How often the running radar uploads the public snapshot. Never more than hourly (Blob's free tier). */
  publishSeconds: number;
  /** Sources the founders cleared for the site beyond those whose terms allow it (RADAR_PUBLISH_ALSO). */
  publishAlso: RadarSourceId[];
}

function intFrom(value: string | undefined, fallback: number, min: number, max: number): number {
  const n = value === undefined || value.trim() === '' ? NaN : Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Reads the radar's settings from an env object. Secrets are kept as-is and never logged. */
export function readConfig(env: Record<string, string | undefined>, cwd: string): RadarConfig {
  const types = (env.RADAR_ADSB_TYPES ?? '')
    .split(',')
    .map((t) => t.trim().toUpperCase())
    .filter((t) => /^[A-Z0-9]{2,4}$/.test(t));
  return {
    aisKey: env.AISSTREAM_API_KEY?.trim() || undefined,
    aisScope: env.RADAR_AIS_SCOPE === 'zones' ? 'zones' : 'world',
    // 20 minutes by default; never faster than 2, because adsb.lol is a shared free service.
    refreshSeconds: intFrom(env.RADAR_REFRESH_SECONDS, 1_200, 120, 3_600),
    windowSeconds: intFrom(env.RADAR_WINDOW_SECONDS, 900, 300, 7_200),
    onceListenSeconds: intFrom(env.RADAR_ONCE_LISTEN_SECONDS, 60, 10, 600),
    host: env.RADAR_HOST?.trim() || '127.0.0.1',
    port: intFrom(env.RADAR_PORT, 8787, 1, 65_535),
    dataDir: path.resolve(cwd, env.RADAR_DATA_DIR?.trim() || '.radar'),
    researchDir: env.RADAR_RESEARCH_DIR?.trim() ? path.resolve(cwd, env.RADAR_RESEARCH_DIR.trim()) : undefined,
    appPage: env.RADAR_APP_PAGE?.trim() ? path.resolve(cwd, env.RADAR_APP_PAGE.trim()) : undefined,
    adsbTypes: types.length ? types : [],
    openSkyId: env.OPENSKY_CLIENT_ID?.trim() || undefined,
    openSkySecret: env.OPENSKY_CLIENT_SECRET?.trim() || undefined,
    blobToken: env.RADAR_BLOB_TOKEN?.trim() || undefined,
    // 3 hours by default: about 240 uploads a month, well inside Blob's free 2,000.
    publishSeconds: intFrom(env.RADAR_PUBLISH_SECONDS, 10_800, 3_600, 86_400),
    publishAlso: parsePublishAlso(env.RADAR_PUBLISH_ALSO),
  };
}

/** Write to a temporary file, then rename, so a reader never sees half a snapshot. */
export async function writeLatest(dataDir: string, snapshot: RadarSnapshot): Promise<string> {
  await mkdir(dataDir, { recursive: true });
  const file = path.join(dataDir, 'latest.json');
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(snapshot));
  await rename(tmp, file);
  return file;
}

export async function appendHistory(dataDir: string, rows: HistoryRow[]): Promise<void> {
  if (!rows.length) return;
  const dir = path.join(dataDir, 'history');
  await mkdir(dir, { recursive: true });
  const byDay = new Map<string, string[]>();
  for (const row of rows) {
    const day = row.at.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    byDay.set(day, [...(byDay.get(day) ?? []), JSON.stringify(row)]);
  }
  for (const [day, lines] of byDay) await appendFile(path.join(dir, `${day}.jsonl`), lines.join('\n') + '\n');
}

function isHistoryRow(value: unknown): value is HistoryRow {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  const countOrNull = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);
  return (
    typeof r.at === 'string' &&
    !Number.isNaN(Date.parse(r.at)) &&
    typeof r.zoneId === 'string' &&
    countOrNull(r.shipsHeard) &&
    countOrNull(r.underway) &&
    countOrNull(r.stationary) &&
    countOrNull(r.aircraftHeard) &&
    !!r.sourceRecords &&
    typeof r.sourceRecords === 'object'
  );
}

/** Loads the last HISTORY_DAYS of history. A damaged line is skipped, not fatal. */
export async function loadHistory(dataDir: string, now: Date): Promise<{ rows: HistoryRow[]; skipped: number }> {
  const dir = path.join(dataDir, 'history');
  if (!existsSync(dir)) return { rows: [], skipped: 0 };
  const cutoff = new Date(now.getTime() - HISTORY_DAYS * DAY_MS).toISOString().slice(0, 10);
  const files = (await readdir(dir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f) && f.slice(0, 10) >= cutoff).sort();
  const rows: HistoryRow[] = [];
  let skipped = 0;
  for (const f of files) {
    for (const line of (await readFile(path.join(dir, f), 'utf8')).split('\n')) {
      if (!line.trim()) continue;
      try {
        const parsed: unknown = JSON.parse(line);
        if (isHistoryRow(parsed)) rows.push(parsed);
        else skipped += 1;
      } catch {
        skipped += 1;
      }
    }
  }
  return { rows, skipped };
}

/** Drops rows older than HISTORY_DAYS before `now`, in place order. */
export function trimHistory(rows: HistoryRow[], now: Date): HistoryRow[] {
  const cutoff = now.getTime() - HISTORY_DAYS * DAY_MS;
  return rows.filter((r) => Date.parse(r.at) >= cutoff);
}

export interface ResearchInputs {
  cargoList: PortCargoList | null;
  /** Zone id to disruption ids in the Novus register, from places-to-disruptions.json. */
  zoneDisruptions: Record<string, string[]> | undefined;
  problems: string[];
}

/**
 * The research file names places by the repo's node ids (`hormuz`,
 * `la-long-beach`) with older ids as aliases; the radar's zones add a kind
 * prefix to ports and air hubs (`port-la-long-beach`, `air-dubai`). A place
 * links to a zone when its id or an alias equals the zone id with or without
 * that prefix. Places with no zone (Kaub, Odesa) are simply not used.
 */
export function zoneDisruptionLinks(body: unknown, zones: Zone[]): Record<string, string[]> {
  if (!body || typeof body !== 'object' || !Array.isArray((body as { places?: unknown }).places)) {
    throw new Error('expected { places: [{ placeId, aliases, disruptionIds }] }');
  }
  const out: Record<string, string[]> = {};
  const bare = (zoneId: string) => zoneId.replace(/^(port|air)-/, '');
  for (const place of (body as { places: unknown[] }).places) {
    if (!place || typeof place !== 'object') continue;
    const p = place as Record<string, unknown>;
    const names = [p.placeId, ...(Array.isArray(p.aliases) ? p.aliases : [])].filter((n): n is string => typeof n === 'string');
    const ids = (Array.isArray(p.disruptionIds) ? p.disruptionIds : []).filter(
      (id): id is string => typeof id === 'string' && /^[A-Za-z0-9._-]{1,120}$/.test(id),
    );
    for (const zone of zones) {
      if (names.some((n) => n === zone.id || n === bare(zone.id))) out[zone.id] = [...new Set([...(out[zone.id] ?? []), ...ids])];
    }
  }
  return out;
}

/**
 * Reads the research thread's lists if they are there. Missing files are
 * normal (the radar runs without cargo guesses or disruption links); a file
 * that is there but unreadable is reported.
 */
export async function loadResearch(researchDir: string | undefined, zones: Zone[]): Promise<ResearchInputs> {
  const out: ResearchInputs = { cargoList: null, zoneDisruptions: undefined, problems: [] };
  if (!researchDir) return out;

  const cargoFile = path.join(researchDir, 'port-cargo.json');
  if (existsSync(cargoFile)) {
    try {
      out.cargoList = parsePortCargoList(JSON.parse(await readFile(cargoFile, 'utf8')), 'port-cargo.json');
    } catch (error) {
      out.problems.push(`port-cargo.json could not be read: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  const linksFile = path.join(researchDir, 'places-to-disruptions.json');
  if (existsSync(linksFile)) {
    try {
      out.zoneDisruptions = zoneDisruptionLinks(JSON.parse(await readFile(linksFile, 'utf8')), zones);
    } catch (error) {
      out.problems.push(`places-to-disruptions.json could not be read: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }
  return out;
}
