import Link from 'next/link';

import { ChartBase } from '@/components/chart/chart-base';
import { chartPoint } from '@/lib/chart';
import type { PlaceMarker } from '@/lib/place-markers';

/** The chart cropped to the sea routes from the Bosporus to Malacca. */
const RADAR_CROP = { x: 700, y: 150, w: 560, h: 340 };

/** A still piece of the Radar's chart. Each marker opens the Radar on that place. */
export function RadarPreview({ places }: { places: PlaceMarker[] }) {
  const { x, y, w, h } = RADAR_CROP;
  const inView = places.flatMap((place) => {
    const [px, py] = chartPoint([place.lon, place.lat]);
    if (px < x + 20 || px > x + w - 20 || py < y + 10 || py > y + h - 10) return [];
    return [{ place, left: ((px - x) / w) * 100, top: ((py - y) / h) * 100 }];
  });

  return (
    <div className="preview relative overflow-hidden" style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`${x} ${y} ${w} ${h}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <ChartBase />
      </svg>
      <ul>
        {inView.map(({ place, left, top }) => (
          <li
            key={place.id}
            className="chart-pin"
            data-open={place.entries.length > 0 || undefined}
            data-side={place.id === 'suez' ? 'left' : place.id === 'singapore-strait' ? 'below' : 'right'}
            style={{ left: `${left.toFixed(2)}%`, top: `${top.toFixed(2)}%` }}
          >
            <Link href={`/radar/beta-4?place=${place.id}`}>
              <span className="chart-pin-dot" aria-hidden="true" />
              <span className="chart-pin-label">
                {place.label}
                <span className="sr-only">{place.entries.length > 0 ? ', open disruption' : ', none open'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
