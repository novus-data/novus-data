import Link from 'next/link';

import { ChartBase, CompassRose } from '@/components/chart/chart-base';
import { radarBetaEnabled } from '@/config/launch';
import { CHART_HEIGHT, CHART_WIDTH, chartPoint } from '@/lib/chart';
import type { PlaceMarker } from '@/lib/place-markers';

/** Which side of its marker a label sits, so no two meet at any width that shows them. */
const LABEL_SIDE: Record<string, 'left' | 'right' | 'above' | 'below'> = {
  suez: 'left',
  bosphorus: 'above',
  gibraltar: 'below',
  dover: 'right',
  'taiwan-strait': 'left',
  'cape-of-good-hope': 'below',
  'singapore-strait': 'below',
  panama: 'right',
};

/**
 * The world chart that opens the home page. A filled marker is a place an open
 * register entry names, a ring is a place watched with none open: the same two
 * states the locator map always had, and it states no figure.
 *
 * The markers are links laid over the drawing, because an `<svg role="img">`
 * hides anything inside it from a screen reader. The chart plots itself once
 * when the page opens (globals.css, "The hero chart") and is then still.
 */
export function HeroChart({ places }: { places: PlaceMarker[] }) {
  return (
    <div className="hero-chart">
      <div className="hero-sheet" style={{ aspectRatio: `${CHART_WIDTH} / ${CHART_HEIGHT}` }}>
        <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          <ChartBase drawLanes />
          <CompassRose x={1090} y={556} r={74} />
        </svg>
        <ul>
          {places.map((place, index) => {
            const [x, y] = chartPoint([place.lon, place.lat]);
            const open = place.entries.length > 0;
            const lead = place.entries[0];
            const href = radarBetaEnabled
              ? `/radar/beta-4?place=${place.id}`
              : lead
                ? `/disruptions/${lead.id}`
                : '/disruptions';
            return (
              <li
                key={place.id}
                className="chart-pin"
                data-open={open || undefined}
                data-side={LABEL_SIDE[place.id] ?? 'right'}
                style={
                  {
                    left: `${((x / CHART_WIDTH) * 100).toFixed(2)}%`,
                    top: `${((y / CHART_HEIGHT) * 100).toFixed(2)}%`,
                    '--i': index,
                  } as React.CSSProperties
                }
              >
                <Link href={href}>
                  <span className="chart-pin-dot" aria-hidden="true" />
                  <span className="chart-pin-label">
                    {place.label}
                    <span className="sr-only">{open ? ', open disruption' : ', no open disruption'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
