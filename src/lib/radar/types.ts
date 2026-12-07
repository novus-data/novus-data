/**
 * Trade Radar — the snapshot format the radar back end writes and the radar
 * page reads. Schema id `novus-trade-radar/1`.
 *
 * Pure types and constants, no side effects. The prose version, with the
 * rules the page has to keep, is docs/trade-radar-backend.md ("The snapshot").
 * If the two ever differ, this file wins and the doc gets fixed.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS LAYER IS, AND WHAT IT IS NOT
 *
 * The radar is a private tool meant to run on a small home server (the NUC),
 * not a page of novusdata.news. It keeps a live table of ships and aircraft
 * heard on free public feeds, counts what it hears in a fixed list of places,
 * remembers those COUNTS (never positions) so it has a baseline, and raises a
 * flag when a count moves far from its own baseline.
 *
 * It inherits the live layer's rules (§6d) because they are about the data,
 * not the page:
 *   - every time is the time inside the upstream data, never our clock;
 *   - a source that failed carries no data, not stale data;
 *   - AIS carries no cargo, owner or operator. `cargoGuess` is the one
 *     exception, always labelled an inference, always naming its basis;
 *   - no tracks: one latest position per ship or aircraft, held in memory;
 *   - unknown is a displayed state, never guessed.
 *
 * Publishing any of this on novusdata.news is a separate decision for both
 * founders: the site's rules for ships and aircraft (§6a "The ships panel")
 * are stricter than this file, and win there.
 * ---------------------------------------------------------------------------
 */

import type { AircraftCategory } from '../live/air';
import type { BoundingBox } from '../live/types';
import type { ShipCategory } from '../live/vessels';

export const RADAR_SCHEMA = 'novus-trade-radar/1' as const;

export type RadarSourceId = 'aisstream' | 'digitraffic' | 'adsblol' | 'opensky';
export type RadarSourceKind = 'ships' | 'aircraft';
export type SourceState = 'ok' | 'no-key' | 'failed' | 'off';
export type CommercialUse = 'allowed' | 'not-allowed' | 'unconfirmed';

export interface SourceStatus {
  id: RadarSourceId;
  kind: RadarSourceKind;
  name: string;
  url: string;
  status: SourceState;
  /** Plain words when status is not ok. Never contains a key or upstream error text. */
  note: string | null;
  coverage: string;
  /** Newest time inside this source's data this refresh, or null. */
  latestDataAt: string | null;
  /** How long this refresh listened, or the oldest data it accepts, in seconds. */
  windowSeconds: number;
  /** Positions kept from this source this refresh. */
  records: number;
  commercialUse: CommercialUse;
  terms: string;
}

export type ZoneKind = 'chokepoint' | 'port' | 'air-hub';

export interface Zone {
  id: string;
  name: string;
  kind: ZoneKind;
  lat: number;
  lon: number;
  /** [[south, west], [north, east]]. */
  box: BoundingBox;
}

export interface ZoneStats {
  zoneId: string;
  /** Data times: the earliest and latest sighting counted. Null when nothing was heard. */
  from: string | null;
  to: string | null;
  shipsHeard: number | null;
  underway: number | null;
  stationary: number | null;
  /** Speed not reported, so neither under way nor stationary. */
  speedUnknown: number | null;
  byCategory: Partial<Record<ShipCategory, number>> | null;
  aircraftHeard: number | null;
  /** Which sources fed this zone's counts this refresh. */
  sourceIds: RadarSourceId[];
}

export type NavStatus = 'under-way' | 'at-anchor' | 'moored' | 'restricted' | 'aground' | 'other';

export type CargoConfidence = 'low' | 'medium';

export interface CargoGuess {
  cargo: string;
  confidence: CargoConfidence;
  /** One sentence naming what the guess rests on. */
  basis: string;
  /** Where the port-to-cargo list came from (a path or a URL to the research file). */
  listSource: string;
}

export interface RadarShip {
  mmsi: string;
  name: string | null;
  imo: number | null;
  callsign: string | null;
  shipType: number | null;
  category: ShipCategory;
  /** ISO 3166 alpha-2 from the MMSI prefix, or null. Usually, not always, the flag state. */
  flag: string | null;
  lat: number;
  lon: number;
  sog: number | null;
  cog: number | null;
  heading: number | null;
  navStatus: NavStatus | null;
  /** Crew-typed and unchecked. */
  destination: string | null;
  draughtM: number | null;
  zoneId: string | null;
  seenAt: string;
  source: RadarSourceId;
  cargoGuess: CargoGuess | null;
}

export type Emergency = 'none' | 'general' | 'lifeguard' | 'minfuel' | 'nordo' | 'unlawful' | 'downed';

export interface RadarAircraft {
  hex: string;
  callsign: string | null;
  registration: string | null;
  typeCode: string | null;
  category: AircraftCategory;
  lat: number;
  lon: number;
  altitudeFt: number | null;
  onGround: boolean;
  groundSpeedKt: number | null;
  track: number | null;
  squawk: string | null;
  emergency: Emergency | null;
  zoneId: string | null;
  seenAt: string;
  source: RadarSourceId;
}

export type FlagKind = 'anchorage-buildup' | 'transit-drop' | 'airspace-drop' | 'emergency-squawk' | 'source-gap';
export type FlagLevel = 'watch' | 'warning';

export interface FlagEvidence {
  metric: string;
  observed: number;
  /** Null only for kinds that need no baseline (emergency-squawk). */
  baseline: number | null;
  baselineMethod: string | null;
  changePct: number | null;
  window: { from: string | null; to: string | null };
  sourceIds: RadarSourceId[];
}

export interface RadarFlag {
  id: string;
  kind: FlagKind;
  zoneId: string | null;
  level: FlagLevel;
  title: string;
  /** Data time of the reading that triggered it. */
  detectedAt: string;
  evidence: FlagEvidence;
  caveats: string[];
  /** Filled only from the research thread's place-to-disruption list. */
  relatedDisruptionIds: string[];
}

export interface SnapshotLimits {
  shipsCap: number;
  shipsLeftOut: number;
  aircraftCap: number;
  aircraftLeftOut: number;
}

export interface RadarSnapshot {
  schema: typeof RADAR_SCHEMA;
  /** When our code wrote the file. Not a data time; never shown as "data as of". */
  generatedAt: string;
  /** True only for hand-assembled demo files. */
  sample: boolean;
  sources: SourceStatus[];
  zones: Zone[];
  zoneStats: ZoneStats[];
  ships: RadarShip[];
  aircraft: RadarAircraft[];
  flags: RadarFlag[];
  /** Zones still collecting history, so no flag can be raised for them yet. */
  baselineBuilding: string[];
  limits: SnapshotLimits;
  attribution: string[];
}

/** One stored row of history: counts per zone per refresh. Never positions. */
export interface HistoryRow {
  /** Data time the counts describe (the latest sighting counted, across sources). */
  at: string;
  zoneId: string;
  shipsHeard: number | null;
  underway: number | null;
  stationary: number | null;
  aircraftHeard: number | null;
  /** Total records each source returned this refresh, so a feed outage is not read as a real drop. */
  sourceRecords: Partial<Record<RadarSourceId, number>>;
}
