import Link from 'next/link';

import { formatMultiple, signed } from '@/components/mancale/mancale-charts';
import { StoryBox } from '@/components/story-box';
import { TextLink } from '@/components/text-link';
import { formatShortDate } from '@/lib/format';
import { MANCALE_METHOD } from '@/lib/indicators/mancale-method';
import type { MancaleChokepoint, MancaleIndex } from '@/lib/indicators/types';

/** The top of a gauge, as a percentage of normal traffic. Above it, the figure tells the rest. */
const GAUGE_MAX = 160;

/** Above this share of zero-news weeks in the baseline, a news multiple means nothing. */
const MAX_ZERO_BASELINE_WEEKS = 0.1;

/**
 * Readings a front page must not state plainly. The Bosporus count disagrees
 * with Turkey's official one (its `note` in mancale-method.ts), so its water is
 * hatched and the words say so.
 */
const READ_WITH_CARE = new Set(['bosphorus']);

/** How loud the news was, in words that stay true where the baseline is nearly empty. */
function newsLine(point: MancaleChokepoint): string {
  if (READ_WITH_CARE.has(point.id)) return 'Read with care: estimate';
  const multiple = point.latest.newsXBaseline;
  if (multiple === null) return 'News not counted';

  const baseline = point.weeks.filter(
    (week) => week.weekStart <= MANCALE_METHOD.baselineEnd && week.newsSharePct !== null,
  );
  const empty = baseline.filter((week) => week.newsSharePct === 0).length;
  if (baseline.length === 0 || empty / baseline.length > MAX_ZERO_BASELINE_WEEKS) return 'Very little news';

  return Math.abs(multiple - 1) < 0.05 ? 'News about usual' : `News ${formatMultiple(multiple)} usual`;
}

/**
 * Ship traffic at each strait drawn as a tide gauge: the water is this week's
 * traffic, the dashed line is normal, and the words under it say how loud the
 * news was. Gavin's idea, from his mock-up of 24 December 2026.
 *
 * Every figure is the scored week `/mancale` prints, computed at build time from
 * the cited data (Rule 1). The bar is decorative; the figure and words carry it.
 */
export function TideGauges({ index, className }: { index: MancaleIndex; className?: string }) {
  const points = [...index.chokepoints].sort(
    (a, b) => a.latest.flowVsBaselinePct - b.latest.flowVsBaselinePct,
  );
  const week = formatShortDate(index.latestWeekStart);

  return (
    <StoryBox
      className={className}
      kicker="Ships against headlines"
      title={`Ship traffic at ${points.length} straits and canals`}
      titleHref="/mancale"
      footer={
        <>
          <TextLink href="/mancale">How this is measured</TextLink>
          {week ? <span>Week of <time dateTime={index.latestWeekStart}>{week}</time></span> : null}
        </>
      }
    >
      <p>
        The water shows how many ships passed and the dashed line is normal.
        {index.staleAtBuild ? ' These figures had not been refreshed when this page was built.' : ''}
      </p>

      <ol className="tide-gauges">
        {points.map((point) => {
          const change = point.latest.flowVsBaselinePct;
          const level = Math.max(0, Math.min(100, ((100 + change) / GAUGE_MAX) * 100));
          return (
            <li key={point.id}>
              <Link href={`/mancale/${point.id}`} className="tide-gauge">
                <span className="tide-name">{point.label}</span>
                <span
                  className="tide-staff"
                  data-care={READ_WITH_CARE.has(point.id) || undefined}
                  style={{ '--level': `${level.toFixed(1)}%` } as React.CSSProperties}
                  aria-hidden="true"
                >
                  <span className="tide-water" />
                </span>
                <span className="tide-change" data-numeric>
                  {signed(change)}%
                  <span className="sr-only"> against normal ship traffic.</span>
                </span>
                <span className="tide-news">{newsLine(point)}</span>
              </Link>
            </li>
          );
        })}
      </ol>

      <p className="text-meta text-muted">
        Ships: IMF PortWatch, against 2019 to 2022. News: GDELT. PortWatch counts ships by their
        tracking signals, and some ships near Hormuz switch them off, so its count there runs lower
        than UKMTO&rsquo;s. Averages and scores calculated by Novus Data.
      </p>
    </StoryBox>
  );
}
