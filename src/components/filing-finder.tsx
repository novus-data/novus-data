'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { FilingList } from '@/components/filing-list';
import { matchFilings, type FilingRow } from '@/lib/filings';

/** Search over the rows already on the page. It sends nothing anywhere. */
export function FilingFinder({ rows }: { rows: FilingRow[] }) {
  const [query, setQuery] = useState(useSearchParams().get('q') ?? '');
  const [disruptionId, setDisruptionId] = useState('');

  const options = [...new Map(rows.map((row) => [row.disruptionId, row.disruption]))].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );
  const matches = matchFilings(rows, query, disruptionId);
  const searching = query.trim() !== '' || disruptionId !== '';

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="filing-search" className="block font-semibold text-fg">
            Company, ticker or word
          </label>
          <input
            id="filing-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try freight, or Mosaic"
            autoComplete="off"
            className="mt-2 block h-12 w-full border border-rule bg-surface px-4 text-[1rem] text-fg placeholder:text-muted"
          />
        </div>
        <div>
          <label htmlFor="filing-disruption" className="block font-semibold text-fg">
            Disruption
          </label>
          <select
            id="filing-disruption"
            value={disruptionId}
            onChange={(event) => setDisruptionId(event.target.value)}
            className="mt-2 block h-12 w-full border border-rule bg-surface px-4 text-[1rem] text-fg"
          >
            <option value="">All disruptions</option>
            {options.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="mt-2 min-h-6 text-meta text-muted" role="status">
        {!searching
          ? ''
          : matches.length === 0
            ? 'Nothing here matches. Try a shorter word.'
            : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`}
      </p>
      {matches.length > 0 ? <FilingList rows={matches} /> : null}
    </>
  );
}
