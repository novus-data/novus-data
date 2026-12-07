/**
 * Counting what was heard in each zone. Pure functions.
 *
 * A count is "distinct ships (by MMSI) with a position heard inside the zone
 * during the window". With a continuous stream and a fifteen-minute window,
 * moving ships (reporting every 2 to 10 seconds) and ships at anchor
 * (every 3 minutes) are both heard if a receiver is in range, which is far
 * better than /monitor's 30-second sample. Coverage still comes from
 * receivers on land: a zone with no receiver in range reads zero, and zero
 * there means no signal, not no ships.
 */

import type { BoundingBox } from '../live/types';
import { UNDERWAY_KNOTS } from './ships';
import { RADAR_SOURCES } from './sources';
import type { HistoryRow, RadarAircraft, RadarShip, RadarSourceId, Zone, ZoneStats } from './types';

function boxesOverlap([[s1, w1], [n1, e1]]: BoundingBox, [[s2, w2], [n2, e2]]: BoundingBox): boolean {
  return s1 <= n2 && s2 <= n1 && w1 <= e2 && w2 <= e1;
}

/** The live sources of a kind whose coverage reaches a zone. */
export function sourcesCovering(zone: Zone, liveSources: RadarSourceId[], kind: 'ships' | 'aircraft'): RadarSourceId[] {
  return liveSources.filter((id) => {
    const meta = RADAR_SOURCES[id];
    return meta.kind === kind && (meta.coverageBox === null || boxesOverlap(meta.coverageBox, zone.box));
  });
}

/**
 * Counts per zone. A zone that no live source of the right kind reaches gets
 * null counts, not zeros: zero would say "no ships" where the truth is "no
 * receiver we read".
 */
export function computeZoneStats(zones: Zone[], ships: RadarShip[], aircraft: RadarAircraft[], liveSources: RadarSourceId[]): ZoneStats[] {
  return zones.map((zone): ZoneStats => {
    const shipSources = sourcesCovering(zone, liveSources, 'ships');
    const airSources = sourcesCovering(zone, liveSources, 'aircraft');
    if (zone.kind === 'air-hub') {
      const inZone = aircraft.filter((a) => a.zoneId === zone.id);
      const times = inZone.map((a) => a.seenAt).sort();
      return {
        zoneId: zone.id,
        from: times[0] ?? null,
        to: times.at(-1) ?? null,
        shipsHeard: null,
        underway: null,
        stationary: null,
        speedUnknown: null,
        byCategory: null,
        // No live aircraft source means no count, not zero.
        aircraftHeard: airSources.length ? inZone.length : null,
        sourceIds: airSources,
      };
    }
    const inZone = ships.filter((s) => s.zoneId === zone.id);
    if (!shipSources.length) {
      return { zoneId: zone.id, from: null, to: null, shipsHeard: null, underway: null, stationary: null, speedUnknown: null, byCategory: null, aircraftHeard: null, sourceIds: [] };
    }
    const byCategory: ZoneStats['byCategory'] = {};
    let underway = 0;
    let stationary = 0;
    let speedUnknown = 0;
    for (const s of inZone) {
      byCategory[s.category] = (byCategory[s.category] ?? 0) + 1;
      if (s.sog === null) speedUnknown += 1;
      else if (s.sog >= UNDERWAY_KNOTS) underway += 1;
      else stationary += 1;
    }
    const times = inZone.map((s) => s.seenAt).sort();
    return {
      zoneId: zone.id,
      from: times[0] ?? null,
      to: times.at(-1) ?? null,
      shipsHeard: inZone.length,
      underway,
      stationary,
      speedUnknown,
      byCategory,
      aircraftHeard: null,
      sourceIds: shipSources,
    };
  });
}

/** One history row per zone for this refresh. `at` is the newest data time across live sources, never our clock. */
export function historyRows(stats: ZoneStats[], at: string, sourceRecords: HistoryRow['sourceRecords']): HistoryRow[] {
  return stats.map((s) => ({
    at,
    zoneId: s.zoneId,
    shipsHeard: s.shipsHeard,
    underway: s.underway,
    stationary: s.stationary,
    aircraftHeard: s.aircraftHeard,
    sourceRecords,
  }));
}
