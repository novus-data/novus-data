/**
 * The places the radar counts. Pure data and geometry.
 *
 * Chokepoints reuse the live layer's hand-drawn sampling boxes (../live/nodes),
 * so a count here and a count on /monitor describe the same water. Ports get a
 * square box around the live layer's port centre, PORT_HALF_DEGREES of
 * latitude a side, widened in longitude so it stays roughly square on the
 * ground. That box is ours, approximate, and covers the port and its nearest
 * anchorages; it is not an official port limit. Air hubs reuse ../live/air-nodes.
 *
 * Every zone is named by PLACE, never by company (§6a).
 */

import { AIR_NODES } from '../live/air-nodes';
import { CHOKEPOINTS, PORTS } from '../live/nodes';
import type { BoundingBox } from '../live/types';
import type { Zone } from './types';

export const PORT_HALF_DEGREES = 0.25;

const round = (value: number) => Math.round(value * 1000) / 1000;

export function squareBox(lat: number, lon: number, halfDegreesLat: number): BoundingBox {
  const halfLon = halfDegreesLat / Math.max(Math.cos((lat * Math.PI) / 180), 0.2);
  return [
    [round(lat - halfDegreesLat), round(lon - halfLon)],
    [round(lat + halfDegreesLat), round(lon + halfLon)],
  ];
}

export const RADAR_ZONES: Zone[] = [
  ...CHOKEPOINTS.filter((node) => node.box).map(
    (node): Zone => ({ id: node.id, name: node.name, kind: 'chokepoint', lat: node.lat, lon: node.lon, box: node.box! }),
  ),
  ...PORTS.map(
    (node): Zone => ({
      id: `port-${node.id}`,
      name: node.name,
      kind: 'port',
      lat: node.lat,
      lon: node.lon,
      box: squareBox(node.lat, node.lon, PORT_HALF_DEGREES),
    }),
  ),
  ...AIR_NODES.map(
    (node): Zone => ({ id: `air-${node.id}`, name: node.name, kind: 'air-hub', lat: node.lat, lon: node.lon, box: node.box }),
  ),
];

export function inBox([[south, west], [north, east]]: BoundingBox, lat: number, lon: number): boolean {
  return lat >= south && lat <= north && lon >= west && lon <= east;
}

/**
 * The zone a position is in, of the given kinds. Chokepoints are checked before
 * ports, so a ship in the Singapore Strait box counts there first; a position
 * belongs to one zone at most.
 */
export function zoneContaining(lat: number, lon: number, kinds: Zone['kind'][], zones: Zone[] = RADAR_ZONES): Zone | null {
  for (const kind of kinds) {
    const zone = zones.find((z) => z.kind === kind && inBox(z.box, lat, lon));
    if (zone) return zone;
  }
  return null;
}

export const SHIP_ZONE_KINDS: Zone['kind'][] = ['chokepoint', 'port'];
export const AIR_ZONE_KINDS: Zone['kind'][] = ['air-hub'];
