/**
 * Trade Radar — the PUBLIC snapshot: what may leave the machine that runs the
 * radar and be read by anyone who has the file's address. Pure, no I/O.
 * Schema id `novus-trade-radar-public/1`.
 *
 * ---------------------------------------------------------------------------
 * WHY A SECOND FORMAT
 *
 * The full snapshot (types.ts) is a private tool's working file. It holds
 * things the site's rules never let out (§6a "The ships panel", §6d): cargo
 * guesses, crew-typed destinations, call signs, aircraft identities, and data
 * from feeds whose terms are not cleared for a product that may charge. The
 * public file is built from it by REMOVING, never by adding:
 *
 *   - a source is published only if its terms allow commercial use, or the
 *     founders named it in RADAR_PUBLISH_ALSO. A source marked "not-allowed"
 *     is never published, whatever that list says;
 *   - anything that rests on an unpublished source goes too: its ships, any
 *     zone count it fed (null, never a smaller number), and any flag whose
 *     evidence names it;
 *   - no aircraft is ever identified: the list is always empty, only counts
 *     travel (§6d Part 3B: "Unmatched aircraft are counted, never identified");
 *   - a ship shows only what the ships panel may show: name (withheld for
 *     military and law-enforcement types), MMSI, flag from MMSI, type, speed,
 *     course, navigational status and when it was heard. No cargo, no
 *     destination, no IMO, call sign or draught, no trail;
 *   - the AIS caveats travel inside the file, so no reader gets the ships
 *     without them.
 *
 * `dataAsOf` is the newest time inside published data, never our clock.
 * ---------------------------------------------------------------------------
 */

import { NAME_WITHHELD_TYPES } from '../live/vessel-filter';
import type { ShipCategory } from '../live/vessels';
import { RADAR_SOURCES } from './sources';
import type {
  NavStatus,
  RadarFlag,
  RadarSnapshot,
  RadarSourceId,
  SourceStatus,
  Zone,
  ZoneStats,
} from './types';

export const PUBLIC_SCHEMA = 'novus-trade-radar-public/1' as const;

/** Ships kept in the public file. Zone counts are made from every ship, before this cap. */
export const PUBLIC_SHIPS_CAP = 1_500;

/** The public file must stay small enough for a phone and for Vercel Blob's free transfer. */
export const PUBLIC_MAX_BYTES = 750_000;

/** Printed in the file, so a reader never gets the ships without them. Same rules as §6a "Copy rules". */
export const PUBLIC_CAVEATS: readonly string[] = [
  'Every ship position, name and type is reported by the ship itself and is unchecked. GPS interference is documented in the Gulf and the Red Sea.',
  'Coverage comes from receivers on land, so an empty area means no signal was heard, not that no ship is there.',
  'Ships that are not moving report less often and are under-represented.',
  'A ship’s type says nothing about what it carries.',
  'The flag is read from the MMSI number and usually, not always, matches the ship’s registration.',
  'A flag compares a count with this radar’s own history at the same hour. It never states a cause.',
];

export interface PublicShip {
  mmsi: string;
  /** Null when not heard, or withheld (see nameWithheld). */
  name: string | null;
  nameWithheld: boolean;
  shipType: number | null;
  category: ShipCategory;
  flag: string | null;
  lat: number;
  lon: number;
  sog: number | null;
  cog: number | null;
  navStatus: NavStatus | null;
  zoneId: string | null;
  seenAt: string;
  source: RadarSourceId;
}

export type PublicSourceStatus = SourceStatus & {
  /** False when this source's data was left out of the public file. */
  published: boolean;
};

export interface PublicSnapshot {
  schema: typeof PUBLIC_SCHEMA;
  /** When the radar wrote the full snapshot. Not a data time. */
  generatedAt: string;
  /** Newest time inside published data, or null when nothing published was heard. */
  dataAsOf: string | null;
  sources: PublicSourceStatus[];
  zones: Zone[];
  zoneStats: ZoneStats[];
  ships: PublicShip[];
  /** Always empty: aircraft are counted, never identified. Kept so readers of the full format don't break. */
  aircraft: [];
  flags: RadarFlag[];
  baselineBuilding: string[];
  limits: { shipsCap: number; shipsLeftOut: number };
  attribution: string[];
  caveats: readonly string[];
}

export interface PublicOptions {
  /** Extra sources the founders cleared, from RADAR_PUBLISH_ALSO. */
  alsoPublish?: readonly RadarSourceId[];
  shipsCap?: number;
}

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** Which sources may leave the machine. "not-allowed" is never published, whatever the list says. */
export function publishedSourceIds(alsoPublish: readonly RadarSourceId[] = []): Set<RadarSourceId> {
  const ids = new Set<RadarSourceId>();
  for (const meta of Object.values(RADAR_SOURCES)) {
    if (meta.commercialUse === 'allowed') ids.add(meta.id);
    else if (meta.commercialUse === 'unconfirmed' && alsoPublish.includes(meta.id)) ids.add(meta.id);
  }
  return ids;
}

/** Reads RADAR_PUBLISH_ALSO ("aisstream,adsblol"). Unknown names are ignored, never guessed. */
export function parsePublishAlso(value: string | undefined): RadarSourceId[] {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is RadarSourceId => s in RADAR_SOURCES);
}

