import { LANES } from '@/components/world-outline';
import { LAND_PATH } from '@/components/world-land';

/*
 * The visible window: Panama to Japan, Scandinavia to the Cape, which is the
 * tightest box that holds every tracked chokepoint and its label. Wider
 * windows spent a third of the frame on ocean and continental interior with
 * no marker in it. Equirectangular, because a locator map only has to say
 * "here", and a plain lon/lat grid keeps the coordinates readable in code.
 *
 * Used by the Mancalë page map (mancale/mancale-map.tsx). The home page and the
 * Trade Radar draw the larger chart instead (chart/chart-base.tsx).
 */
const WEST = -100;
const EAST = 145;
const NORTH = 60;
const SOUTH = -44;
export const WIDTH = 1000;
const SCALE = WIDTH / (EAST - WEST);
export const HEIGHT = Math.round((NORTH - SOUTH) * SCALE);

export function project([lon, lat]: readonly [number, number]): [number, number] {
  return [(lon - WEST) * SCALE, (NORTH - lat) * SCALE];
}

function points(outline: ReadonlyArray<readonly [number, number]>): string {
  return outline
    .map((point) =>
      project(point)
        .map((value) => value.toFixed(1))
        .join(','),
    )
    .join(' ');
}

/**
 * The drawing under the locator map: the frame, the coastlines and the
 * dashed sea lanes. The caller draws its markers on top, inside its own
 * <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>.
 */
export function MapBase() {
  return (
    <>
      <rect width={WIDTH} height={HEIGHT} className="fill-surface" />

      {/* Shoal water first, wide and pale, then the land on top of it. */}
      <path d={LAND_PATH} className="chart-shoal-2" />
      <path d={LAND_PATH} className="chart-shoal" />
      <path d={LAND_PATH} fillRule="evenodd" className="chart-land" strokeLinejoin="round" />

      {LANES.map((lane, index) => (
        <polyline key={`lane-${index}`} points={points(lane)} className="chart-lane" strokeLinejoin="round" />
      ))}
    </>
  );
}
