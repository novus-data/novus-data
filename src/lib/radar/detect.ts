/**
 * Problem detection: comparing this refresh's counts with the radar's own
 * history, and raising a flag only when the gap is large and the evidence is
 * stated. Pure functions.
 *
 * ---------------------------------------------------------------------------
 * THE RULES
 *
 * 1. No baseline, no flag. A zone needs MIN_HISTORY_DAYS of history and
 *    MIN_BASELINE_READINGS comparable readings before it can flag. Until then
 *    it is listed in `baselineBuilding` and the page says so.
 * 2. Like with like. The baseline is the median of readings at the same time
 *    of week (once there are BASELINE_WEEKS of history) or the same time of
 *    day (before that), within BASELINE_HOUR_TOLERANCE hours. Ports are
 *    busier on some days and hours than others; comparing 3 a.m. Sunday with
 *    noon Wednesday would invent problems.
 * 3. A feed outage is not a real drop. If a source returned far fewer records
 *    than its own recent median (SOURCE_GAP_RATIO), the radar raises a
 *    `source-gap` flag and raises no drop flag for any zone that source feeds.
 * 4. Drops must persist. Transit and airspace drops need DROP_CONSECUTIVE
 *    refreshes in a row below the threshold; one quiet reading is noise.
 * 5. Every flag carries the numbers it rests on, the method, the window and
 *    the sources, and a flag never states a cause. "More ships stopped than
 *    usual" is what the data says; "port congestion caused by X" is a claim
 *    for the register, with a source.
 *
 * The thresholds are first guesses, chosen to be conservative, and are meant
 * to be tuned after a few weeks of real history. They are printed on the page
 * through `THRESHOLDS`, so a reader can see exactly what triggers a flag.
 * ---------------------------------------------------------------------------
 */

import { EMERGENCY_SQUAWKS } from './aircraft';
import type { FlagLevel, HistoryRow, RadarAircraft, RadarFlag, RadarSourceId, Zone, ZoneStats } from './types';

export const THRESHOLDS = {
  /** Stationary ships at least this far above baseline (as a fraction), and at least BUILDUP_MIN_EXTRA more ships. */
  buildupWatch: 0.5,
  buildupWarning: 1.0,
  buildupMinExtra: 15,
  /** Ships under way at least this far below baseline. */
  transitWatch: 0.4,
  transitWarning: 0.6,
  /** Aircraft heard at least this far below baseline. */
  airspaceWatch: 0.5,
  airspaceWarning: 0.75,
  /** A baseline smaller than this is too thin to call a drop against. */
  minBaselineForDrop: 10,
} as const;

export const MIN_HISTORY_DAYS = 14;
export const BASELINE_WEEKS = 4;
export const BASELINE_HOUR_TOLERANCE = 1;
export const MIN_BASELINE_READINGS = 8;
export const DROP_CONSECUTIVE = 3;
export const SOURCE_GAP_RATIO = 0.5;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Hours between two instants, folded onto a cycle of `periodHours` (24 for a day, 168 for a week). */
function cyclicHourGap(aMs: number, bMs: number, periodHours: number): number {
  const diff = Math.abs(aMs - bMs) / HOUR_MS;
  const folded = diff % periodHours;
  return Math.min(folded, periodHours - folded);
}

export interface Baseline {
  value: number;
  method: string;
  readings: number;
}

type Metric = 'shipsHeard' | 'underway' | 'stationary' | 'aircraftHeard';

/**
 * The baseline for one zone and metric at `at`, from history strictly before
 * `at`. Null when the history is too short or too thin (rule 1).
 */
export function baselineFor(history: HistoryRow[], zoneId: string, metric: Metric, at: string): Baseline | null {
  const atMs = Date.parse(at);
  const rows = history.filter((r) => r.zoneId === zoneId && r[metric] !== null && Date.parse(r.at) < atMs);
  if (!rows.length) return null;
  const oldest = Math.min(...rows.map((r) => Date.parse(r.at)));
  const spanDays = (atMs - oldest) / DAY_MS;
  if (spanDays < MIN_HISTORY_DAYS) return null;

  const weekly = spanDays >= BASELINE_WEEKS * 7;
  const period = weekly ? 168 : 24;
  const lookbackDays = weekly ? BASELINE_WEEKS * 7 : MIN_HISTORY_DAYS;
  const comparable = rows.filter(
    (r) => atMs - Date.parse(r.at) <= lookbackDays * DAY_MS && cyclicHourGap(atMs, Date.parse(r.at), period) <= BASELINE_HOUR_TOLERANCE,
  );
  if (comparable.length < MIN_BASELINE_READINGS) return null;
  const value = median(comparable.map((r) => r[metric] as number));
  if (value === null) return null;
  const when = weekly ? `the same hour of the week over the last ${BASELINE_WEEKS} weeks` : `the same hour of the day over the last ${MIN_HISTORY_DAYS} days`;
  return {
    value,
    readings: comparable.length,
    method: `Median of ${comparable.length} earlier readings at ${when} (within ${BASELINE_HOUR_TOLERANCE} hour), from this radar's own history`,
  };
}

