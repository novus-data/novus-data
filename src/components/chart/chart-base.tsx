import { CHART_GRATICULE, CHART_HEIGHT, CHART_LAND_HREF, CHART_LANES, CHART_WIDTH } from '@/lib/chart';

/**
 * The world chart's drawing: water, the two bands of shallow water round every
 * coast, a graticule, land and the dashed sea lanes. Everything else is drawn on
 * top by the caller, in chart units (src/lib/chart.ts).
 *
 * Geography only. No depth, count or volume is printed on it, because none is
 * measured (CLAUDE.md §4, Rule 1): the shallow-water bands are a drawing style,
 * and the lanes are context. Stroke widths hold their size at any zoom.
 *
 * Pure, so the Radar's client component can use it too.
 */
export function ChartBase({ drawLanes = false }: { drawLanes?: boolean }) {
  return (
    <>
      <rect width={CHART_WIDTH} height={CHART_HEIGHT} className="fill-surface" />
      <use href={CHART_LAND_HREF} className="chart-shoal-2" />
      <use href={CHART_LAND_HREF} className="chart-shoal" />
      <path d={CHART_GRATICULE} className="chart-graticule" />
      <use href={CHART_LAND_HREF} className="chart-land" />
      {CHART_LANES.map((lane, index) =>
        drawLanes ? (
          // A dashed line cannot be drawn on by its own dash offset, so a solid
          // copy of it is drawn on inside a mask and uncovers the dashes.
          <g key={lane}>
            <mask id={`lane-${index}`} maskUnits="userSpaceOnUse" x="0" y="0" width={CHART_WIDTH} height={CHART_HEIGHT}>
              <path d={lane} pathLength={1} className="chart-lane-reveal" />
            </mask>
            <path d={lane} className="chart-lane" mask={`url(#lane-${index})`} />
          </g>
        ) : (
          <path key={lane} d={lane} className="chart-lane" />
        ),
      )}
    </>
  );
}

/**
 * The compass rose, in the magenta every chart prints it in. North is up on the
 * chart and up on the rose. Decorative, and used once: on the home page.
 */
export function CompassRose({ x, y, r }: { x: number; y: number; r: number }) {
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const angle = (i * Math.PI) / 18;
    const inner = i % 9 === 0 ? 0.78 : i % 3 === 0 ? 0.85 : 0.91;
    return `M${(Math.sin(angle) * r * inner).toFixed(1)} ${(-Math.cos(angle) * r * inner).toFixed(1)}L${(Math.sin(angle) * r).toFixed(1)} ${(-Math.cos(angle) * r).toFixed(1)}`;
  }).join('');
  const point = (deg: number, length: number) => {
    const a = (deg * Math.PI) / 180;
    const w = r * 0.1;
    const tip = [Math.sin(a) * length, -Math.cos(a) * length];
    const side = [Math.cos(a) * w, Math.sin(a) * w];
    return `M${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${side[0].toFixed(1)} ${side[1].toFixed(1)}L${(-side[0]).toFixed(1)} ${(-side[1]).toFixed(1)}Z`;
  };

  return (
    <g transform={`translate(${x} ${y})`} className="chart-rose" aria-hidden="true">
      <g className="chart-rose-card">
        <circle r={r} />
        <circle r={r * 0.62} />
        <path d={ticks} />
        <path d={point(0, r * 0.74)} className="chart-rose-fill" />
        <path d={point(180, r * 0.55)} />
        <path d={point(90, r * 0.5)} />
        <path d={point(270, r * 0.5)} />
      </g>
    </g>
  );
}
