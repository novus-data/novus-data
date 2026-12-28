import Link from 'next/link';

import { ExternalLink } from '@/components/text-link';
import type { FilingRow } from '@/lib/filings';
import { formatShortDate } from '@/lib/format';

/** One row per company and disruption. No hooks, so the page can use it as the no-JavaScript fallback. */
export function FilingList({ rows }: { rows: FilingRow[] }) {
  return (
    <ul className="mt-4 max-w-none border border-rule bg-surface px-4 sm:px-6">
      {rows.map((row) => (
        <li key={row.key} className="border-t border-hairline py-4 first:border-t-0">
          <p className="text-[1.0625rem]">
            <Link href={`/entities/${row.entityId}`} className="font-semibold text-fg hover:text-link">
              {row.name}
            </Link>
            <span className="ml-2 text-meta text-muted">
              {[row.ticker, row.sector].filter(Boolean).join(' · ')}
            </span>
          </p>
          <p className="mt-1 text-meta">
            <Link href={`/disruptions/${row.disruptionId}`} className="text-link hover:underline">
              {row.disruption}
            </Link>
          </p>
          <p className="mt-2 max-w-measure text-fg">{row.mechanism}</p>
          {row.inferred ? (
            <p className="mt-1 max-w-measure text-meta text-muted">
              The filing describes the effect. Linking it to this disruption is our reading.
            </p>
          ) : null}
          <p className="mt-2 text-meta text-muted">
            As of {formatShortDate(row.asOf)}
            {row.filings.map((filing) => (
              <span key={filing.url}>
                {' · '}
                <ExternalLink href={filing.url}>{filing.title}</ExternalLink>
              </span>
            ))}
          </p>
        </li>
      ))}
    </ul>
  );
}
