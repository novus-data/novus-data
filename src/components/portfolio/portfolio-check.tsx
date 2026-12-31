'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';

import { SeveritySwatch } from '@/components/severity-legend';
import { TextLink } from '@/components/text-link';
import { CONFIDENCE_LABELS, SEVERITIES, SEVERITY_LABELS, type Confidence, type Severity } from '@/lib/disruptions/types';

export interface PortfolioName {
  id: string;
  name: string;
  ticker: string | null;
  /** The industry, or "Industry" for a sector entry. */
  detail: string;
}

export interface PortfolioEntry {
  id: string;
  title: string;
  reaches: Array<{
    id: string;
    severity: Severity;
    confidence: Confidence;
    mechanism: string;
    asOf: string;
    publisher: string;
    url: string;
  }>;
}

/** One line of the reader's list: a register id, or the words typed for a name the register does not have. */
interface Holding {
  id: string | null;
  label: string;
}

const KEY = 'novus:portfolio';
const LIMIT = 200;
const EMPTY = '[]';

// The list lives in the browser's own storage and nowhere else. When storage is
// refused (a private window, a strict setting) it is kept until the tab closes.
const listeners = new Set<() => void>();
let memory: string | null = null;

function read(): string {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(list: Holding[]) {
  const text = JSON.stringify(list);
  try {
    if (list.length) window.localStorage.setItem(KEY, text);
    else window.localStorage.removeItem(KEY);
    memory = null;
  } catch {
    memory = text;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function parse(text: string): Holding[] {
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (item): item is Holding =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Holding).label === 'string' &&
          ((item as Holding).id === null || typeof (item as Holding).id === 'string'),
      )
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The register name someone means: an exact ticker or name first, then the only name that starts that way. */
export function findName(names: PortfolioName[], typed: string): PortfolioName | null {
  const wanted = plain(typed);
  if (!wanted) return null;
  const exact = names.find((name) => plain(name.name) === wanted || (name.ticker && plain(name.ticker) === wanted));
  if (exact) return exact;
  const starts = names.filter((name) => plain(name.name).startsWith(`${wanted} `));
  return starts.length === 1 ? starts[0] : null;
}

/** A reader's companies against the open register. Runs in the browser over text already on the page; sends nothing. */
export function PortfolioCheck({ names, entries }: { names: PortfolioName[]; entries: PortfolioEntry[] }) {
  const params = useSearchParams();
  const asked = params.get('entry');
  const [entryId, setEntryId] = useState(asked && entries.some((entry) => entry.id === asked) ? asked : '');
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState('');
  const text = useSyncExternalStore(subscribe, read, () => EMPTY);
  const list = useMemo(() => parse(text), [text]);
  const byId = useMemo(() => new Map(names.map((name) => [name.id, name])), [names]);

  const looked = entryId ? entries.filter((entry) => entry.id === entryId) : entries;
  const rows = list.map((holding) => {
    const name = holding.id ? (byId.get(holding.id) ?? null) : findName(names, holding.label);
    const hits = name
      ? looked
          .flatMap((entry) =>
            entry.reaches.filter((reach) => reach.id === name.id).map((reach) => ({ entry, reach })),
          )
          .sort((a, b) => SEVERITIES.indexOf(b.reach.severity) - SEVERITIES.indexOf(a.reach.severity))
      : [];
    return { holding, name, hits };
  });
  const reached = rows.filter((row) => row.hits.length > 0);
  const clear = rows.filter((row) => row.name && row.hits.length === 0);
  const unknown = rows.filter((row) => !row.name);

  function add(event: FormEvent) {
    event.preventDefault();
    const words = typed
      .split(/[,;\n]+/)
      .map((word) => word.trim().slice(0, 80))
      .filter(Boolean);
    if (!words.length) return;
    const next = [...list];
    let added = 0;
    for (const word of words) {
      const name = findName(names, word);
      const twice = next.some((item) => (name ? item.id === name.id : plain(item.label) === plain(word)));
      if (twice || next.length >= LIMIT) continue;
      next.push({ id: name?.id ?? null, label: name?.name ?? word });
      added += 1;
    }
    write(next);
    setTyped('');
    setSaid(added === 0 ? 'Already on your list.' : `${added} ${added === 1 ? 'name' : 'names'} added.`);
  }

  function remove(holding: Holding) {
    write(list.filter((item) => item.id !== holding.id || item.label !== holding.label));
    setSaid(`${holding.label} removed.`);
  }

  return (
    <>
      <form onSubmit={add} className="max-w-reading">
        <label htmlFor="portfolio-add" className="block font-semibold text-fg">
          Add a company or ticker
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:gap-0">
          <input
            id="portfolio-add"
            list="portfolio-names"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            aria-describedby="portfolio-help"
            className="block h-12 w-full min-w-0 border border-rule bg-surface px-4 text-[1rem] text-fg sm:flex-1"
          />
          <button
            type="submit"
            className="h-12 shrink-0 cursor-pointer bg-mark px-7 font-semibold text-surface transition-colors hover:bg-mark-strong"
          >
            Add
          </button>
        </div>
        <datalist id="portfolio-names">
          {names.map((name) => (
            <option key={name.id} value={name.name}>
              {[name.ticker, name.detail].filter(Boolean).join(', ')}
            </option>
          ))}
        </datalist>
        <p id="portfolio-help" className="mt-2 text-meta text-muted">
          Separate several with commas. Your list is kept in this browser and is never sent to us.
        </p>
        <p role="status" className="min-h-6 text-meta text-fg">
          {said}
        </p>
      </form>

      {list.length > 0 ? (
        <>
          <div className="mt-6 flex max-w-[60rem] flex-wrap items-end justify-between gap-4 border-t border-rule pt-6">
            <div className="min-w-0">
              <label htmlFor="portfolio-entry" className="block text-meta text-muted">
                Check against
              </label>
              <select
                id="portfolio-entry"
                value={entryId}
                onChange={(event) => setEntryId(event.target.value)}
                className="mt-1 h-11 w-full max-w-[34rem] border border-rule bg-surface px-3 text-fg"
              >
                <option value="">Every open disruption</option>
                {entries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                write([]);
                setSaid('Your list is cleared.');
              }}
              className="min-h-11 cursor-pointer text-meta text-link underline underline-offset-4"
            >
              Clear my list
            </button>
          </div>

          <h2 className="mt-8 text-heading">
            {reached.length === 0
              ? 'No assessment reaches your list'
              : `Reached: ${reached.length} of your ${list.length} ${list.length === 1 ? 'name' : 'names'}`}
          </h2>

          {reached.length > 0 ? (
            <ul className="mt-4 max-w-[60rem] border-t-2 border-fg">
              {reached.map(({ holding, name, hits }) => (
                <li key={`${holding.id}-${holding.label}`} className="border-b border-hairline py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-[1.1875rem] font-semibold">
                      <Link href={`/entities/${name!.id}`} className="hover:text-link hover:underline">
                        {name!.name}
                      </Link>{' '}
                      <span className="text-meta font-normal text-muted">
                        {[name!.ticker, name!.detail].filter(Boolean).join(', ')}
                      </span>
                    </h3>
                    <RemoveButton holding={holding} onRemove={remove} />
                  </div>
                  <ul>
                    {hits.map(({ entry, reach }) => (
                      <li key={entry.id} className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
                        <p className="flex items-center gap-2 text-meta text-fg sm:self-start sm:pt-0.5">
                          <SeveritySwatch severity={reach.severity} confidence={reach.confidence} />
                          {SEVERITY_LABELS[reach.severity]}
                        </p>
                        <div>
                          <p>
                            <TextLink href={`/disruptions/${entry.id}`}>{entry.title}</TextLink>
                          </p>
                          <p className="mt-1 max-w-measure text-muted">{reach.mechanism}</p>
                          <p className="mt-1 text-meta text-muted">
                            {CONFIDENCE_LABELS[reach.confidence]}, as of {reach.asOf}. Source:{' '}
                            <a href={reach.url} target="_blank" rel="noopener noreferrer" className="text-link underline underline-offset-4">
                              {reach.publisher}
                            </a>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : null}

          {clear.length > 0 ? (
            <Names
              title={entryId ? 'No assessment for this disruption' : 'In the register, with nothing open'}
              rows={clear.map((row) => row.holding)}
              onRemove={remove}
            />
          ) : null}
          {unknown.length > 0 ? (
            <Names title="Not assessed yet" rows={unknown.map((row) => row.holding)} onRemove={remove} />
          ) : null}
        </>
      ) : null}
    </>
  );
}

function Names({ title, rows, onRemove }: { title: string; rows: Holding[]; onRemove: (holding: Holding) => void }) {
  return (
    <section className="mt-9 max-w-[60rem]">
      <h2 className="text-[1.1875rem] font-semibold">{title}</h2>
      <ul className="mt-2 border-t border-rule">
        {rows.map((holding) => (
          <li key={`${holding.id}-${holding.label}`} className="flex items-center justify-between gap-4 border-b border-hairline">
            <span>{holding.label}</span>
            <RemoveButton holding={holding} onRemove={onRemove} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function RemoveButton({ holding, onRemove }: { holding: Holding; onRemove: (holding: Holding) => void }) {
  return (
    <button
      type="button"
      onClick={() => onRemove(holding)}
      aria-label={`Remove ${holding.label}`}
      className="min-h-11 shrink-0 cursor-pointer text-meta text-link underline underline-offset-4"
    >
      Remove
    </button>
  );
}