function zoneStatsFor(stats: ZoneStats, published: Set<RadarSourceId>): ZoneStats {
  const shipSources = stats.sourceIds.filter((id) => RADAR_SOURCES[id].kind === 'ships');
  const airSources = stats.sourceIds.filter((id) => RADAR_SOURCES[id].kind === 'aircraft');
  const shipsOk = shipSources.every((id) => published.has(id));
  // Aircraft counts need a published aircraft source; zero sources means the count is already null.
  const airOk = airSources.length > 0 && airSources.every((id) => published.has(id));
  return {
    ...stats,
    shipsHeard: shipsOk ? stats.shipsHeard : null,
    underway: shipsOk ? stats.underway : null,
    stationary: shipsOk ? stats.stationary : null,
    speedUnknown: shipsOk ? stats.speedUnknown : null,
    byCategory: shipsOk ? stats.byCategory : null,
    aircraftHeard: airOk ? stats.aircraftHeard : null,
    from: shipsOk || airOk ? stats.from : null,
    to: shipsOk || airOk ? stats.to : null,
    sourceIds: stats.sourceIds.filter((id) => published.has(id)),
  };
}

/** Moving ships first, then those in a watched place, then most recently heard. */
function pickShips(ships: PublicShip[], cap: number): PublicShip[] {
  if (ships.length <= cap) return ships;
  const score = (s: PublicShip) => Number((s.sog ?? 0) >= 1) * 2 + Number(s.zoneId !== null);
  return [...ships].sort((a, b) => score(b) - score(a) || b.seenAt.localeCompare(a.seenAt)).slice(0, cap);
}

export function toPublicSnapshot(full: RadarSnapshot, options: PublicOptions = {}): PublicSnapshot {
  const published = publishedSourceIds(options.alsoPublish);
  const cap = options.shipsCap ?? PUBLIC_SHIPS_CAP;

  const sources: PublicSourceStatus[] = full.sources.map((s) =>
    published.has(s.id)
      ? { ...s, published: true }
      : {
          ...s,
          published: false,
          latestDataAt: null,
          records: 0,
          note: 'Not published: this source’s terms are not cleared for the site.',
        },
  );

  const eligible: PublicShip[] = full.ships
    .filter((s) => published.has(s.source))
    .map((s) => {
      const withheld = s.shipType !== null && NAME_WITHHELD_TYPES.includes(s.shipType);
      return {
        mmsi: s.mmsi,
        name: withheld ? null : s.name,
        nameWithheld: withheld,
        shipType: s.shipType,
        category: s.category,
        flag: s.flag,
        lat: round(s.lat, 4),
        lon: round(s.lon, 4),
        sog: s.sog,
        cog: s.cog,
        navStatus: s.navStatus,
        zoneId: s.zoneId,
        seenAt: s.seenAt,
        source: s.source,
      };
    });
  const ships = pickShips(eligible, cap);

  const flags = full.flags.filter((f) => f.evidence.sourceIds.length > 0 && f.evidence.sourceIds.every((id) => published.has(id)));

  const dataAsOf =
    sources
      .filter((s) => s.published && s.status === 'ok')
      .map((s) => s.latestDataAt)
      .filter((t): t is string => !!t)
      .sort()
      .at(-1) ?? null;

  const attribution = sources
    .filter((s) => s.published && s.status === 'ok')
    .map((s) => RADAR_SOURCES[s.id].attribution)
    .filter((a): a is string => !!a);

  return {
    schema: PUBLIC_SCHEMA,
    generatedAt: full.generatedAt,
    dataAsOf,
    sources,
    zones: full.zones,
    zoneStats: full.zoneStats.map((z) => zoneStatsFor(z, published)),
    ships,
    aircraft: [],
    flags,
    baselineBuilding: full.baselineBuilding,
    limits: { shipsCap: cap, shipsLeftOut: eligible.length - ships.length + (full.limits.shipsLeftOut ?? 0) },
    attribution,
    caveats: PUBLIC_CAVEATS,
  };
}

/** The file as uploaded. Throws rather than upload something too big for the free tier. */
export function serializePublicSnapshot(snapshot: PublicSnapshot, maxBytes = PUBLIC_MAX_BYTES): string {
  const body = JSON.stringify(snapshot);
  const bytes = new TextEncoder().encode(body).length;
  if (bytes > maxBytes) throw new Error(`The public snapshot is ${bytes} bytes, over the ${maxBytes}-byte limit.`);
  return body;
}

/** A minimal shape check for the site, which reads the file back from storage. */
export function isPublicSnapshot(value: unknown): value is PublicSnapshot {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    v.schema === PUBLIC_SCHEMA &&
    typeof v.generatedAt === 'string' &&
    (v.dataAsOf === null || typeof v.dataAsOf === 'string') &&
    Array.isArray(v.sources) &&
    Array.isArray(v.zones) &&
    Array.isArray(v.zoneStats) &&
    Array.isArray(v.ships) &&
    Array.isArray(v.flags) &&
    Array.isArray(v.attribution) &&
    Array.isArray(v.caveats)
  );
}