const pct = (observed: number, baseline: number) => Math.round(((observed - baseline) / baseline) * 100);

export interface DetectInput {
  zones: Zone[];
  stats: ZoneStats[];
  aircraft: RadarAircraft[];
  /** History INCLUDING this refresh's rows (so consecutive-drop checks can see them). */
  history: HistoryRow[];
  /** Data time of this refresh. */
  at: string;
  /** Records each live source returned this refresh. */
  sourceRecords: Partial<Record<RadarSourceId, number>>;
  /** Place-to-disruption links from the research list, by zone id. */
  zoneDisruptions?: Record<string, string[]>;
}

export interface DetectResult {
  flags: RadarFlag[];
  baselineBuilding: string[];
}

/** Each source's median record count over the last day of refreshes, from history. */
function sourceMedians(history: HistoryRow[], at: string): Partial<Record<RadarSourceId, number>> {
  const atMs = Date.parse(at);
  const perRefresh = new Map<string, HistoryRow['sourceRecords']>();
  for (const r of history) {
    const t = Date.parse(r.at);
    if (t < atMs && atMs - t <= DAY_MS) perRefresh.set(r.at, r.sourceRecords);
  }
  const out: Partial<Record<RadarSourceId, number>> = {};
  const ids = new Set([...perRefresh.values()].flatMap((rec) => Object.keys(rec) as RadarSourceId[]));
  for (const id of ids) {
    const m = median([...perRefresh.values()].map((rec) => rec[id]).filter((v): v is number => typeof v === 'number'));
    if (m !== null) out[id] = m;
  }
  return out;
}

