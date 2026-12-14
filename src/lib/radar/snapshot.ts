/**
 * Assembling one snapshot from what the collectors produced. Pure: the runner
 * passes everything in, including the clock reading for `generatedAt`.
 */

import { guessCargo, type PortCargoList } from './cargo';
import { detect } from './detect';
import { RADAR_SOURCES } from './sources';
import { computeZoneStats, historyRows } from './stats';
import {
  RADAR_SCHEMA,
  type HistoryRow,
  type RadarAircraft,
  type RadarShip,
  type RadarSnapshot,
  type RadarSourceId,
  type SourceStatus,
  type Zone,
} from './types';

export const SHIPS_CAP = 50_000;
export const AIRCRAFT_CAP = 20_000;

/** What one source produced this refresh, before it becomes a SourceStatus. */
export interface SourceRun {
  id: RadarSourceId;
  status: SourceStatus['status'];
  note: string | null;
  latestDataAt: string | null;
  windowSeconds: number;
  records: number;
}

export interface AssembleInput {
  generatedAt: string;
  sample?: boolean;
  zones: Zone[];
  runs: SourceRun[];
  ships: RadarShip[];
  aircraft: RadarAircraft[];
  /** History from earlier refreshes. This refresh's rows are added inside. */
  history: HistoryRow[];
  cargoList: PortCargoList | null;
  zoneDisruptions?: Record<string, string[]>;
}

export interface AssembleResult {
  snapshot: RadarSnapshot;
  /** Rows to append to the history store. Empty when no source had data (nothing honest to record). */
  newHistory: HistoryRow[];
}

/** Under way first, then most recently heard: if a cap bites, the moving picture survives. */
function capShips(ships: RadarShip[]): { kept: RadarShip[]; leftOut: number } {
  if (ships.length <= SHIPS_CAP) return { kept: ships, leftOut: 0 };
  const sorted = [...ships].sort((a, b) => Number((b.sog ?? 0) >= 1) - Number((a.sog ?? 0) >= 1) || b.seenAt.localeCompare(a.seenAt));
  return { kept: sorted.slice(0, SHIPS_CAP), leftOut: ships.length - SHIPS_CAP };
}

export function assembleSnapshot(input: AssembleInput): AssembleResult {
  const live = input.runs.filter((r) => r.status === 'ok').map((r) => r.id);
  const { kept: ships, leftOut: shipsLeftOut } = capShips(input.ships.map((s) => ({ ...s, cargoGuess: guessCargo(s, input.cargoList) })));
  const aircraft = input.aircraft.slice(0, AIRCRAFT_CAP);
  const aircraftLeftOut = Math.max(0, input.aircraft.length - AIRCRAFT_CAP);

  // Stats are made from every ship heard, before any cap.
  const zoneStats = computeZoneStats(input.zones, input.ships, input.aircraft, live);

  const latest = input.runs
    .map((r) => r.latestDataAt)
    .filter((t): t is string => !!t)
    .sort()
    .at(-1);
  const sourceRecords = Object.fromEntries(input.runs.filter((r) => r.status === 'ok').map((r) => [r.id, r.records]));
  const newHistory = latest && !input.sample ? historyRows(zoneStats, latest, sourceRecords) : [];

  const { flags, baselineBuilding } = latest
    ? detect({
        zones: input.zones,
        stats: zoneStats,
        aircraft,
        history: [...input.history, ...newHistory],
        at: latest,
        sourceRecords,
        zoneDisruptions: input.zoneDisruptions,
      })
    : { flags: [], baselineBuilding: [] }; // no live data: nothing is covered, so nothing is building

  const sources: SourceStatus[] = input.runs.map((r) => {
    const meta = RADAR_SOURCES[r.id];
    return {
      id: r.id,
      kind: meta.kind,
      name: meta.name,
      url: meta.url,
      status: r.status,
      note: r.note,
      coverage: meta.coverage,
      latestDataAt: r.status === 'ok' ? r.latestDataAt : null,
      windowSeconds: r.windowSeconds,
      records: r.status === 'ok' ? r.records : 0,
      commercialUse: meta.commercialUse,
      terms: meta.terms,
    };
  });

  const attribution = input.runs
    .filter((r) => r.status === 'ok')
    .map((r) => RADAR_SOURCES[r.id].attribution)
    .filter((a): a is string => !!a);

  return {
    snapshot: {
      schema: RADAR_SCHEMA,
      generatedAt: input.generatedAt,
      sample: Boolean(input.sample),
      sources,
      zones: input.zones,
      zoneStats,
      ships,
      aircraft,
      flags,
      baselineBuilding,
      limits: { shipsCap: SHIPS_CAP, shipsLeftOut, aircraftCap: AIRCRAFT_CAP, aircraftLeftOut },
      attribution,
    },
    newHistory,
  };
}
