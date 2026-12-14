/**
 * Ships for the radar: turning AISStream messages and Digitraffic records into
 * one table, one row per MMSI, latest position only.
 *
 * Pure functions plus one in-memory table. No network, no disk: the runner in
 * scripts/radar/ feeds it, and the tests feed it fixtures.
 *
 * ---------------------------------------------------------------------------
 * WHAT WAS VERIFIED, AND WHAT WAS NOT
 *
 * AISStream field names follow the live layer's sampler (../live/sources/
 * ais.ts), which cites AISStream's published OpenAPI schema. Three fields are
 * new here and come from the same schema: PositionReport.NavigationalStatus,
 * ShipStaticData.Destination and ShipStaticData.MaximumStaticDraught. The
 * MetaData.ShipName fallback is NOT in the typed schema (MetaData is untyped):
 * it is used only when no static message gave a name, and dropped if absent.
 *
 * Digitraffic's shapes (/api/ais/v1/locations and /vessels) were written from
 * Fintraffic's public documentation. Nothing here has run against either
 * service: the environment it was written in could not reach them. Run
 * `npm run radar:once` on a machine with open network before trusting it.
 *
 * NO TRACKS. A new position replaces the old one. Nothing here keeps a list of
 * positions for a ship, and nothing writes a position to disk.
 * ---------------------------------------------------------------------------
 */

import { isRecord, num, str } from '../live/sources/http';
import { NAME_WITHHELD_TYPES } from '../live/vessel-filter';
import { flagFromMmsi, normaliseMmsi, normaliseShipType, sanitiseShipText, shipCategory } from '../live/vessels';
import type { NavStatus, RadarShip, RadarSourceId } from './types';
import { SHIP_ZONE_KINDS, zoneContaining } from './zones';

/** At or above this speed (knots) a ship counts as under way, as on /monitor. */
export const UNDERWAY_KNOTS = 1;

/**
 * ITU-R M.1371 navigational status codes, grouped. 15 is "not defined", so null.
 * Source: the GPSD AIVDM document's "Navigation Status" table, as cited in
 * ../live/vessels.ts.
 */
export function navStatus(code: unknown): NavStatus | null {
  if (typeof code !== 'number' || !Number.isInteger(code)) return null;
  switch (code) {
    case 0: // under way using engine
    case 8: // under way sailing
      return 'under-way';
    case 1:
      return 'at-anchor';
    case 5:
      return 'moored';
    case 3: // restricted manoeuvrability
    case 4: // constrained by her draught
      return 'restricted';
    case 6:
      return 'aground';
    case 15:
      return null;
    default:
      return code >= 0 && code <= 14 ? 'other' : null;
  }
}

/** A value inside [min, max), else null: for AIS's "not available" sentinels (102.3 kn, 360°, 511°). */
function within(value: number | null, min: number, maxExclusive: number): number | null {
  return value !== null && value >= min && value < maxExclusive ? value : null;
}

