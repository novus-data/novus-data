/**
 * The world chart the home page and the Trade Radar are drawn on: its window,
 * its projection and the conversions both need. Pure, so a client component and
 * the script that draws the coastline can share it and cannot drift apart.
 *
 * Mercator, because that is what a nautical chart is. The window runs from the
 * US West Coast to Japan and from Norway to south of the Cape, which holds every
 * chokepoint and every port in src/lib/live/nodes.ts.
 *
 * The coastline itself is public/chart/land.svg, written by
 * scripts/build-map-land.ts from Natural Earth. It is a file rather than a
 * module so the browser fetches it once and keeps it, instead of carrying it
 * inside every page that shows the chart.
 */
import { LANES } from '@/components/world-outline';

export const CHART_WEST = -130;
export const CHART_EAST = 150;
export const CHART_NORTH = 64;
export const CHART_SOUTH = -46;

/** Chart units per degree of longitude. */
const SCALE = 5;

function mercator(lat: number): number {
  return (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
}

export const CHART_WIDTH = (CHART_EAST - CHART_WEST) * SCALE;
export const CHART_HEIGHT = Math.round((mercator(CHART_NORTH) - mercator(CHART_SOUTH)) * SCALE);

/** The coastline, as an SVG symbol any page can `<use>`. */
export const CHART_LAND_HREF = '/chart/land.svg#land';

/** [longitude, latitude] to chart units. */
export function chartPoint([lon, lat]: readonly [number, number]): [number, number] {
  return [(lon - CHART_WEST) * SCALE, (mercator(CHART_NORTH) - mercator(lat)) * SCALE];
}

/** A rectangle of the chart, in chart units. */
export interface ChartView {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const WHOLE_CHART: ChartView = { x: 0, y: 0, w: CHART_WIDTH, h: CHART_HEIGHT };

/** The sea lanes in chart units, as SVG path data. Context only, as on the locator maps. */
export const CHART_LANES: string[] = LANES.map(
  (lane) => `M${lane.map((point) => chartPoint(point).map((n) => n.toFixed(1)).join(' ')).join('L')}`,
);

/** Meridians and parallels every 20 degrees, as one path. */
export const CHART_GRATICULE: string = [
  ...Array.from({ length: 14 }, (_, i) => -120 + i * 20)
    .filter((lon) => lon > CHART_WEST && lon < CHART_EAST)
    .map((lon) => `M${chartPoint([lon, 0])[0].toFixed(1)} 0V${CHART_HEIGHT}`),
  ...[-40, -20, 0, 20, 40, 60].map((lat) => `M0 ${chartPoint([0, lat])[1].toFixed(1)}H${CHART_WIDTH}`),
].join('');
