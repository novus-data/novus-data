import { formatPerDay, signed } from '@/components/mancale/mancale-charts';
import { ShareLinks } from '@/components/share-links';
import { formatLongDate } from '@/lib/format';
import type { MancaleChokepoint, MancaleIndex } from '@/lib/indicators';

/** The public chart and summary use the same readings as the table. A shared
 * copy must still make sense when a reader opens it weeks later. */
export function ShareReading({ index, point }: { index: MancaleIndex; point?: MancaleChokepoint }) {
  const path = point ? `/mancale/${point.id}` : '/mancale';
  const title = `${point?.label ?? 'Mancalë Index'} · Ship traffic for the week of ${formatLongDate(index.latestWeekStart)}`;
  const points = point ? [point] : index.chokepoints;
  const summary = [
    'Average daily ship transits compared with each location’s 2019–22 median',
    ...points.map(({ label, latest }) =>
      `${label} · ${formatPerDay(latest.transitsPerDay)} a day (${signed(latest.flowVsBaselinePct)}%)`,
    ),
    '',
    'Novus Data calculations using IMF PortWatch. Tracking can miss crossings. Cargo volumes may differ.',
    point?.note,
  ].filter((line) => line !== undefined).join('\n');

  return (
    <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 text-meta print:hidden">
      <ShareLinks path={path} title={title} summary={summary} />
      <a
        href={`${path}/opengraph-image`}
        download={`novus-data-${point?.id ?? 'mancale'}-${index.latestWeekStart}.png`}
        className="inline-flex min-h-11 items-center text-link underline underline-offset-4"
      >
        Download {point ? 'chart' : 'table'} (PNG)
      </a>
    </div>
  );
}