/** AISStream writes `time_utc` like "2026-09-22 17:41:03.318353 +0000 UTC". */
export function aisStreamTime(value: unknown): string | null {
  const match = str(value)?.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  if (!match) return null;
  const date = new Date(`${match[1]}T${match[2]}Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Milliseconds since the epoch to ISO, or null for anything implausible. */
export function epochMsToIso(value: unknown): string | null {
  const ms = num(value);
  if (ms === null || ms < 1_000_000_000_000 || ms > 10_000_000_000_000) return null;
  return new Date(ms).toISOString();
}

function validPosition(lat: number | null, lon: number | null): lat is number {
  return lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && !(lat === 0 && lon === 0);
}

/** A position update for one ship. */
export interface PositionUpdate {
  mmsi: string;
  lat: number;
  lon: number;
  sog: number | null;
  cog: number | null;
  heading: number | null;
  navStatus: NavStatus | null;
  seenAt: string;
  source: RadarSourceId;
}

/** Static attributes for one ship. Every field may be null; null never overwrites a known value. */
export interface StaticUpdate {
  mmsi: string;
  name: string | null;
  imo: number | null;
  callsign: string | null;
  shipType: number | null;
  destination: string | null;
  draughtM: number | null;
  /** True when `name` came from AISStream's MetaData, not a static message: a weaker source. */
  nameFromMeta?: boolean;
}

function imoNumber(value: unknown): number | null {
  const n = num(value);
  return n !== null && Number.isInteger(n) && n >= 1_000_000 && n <= 9_999_999 ? n : null;
}

function draught(value: number | null, scale: number): number | null {
  if (value === null || value <= 0) return null;
  const metres = value * scale;
  return metres > 0 && metres < 30 ? Math.round(metres * 10) / 10 : null;
}

// ---------------------------------------------------------------------------
// AISStream
// ---------------------------------------------------------------------------

export type AisStreamParsed =
  | { kind: 'position'; position: PositionUpdate; metaName: StaticUpdate | null }
  | { kind: 'static'; update: StaticUpdate }
  | { kind: 'ignored'; reason: 'not-object' | 'no-mmsi' | 'no-time' | 'no-position' | 'unhandled-type' | 'invalid' };

/** One AISStream message to an update. Unknown shapes are ignored, never guessed. */
export function parseAisStreamMessage(message: unknown): AisStreamParsed {
  if (!isRecord(message) || !isRecord(message.MetaData)) return { kind: 'ignored', reason: 'not-object' };
  const meta = message.MetaData;
  const body = isRecord(message.Message) ? message.Message : null;
  if (!body) return { kind: 'ignored', reason: 'not-object' };

  if (isRecord(body.ShipStaticData)) {
    const report = body.ShipStaticData;
    if (report.Valid === false) return { kind: 'ignored', reason: 'invalid' };
    const mmsi = normaliseMmsi(meta.MMSI) ?? normaliseMmsi(report.UserID);
    if (!mmsi) return { kind: 'ignored', reason: 'no-mmsi' };
    return {
      kind: 'static',
      update: {
        mmsi,
        name: sanitiseShipText(report.Name),
        imo: imoNumber(report.ImoNumber),
        callsign: sanitiseShipText(report.CallSign),
        shipType: normaliseShipType(num(report.Type)),
        destination: sanitiseShipText(report.Destination),
        // AIS message 5 carries draught in tenths of a metre. AISStream's schema types this field as a
        // decimal (format double), so it is taken as already decoded to metres. Check with `npm run ais:capture`.
        draughtM: draught(num(report.MaximumStaticDraught), 1),
      },
    };
  }

  if (isRecord(body.StaticDataReport)) {
    const report = body.StaticDataReport;
    if (report.Valid === false) return { kind: 'ignored', reason: 'invalid' };
    const mmsi = normaliseMmsi(meta.MMSI) ?? normaliseMmsi(report.UserID);
    if (!mmsi) return { kind: 'ignored', reason: 'no-mmsi' };
    const a = isRecord(report.ReportA) && report.ReportA.Valid !== false ? report.ReportA : null;
    const b = isRecord(report.ReportB) && report.ReportB.Valid !== false ? report.ReportB : null;
    return {
      kind: 'static',
      update: {
        mmsi,
        name: report.PartNumber === false && a ? sanitiseShipText(a.Name) : null,
        imo: null,
        callsign: report.PartNumber === true && b ? sanitiseShipText(b.CallSign) : null,
        shipType: report.PartNumber === true && b ? normaliseShipType(num(b.ShipType)) : null,
        destination: null,
        draughtM: null,
      },
    };
  }

  const report =
    (isRecord(body.PositionReport) && body.PositionReport) ||
    (isRecord(body.StandardClassBPositionReport) && body.StandardClassBPositionReport) ||
    null;
  if (!report) return { kind: 'ignored', reason: 'unhandled-type' };
  if (report.Valid === false) return { kind: 'ignored', reason: 'invalid' };

  const mmsi = normaliseMmsi(meta.MMSI) ?? normaliseMmsi(report.UserID);
  if (!mmsi) return { kind: 'ignored', reason: 'no-mmsi' };
  const seenAt = aisStreamTime(meta.time_utc);
  if (!seenAt) return { kind: 'ignored', reason: 'no-time' };
  const lat = num(meta.latitude) ?? num(report.Latitude);
  const lon = num(meta.longitude) ?? num(report.Longitude);
  if (!validPosition(lat, lon)) return { kind: 'ignored', reason: 'no-position' };
  const heading = num(report.TrueHeading);

  const metaName = sanitiseShipText(meta.ShipName);
  return {
    kind: 'position',
    position: {
      mmsi,
      lat,
      lon: lon!,
      sog: within(num(report.Sog), 0, 102.2),
      cog: within(num(report.Cog), 0, 360),
      heading: heading !== null && Number.isInteger(heading) ? within(heading, 0, 360) : null,
      navStatus: navStatus(report.NavigationalStatus),
      seenAt,
      source: 'aisstream',
    },
    metaName: metaName
      ? { mmsi, name: metaName, imo: null, callsign: null, shipType: null, destination: null, draughtM: null, nameFromMeta: true }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Digitraffic (Fintraffic, Finland): Baltic coverage, CC BY 4.0
// ---------------------------------------------------------------------------

/** /api/ais/v1/locations: a GeoJSON FeatureCollection. Returns the updates and the newest data time. */
export function parseDigitrafficLocations(body: unknown): { positions: PositionUpdate[]; latest: string | null; dropped: number } {
  const out = { positions: [] as PositionUpdate[], latest: null as string | null, dropped: 0 };
  if (!isRecord(body) || !Array.isArray(body.features)) return out;
  for (const feature of body.features) {
    if (!isRecord(feature) || !isRecord(feature.geometry) || !isRecord(feature.properties)) {
      out.dropped += 1;
      continue;
    }
    const coords = Array.isArray(feature.geometry.coordinates) ? feature.geometry.coordinates : [];
    const lon = num(coords[0]);
    const lat = num(coords[1]);
    const p = feature.properties;
    const mmsi = normaliseMmsi(feature.mmsi ?? p.mmsi);
    const seenAt = epochMsToIso(p.timestampExternal);
    if (!mmsi || !seenAt || !validPosition(lat, lon)) {
      out.dropped += 1;
      continue;
    }
    const heading = num(p.heading);
    out.positions.push({
      mmsi,
      lat,
      lon: lon!,
      sog: within(num(p.sog), 0, 102.2),
      cog: within(num(p.cog), 0, 360),
      heading: heading !== null && Number.isInteger(heading) ? within(heading, 0, 360) : null,
      navStatus: navStatus(num(p.navStat)),
      seenAt,
      source: 'digitraffic',
    });
    if (!out.latest || seenAt > out.latest) out.latest = seenAt;
  }
  return out;
}

/** /api/ais/v1/vessels: an array of static records. Draught is in tenths of a metre. */
export function parseDigitrafficVessels(body: unknown): StaticUpdate[] {
  if (!Array.isArray(body)) return [];
  const out: StaticUpdate[] = [];
  for (const row of body) {
    if (!isRecord(row)) continue;
    const mmsi = normaliseMmsi(row.mmsi);
    if (!mmsi) continue;
    out.push({
      mmsi,
      name: sanitiseShipText(row.name),
      imo: imoNumber(row.imo),
      callsign: sanitiseShipText(row.callSign),
      shipType: normaliseShipType(num(row.shipType)),
      destination: sanitiseShipText(row.destination),
      draughtM: draught(num(row.draught), 0.1),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

interface Row {
  position: PositionUpdate | null;
  name: string | null;
  nameFromMeta: boolean;
  imo: number | null;
  callsign: string | null;
  shipType: number | null;
  destination: string | null;
  draughtM: number | null;
  /** Latest position time ever heard for this ship, kept after the position itself expires. */
  lastSeenAt: string | null;
  /** Set by one prune when the row has never had a position; the next prune removes it. */
  marked: boolean;
}

/** A ceiling on rows, so junk MMSIs cannot grow memory without bound. */
export const SHIP_TABLE_MAX_ROWS = 200_000;

export function createShipTable(maxRows = SHIP_TABLE_MAX_ROWS) {
  const rows = new Map<string, Row>();
  let overflow = 0;

  function row(mmsi: string): Row | null {
    const existing = rows.get(mmsi);
    if (existing) return existing;
    if (rows.size >= maxRows) {
      overflow += 1;
      return null;
    }
    const fresh: Row = { position: null, name: null, nameFromMeta: false, imo: null, callsign: null, shipType: null, destination: null, draughtM: null, lastSeenAt: null, marked: false };
    rows.set(mmsi, fresh);
    return fresh;
  }

  return {
    position(update: PositionUpdate): void {
      const r = row(update.mmsi);
      if (!r) return;
      // A later report wins; an older one arriving late is ignored.
      if (!r.position || r.position.seenAt <= update.seenAt) r.position = update;
      if (!r.lastSeenAt || r.lastSeenAt < update.seenAt) r.lastSeenAt = update.seenAt;
    },

    static(update: StaticUpdate): void {
      const r = row(update.mmsi);
      if (!r) return;
      if (update.name !== null && (update.nameFromMeta ? r.name === null || r.nameFromMeta : true)) {
        r.name = update.name;
        r.nameFromMeta = Boolean(update.nameFromMeta);
      }
      if (update.imo !== null) r.imo = update.imo;
      if (update.callsign !== null) r.callsign = update.callsign;
      if (update.shipType !== null) r.shipType = update.shipType;
      if (update.destination !== null) r.destination = update.destination;
      if (update.draughtM !== null) r.draughtM = update.draughtM;
    },

    /**
     * Ships with a position heard at or after `since` (ISO), as snapshot rows.
     * Military and law-enforcement ships keep their position but lose name and
     * call sign, as on /monitor (NAME_WITHHELD_TYPES).
     */
    ships(since: string): RadarShip[] {
      const out: RadarShip[] = [];
      for (const [mmsi, r] of rows) {
        const p = r.position;
        if (!p || p.seenAt < since) continue;
        const withheld = r.shipType !== null && NAME_WITHHELD_TYPES.includes(r.shipType);
        const zone = zoneContaining(p.lat, p.lon, SHIP_ZONE_KINDS);
        out.push({
          mmsi,
          name: withheld ? null : r.name,
          imo: r.imo,
          callsign: withheld ? null : r.callsign,
          shipType: r.shipType,
          category: shipCategory(r.shipType),
          flag: flagFromMmsi(mmsi),
          lat: p.lat,
          lon: p.lon,
          sog: p.sog,
          cog: p.cog,
          heading: p.heading,
          navStatus: p.navStatus,
          destination: r.destination,
          draughtM: r.draughtM,
          zoneId: zone?.id ?? null,
          seenAt: p.seenAt,
          source: p.source,
          cargoGuess: null,
        });
      }
      return out;
    },

    /** Drop positions older than `before` (ISO). Static attributes are kept so a ship's type survives a quiet spell. */
    expire(before: string): void {
      for (const r of rows.values()) if (r.position && r.position.seenAt < before) r.position = null;
    },

    /**
     * Forget ships not heard since `before` (ISO), so a long run does not fill
     * the table with ships that left coverage. A row that only ever had static
     * data is removed on the second prune that finds it still without a
     * position. Returns how many rows were removed.
     */
    prune(before: string): number {
      let removed = 0;
      for (const [mmsi, r] of rows) {
        const stale = r.lastSeenAt !== null ? r.lastSeenAt < before : r.marked;
        if (stale) {
          rows.delete(mmsi);
          removed += 1;
        } else if (r.lastSeenAt === null) {
          r.marked = true;
        }
      }
      return removed;
    },

    size(): number {
      return rows.size;
    },

    overflow(): number {
      return overflow;
    },
  };
}

export type ShipTable = ReturnType<typeof createShipTable>;