export function detect(input: DetectInput): DetectResult {
  const { zones, stats, aircraft, history, at, sourceRecords } = input;
  const links = input.zoneDisruptions ?? {};
  const flags: RadarFlag[] = [];
  const building = new Set<string>();
  const stamp = at.slice(0, 16) + 'Z';

  // Rule 3: source gaps first, so drops can be suppressed.
  const medians = sourceMedians(history, at);
  const gapped = new Set<RadarSourceId>();
  for (const [id, m] of Object.entries(medians) as [RadarSourceId, number][]) {
    const now = sourceRecords[id] ?? 0;
    if (m >= 50 && now < m * SOURCE_GAP_RATIO) {
      gapped.add(id);
      flags.push({
        id: `source-gap:${id}:${stamp}`,
        kind: 'source-gap',
        zoneId: null,
        level: 'watch',
        title: `Feed ${id} returned far less than usual`,
        detectedAt: at,
        evidence: {
          metric: 'records returned by the feed',
          observed: now,
          baseline: m,
          baselineMethod: 'Median records per refresh over the last 24 hours of this radar’s refreshes',
          changePct: pct(now, m),
          window: { from: null, to: at },
          sourceIds: [id],
        },
        caveats: ['This is about the feed, not the world. Counts from this feed are not compared with their baselines until it recovers.'],
        relatedDisruptionIds: [],
      });
    }
  }

  const recentRows = (zoneId: string) =>
    history
      .filter((r) => r.zoneId === zoneId && Date.parse(r.at) <= Date.parse(at))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, DROP_CONSECUTIVE);

  for (const s of stats) {
    const zone = zones.find((z) => z.id === s.zoneId);
    if (!zone || !s.sourceIds.length) continue;
    const suppressed = s.sourceIds.some((id) => gapped.has(id));
    const window = { from: s.from, to: s.to };
    const related = links[zone.id] ?? [];

    if (zone.kind === 'air-hub') {
      if (s.aircraftHeard === null) continue;
      const base = baselineFor(history, zone.id, 'aircraftHeard', at);
      if (!base) {
        building.add(zone.id);
        continue;
      }
      if (suppressed || base.value < THRESHOLDS.minBaselineForDrop) continue;
      const level = dropLevel(recentRows(zone.id), 'aircraftHeard', base.value, THRESHOLDS.airspaceWatch, THRESHOLDS.airspaceWarning);
      if (level) {
        flags.push({
          id: `airspace-drop:${zone.id}:${stamp}`,
          kind: 'airspace-drop',
          zoneId: zone.id,
          level,
          title: `Fewer aircraft than usual around ${zone.name}`,
          detectedAt: at,
          evidence: {
            metric: 'aircraft heard in the area',
            observed: s.aircraftHeard,
            baseline: base.value,
            baselineMethod: base.method,
            changePct: pct(s.aircraftHeard, base.value),
            window,
            sourceIds: s.sourceIds,
          },
          caveats: [
            `Below the threshold on ${DROP_CONSECUTIVE} refreshes in a row.`,
            'ADS-B comes from volunteer receivers; a receiver going offline looks like fewer aircraft.',
          ],
          relatedDisruptionIds: related,
        });
      }
      continue;
    }

    // Ships.
    if (s.stationary === null || s.underway === null) continue;
    const stillBase = baselineFor(history, zone.id, 'stationary', at);
    const movingBase = baselineFor(history, zone.id, 'underway', at);
    if (!stillBase && !movingBase) {
      building.add(zone.id);
      continue;
    }
    if (suppressed) continue;

    if (stillBase) {
      const extra = s.stationary - stillBase.value;
      const ratio = stillBase.value > 0 ? extra / stillBase.value : Infinity;
      if (extra >= THRESHOLDS.buildupMinExtra && ratio >= THRESHOLDS.buildupWatch) {
        flags.push({
          id: `anchorage-buildup:${zone.id}:${stamp}`,
          kind: 'anchorage-buildup',
          zoneId: zone.id,
          level: ratio >= THRESHOLDS.buildupWarning ? 'warning' : 'watch',
          title: `More ships stopped than usual at ${zone.name}`,
          detectedAt: at,
          evidence: {
            metric: 'ships heard with speed under 1 knot',
            observed: s.stationary,
            baseline: stillBase.value,
            baselineMethod: stillBase.method,
            changePct: stillBase.value > 0 ? pct(s.stationary, stillBase.value) : null,
            window,
            sourceIds: s.sourceIds,
          },
          caveats: [
            'Ships waiting can mean congestion, weather, a closure, or ordinary scheduling. The data shows the count, not the reason.',
            'Positions and speeds are reported by the ships themselves and are unchecked.',
          ],
          relatedDisruptionIds: related,
        });
      }
    }

    if (zone.kind === 'chokepoint' && movingBase && movingBase.value >= THRESHOLDS.minBaselineForDrop) {
      const level = dropLevel(recentRows(zone.id), 'underway', movingBase.value, THRESHOLDS.transitWatch, THRESHOLDS.transitWarning);
      if (level) {
        flags.push({
          id: `transit-drop:${zone.id}:${stamp}`,
          kind: 'transit-drop',
          zoneId: zone.id,
          level,
          title: `Fewer ships moving than usual through ${zone.name}`,
          detectedAt: at,
          evidence: {
            metric: 'ships heard under way (1 knot or more)',
            observed: s.underway,
            baseline: movingBase.value,
            baselineMethod: movingBase.method,
            changePct: pct(s.underway, movingBase.value),
            window,
            sourceIds: s.sourceIds,
          },
          caveats: [
            `Below the threshold on ${DROP_CONSECUTIVE} refreshes in a row.`,
            'Coverage comes from receivers on land; GPS interference is documented in the Gulf and the Red Sea and can move or hide positions.',
          ],
          relatedDisruptionIds: related,
        });
      }
    }
  }

  // Emergency squawks: no baseline, only what the transponder says.
  for (const a of aircraft) {
    const meaning = a.squawk ? EMERGENCY_SQUAWKS[a.squawk] : undefined;
    if (!meaning) continue;
    const label = a.callsign ?? a.registration ?? a.hex;
    flags.push({
      id: `emergency-squawk:${a.hex}:${stamp}`,
      kind: 'emergency-squawk',
      zoneId: a.zoneId,
      level: 'watch',
      title: `${label} is squawking ${a.squawk} (${meaning})`,
      detectedAt: a.seenAt,
      evidence: {
        metric: 'transponder code',
        observed: Number(a.squawk),
        baseline: null,
        baselineMethod: null,
        changePct: null,
        window: { from: a.seenAt, to: a.seenAt },
        sourceIds: [a.source],
      },
      caveats: ['A squawk is set by the crew and can be set in error or briefly. It says nothing about cargo or cause.'],
      relatedDisruptionIds: [],
    });
  }

  return { flags, baselineBuilding: [...building].sort() };
}

/** The drop level if each of the last DROP_CONSECUTIVE rows is below the watch threshold; null otherwise. */
function dropLevel(rows: HistoryRow[], metric: Metric, baseline: number, watch: number, warning: number): FlagLevel | null {
  if (rows.length < DROP_CONSECUTIVE) return null;
  const values = rows.map((r) => r[metric]);
  if (values.some((v) => v === null)) return null;
  const drops = (values as number[]).map((v) => (baseline - v) / baseline);
  if (!drops.every((d) => d >= watch)) return null;
  return drops.every((d) => d >= warning) ? 'warning' : 'watch';
}
