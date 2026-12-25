'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';

export interface FinderRow {
  id: string;
  name: string;
  /** Ticker and sector, as printed under the name. */
  detail: string;
  /** The strongest open assessment in words, with its date, or "Resolved". Across every disruption, so it says "Strongest". */
  level: string;
  /** Titles of the disruptions that reach this name. */
  disruptions: string[];
}

/**
 * Search over the names already on the page: a company, a ticker, an industry
 * or a disruption ("Hormuz" lists everyone it reaches). It sends nothing
 * anywhere. With no search, or no JavaScript, the grouped list below shows.
 */
export function EntityFinder({ rows, children }: { rows: FinderRow[]; children: ReactNode }) {
  const initial = useSearchParams().get('q') ?? '';
  const [query, setQuery] = useState(initial);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? rows.filter((row) => {
        const text = [row.name, row.detail, ...row.disruptions].join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
      })
    : null;

  return (
    <>
      <div className="max-w-reading">
        <label htmlFor="entity-search" className="block font-semibold text-fg">
          Search by company, ticker, industry or disruption
        </label>
        <input
          id="entity-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try Hormuz, or Mosaic"
          autoComplete="off"
          className="mt-2 block h-12 w-full border border-rule bg-surface px-4 text-[1rem] text-fg placeholder:text-muted"
        />
        <p className="mt-2 min-h-6 text-meta text-muted" role="status">
          {matches === null
            ? ''
            : matches.length === 0
              ? 'Nothing here matches. Try a shorter word.'
              : `${matches.length} ${matches.length === 1 ? 'name matches' : 'names match'}`}
        </p>
      </div>

      {matches === null ? (
        children
      ) : matches.length ? (
        <ul className="mt-4 max-w-none border border-rule bg-surface px-4 sm:px-6">
          {matches.map((row) => (
            <li key={row.id} className="border-t border-hairline first:border-t-0">
              <Link href={`/entities/${row.id}`} className="group grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[1fr_auto]">
                <span className="min-w-0">
                  <span className="block text-[1.0625rem] text-fg group-hover:text-link">{row.name}</span>
                  <span className="block text-meta text-muted">{row.detail}</span>
                  <span className="mt-1 block text-meta text-fg">{row.disruptions.join('; ')}</span>
                </span>
                <span className="text-meta text-muted">{row.level}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
