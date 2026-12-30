'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';

import { ChartBase } from '@/components/chart/chart-base';
import { SeverityMeter } from '@/components/severity-legend';
import { StatusBadge } from '@/components/status-badge';
import { CHART_HEIGHT, CHART_WIDTH } from '@/lib/chart';
import {
  CATEGORY_LABELS,
  CONFIDENCE_LABELS,
  DISRUPTION_CATEGORIES,
  SEVERITY_LABELS,
  STATUS_LABELS,
  type DisruptionCategory,
} from '@/lib/disruptions/types';
import {
  PLACE_KIND_LABELS,
  companiesIn,
  matchesWords,
  type RadarAssessment,
  type RadarCompany,
  type RadarEntry,
  type RadarPlace,
  type StatusFilter,
} from '@/lib/radar/types';

type Selection = { kind: 'place' | 'entry' | 'company'; id: string } | null;

/** Where the chart is looking: a centre in chart units, and a zoom where 1 just covers the stage. */
interface View {
  x: number;
  y: number;
  zoom: number;
}

/** Below this the whole sheet cannot be read, so a phone never zooms out past covering its stage. */
const WHOLE_SHEET_FROM = 640;
const MAX_ZOOM = 7;

const REGIONS: Array<{ id: string; label: string; view: View }> = [
  { id: 'world', label: 'Whole chart', view: { x: 790, y: 330, zoom: 0 } },
  { id: 'gulf', label: 'Gulf and Red Sea', view: { x: 880, y: 305, zoom: 3.4 } },
  { id: 'europe', label: 'Europe', view: { x: 705, y: 175, zoom: 3 } },
  { id: 'asia', label: 'East Asia', view: { x: 1215, y: 320, zoom: 2.5 } },
  { id: 'americas', label: 'Americas', view: { x: 235, y: 320, zoom: 2 } },
];

const STATUS_FILTERS: StatusFilter[] = ['all', 'active', 'watch', 'easing'];
const LABEL_BELOW = new Set(['gibraltar', 'cape-of-good-hope', 'singapore-strait', 'panama']);
const LABEL_LEFT = new Set(['suez', 'taiwan-strait']);

/**
 * Novus Trade Radar, Beta 4: the register on a world chart.
 *
 * It holds no data of its own. Every entry, assessment, date and source is the
 * register's, already on the site, and it runs entirely in the browser: nothing
 * typed here is sent anywhere. The address bar keeps the current place, entry or
 * company, so a view can be linked to.
 *
 * It plots places, never ships, and says so on the page.
 */
export function TradeRadar({ entries, places }: { entries: RadarEntry[]; places: RadarPlace[] }) {
  const params = useSearchParams();
  const [selection, setSelection] = useState<Selection>(() => fromParams(params, entries, places));
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [category, setCategory] = useState<DisruptionCategory | 'all'>('all');
  const [view, setView] = useState<View>(() => viewFor(fromParams(params, entries, places), entries, places));
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  const moved = useRef(false);

  const shown = useMemo(
    () =>
      entries.filter(
        (entry) =>
          (status === 'all' || entry.status === status) && (category === 'all' || entry.category === category),
      ),
    [entries, status, category],
  );
  const companies = useMemo(() => companiesIn(shown), [shown]);

  function select(next: Selection) {
    moved.current = true;
    setSelection(next);
    setQuery('');
    setView((current) => (next ? viewFor(next, entries, places, current) : REGIONS[0].view));
    const search = next ? `?${next.kind}=${next.id}` : '';
    window.history.replaceState(null, '', `${window.location.pathname}${search}`);
  }

  // Send a keyboard or screen reader user to what they just opened. Not on the
  // first render: a page should open at its top.
  useEffect(() => {
    if (!moved.current || !heading.current) return;
    heading.current.focus({ preventScroll: true });
    panel.current?.scrollTo({ top: 0 });
    // On a phone the panel sits under the chart, so what was just opened can be
    // off the screen. Bring its heading up, and leave the chart in view above it.
    const { top } = heading.current.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight * 0.75) window.scrollBy({ top: top - window.innerHeight * 0.55 });
  }, [selection]);

  const place = selection?.kind === 'place' ? places.find((item) => item.id === selection.id) : undefined;
  const entry = selection?.kind === 'entry' ? entries.find((item) => item.id === selection.id) : undefined;
  const company =
    selection?.kind === 'company' ? companiesIn(entries).find((item) => item.entity.id === selection.id) : undefined;

  // The places the current selection concerns. Null means every place counts.
  const lit = place
    ? new Set([place.id])
    : entry
      ? new Set(entry.places)
      : company
        ? new Set(company.claims.flatMap((claim) => claim.entry.places))
        : null;

  const searching = query.trim().length > 0;

  return (
    <div className="radar">
      <div className="radar-bar">
        <div className="radar-search">
          <label htmlFor="radar-search" className="sr-only">
            Search companies, places and disruptions
          </label>
          <input
            id="radar-search"
            type="search"
            value={query}
            autoComplete="off"
            placeholder="Company, place or disruption"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div role="group" aria-label="Status" className="radar-segments">
          {STATUS_FILTERS.map((value) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>
              {value === 'all' ? 'All open' : STATUS_LABELS[value]}
            </button>
          ))}
        </div>
        <div className="radar-select">
          <label htmlFor="radar-kind" className="sr-only">
            Kind of disruption
          </label>
          <select
            id="radar-kind"
            value={category}
            onChange={(event) => setCategory(event.target.value as DisruptionCategory | 'all')}
          >
            <option value="all">Every kind</option>
            {DISRUPTION_CATEGORIES.filter((value) => entries.some((item) => item.category === value)).map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Chart view={view} setView={setView}>
        {(project, inView) =>
          places.map((item) => {
            const here = shown.filter((candidate) => candidate.places.includes(item.id));
            const [left, top] = project(item.x, item.y);
            return (
              <button
                key={item.id}
                type="button"
                className="radar-pin"
                data-open={here.length > 0 || undefined}
                data-picked={place?.id === item.id || undefined}
                data-dim={(lit !== null && !lit.has(item.id)) || undefined}
                data-side={LABEL_BELOW.has(item.id) ? 'below' : LABEL_LEFT.has(item.id) ? 'left' : 'right'}
                aria-pressed={place?.id === item.id}
                style={{ transform: `translate(${left}px, ${top}px)` }}
                onFocus={() => {
                  if (!inView(left, top)) setView({ ...view, x: item.x, y: item.y });
                }}
                onClick={() => select(place?.id === item.id ? null : { kind: 'place', id: item.id })}
              >
                <span className="radar-pin-dot">{here.length > 0 ? here.length : ''}</span>
                <span className="radar-pin-label">{item.label}</span>
                <span className="sr-only">
                  {here.length === 1 ? ', 1 open disruption' : here.length ? `, ${here.length} open disruptions` : ', none open'}
                </span>
              </button>
            );
          })
        }
      </Chart>

      <section ref={panel} className="radar-panel" aria-labelledby="radar-panel-title">
        {selection && !searching ? (
          <button type="button" className="radar-back" onClick={() => select(null)}>
            <svg width="8" height="12" viewBox="0 0 8 12" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M7 1 2 6l5 5" />
            </svg>
            All open disruptions
          </button>
        ) : null}

        <div key={searching ? 'search' : selection ? `${selection.kind}-${selection.id}` : 'all'} className="radar-sheet">
          {searching ? (
            <Results
              query={query}
              entries={shown}
              companies={companies}
              places={places}
              heading={heading}
              select={select}
            />
          ) : place ? (
            <PlaceSheet
              place={place}
              entries={shown.filter((item) => item.places.includes(place.id))}
              filtered={shown.length < entries.length}
              heading={heading}
              select={select}
            />
          ) : entry ? (
            <EntrySheet entry={entry} places={places} heading={heading} select={select} />
          ) : company ? (
            <CompanySheet company={company} heading={heading} select={select} />
          ) : (
            <Overview entries={shown} places={places} heading={heading} select={select} />
          )}
        </div>
      </section>
    </div>
  );
}

function fromParams(
  params: { get(name: string): string | null },
  entries: RadarEntry[],
  places: RadarPlace[],
): Selection {
  const place = params.get('place');
  if (place && places.some((item) => item.id === place)) return { kind: 'place', id: place };
  const entry = params.get('entry');
  if (entry && entries.some((item) => item.id === entry)) return { kind: 'entry', id: entry };
  const company = params.get('company');
  if (company && entries.some((item) => item.assessments.some((one) => one.entity.id === company))) {
    return { kind: 'company', id: company };
  }
  return null;
}

/** Frames what was picked. Something with no place on the chart leaves the view where it is. */
function viewFor(
  selection: Selection,
  entries: RadarEntry[],
  places: RadarPlace[],
  current: View = REGIONS[0].view,
): View {
  if (!selection) return current;
  const ids =
    selection.kind === 'place'
      ? [selection.id]
      : entries
          .filter((entry) =>
            selection.kind === 'entry'
              ? entry.id === selection.id
              : entry.assessments.some((one) => one.entity.id === selection.id),
          )
          .flatMap((entry) => entry.places);
  const points = places.filter((place) => ids.includes(place.id));
  if (points.length === 0) return current;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const spread = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.6);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
    zoom: spread === 0 ? 3.4 : Math.max(1.15, Math.min(3.4, 700 / (spread + 180))),
  };
}

// --- the chart ---------------------------------------------------------------

function Chart({
  view,
  setView,
  children,
}: {
  view: View;
  setView: (next: View) => void;
  children: (
    project: (x: number, y: number) => [number, number],
    inView: (left: number, top: number) => boolean,
  ) => ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const from = useRef<{ x: number; y: number; view: View } | null>(null);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([box]) => {
      element.dataset.still = '';
      setSize({ w: box.contentRect.width, h: box.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Fitting the chart to its box is not a move, so it does not glide: the new
  // positions are laid out with transitions off, and only then switched back on.
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element || size === null) return;
    element.getBoundingClientRect();
    delete element.dataset.still;
  }, [size]);

  const { w, h } = size ?? { w: CHART_WIDTH, h: CHART_HEIGHT };
  const cover = Math.max(w / CHART_WIDTH, h / CHART_HEIGHT);
  const minZoom = w < WHOLE_SHEET_FROM ? 1 : (Math.min(w / CHART_WIDTH, h / CHART_HEIGHT) / cover) * 0.97;
  const zoom = Math.max(minZoom, view.zoom);
  const scale = cover * zoom;
  const centre = clampCentre(view, w / scale, h / scale);
  const offsetX = w / 2 - centre.x * scale;
  const offsetY = h / 2 - centre.y * scale;

  const zoomBy = (factor: number) =>
    setView({ ...centre, zoom: Math.min(MAX_ZOOM, Math.max(minZoom, zoom * factor)) });

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as Element).closest('button')) return;
    from.current = { x: event.clientX, y: event.clientY, view: { ...centre, zoom } };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = from.current;
    if (!start) return;
    setView({
      ...start.view,
      x: start.view.x - (event.clientX - start.x) / scale,
      y: start.view.y - (event.clientY - start.y) / scale,
    });
  }
  function onPointerEnd() {
    from.current = null;
    setDragging(false);
  }

  return (
    <div className="radar-chart">
      <div
        ref={stage}
        className="radar-stage"
        data-ready={size !== null || undefined}
        data-dragging={dragging || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <svg width="100%" height="100%" aria-hidden="true" className="absolute inset-0">
          <g className="radar-move" style={{ transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})` }}>
            <clipPath id="radar-sheet-edge">
              <rect width={CHART_WIDTH} height={CHART_HEIGHT} />
            </clipPath>
            <g clipPath="url(#radar-sheet-edge)">
              <ChartBase />
            </g>
            <rect width={CHART_WIDTH} height={CHART_HEIGHT} className="chart-neatline" />
          </g>
        </svg>
        <div role="group" aria-label="Places on the chart">
          {children(
            (x, y) => [offsetX + x * scale, offsetY + y * scale],
            (left, top) => left > 12 && top > 12 && left < w - 12 && top < h - 12,
          )}
        </div>
      </div>
      <div className="radar-controls">
        <div role="group" aria-label="Move the chart to" className="radar-regions">
          {REGIONS.map((region) => (
            <button key={region.id} type="button" onClick={() => setView(region.view)}>
              {region.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Zoom" className="radar-zoom">
          <button type="button" onClick={() => zoomBy(1 / 1.6)} disabled={zoom <= minZoom} aria-label="Zoom out">
            <span aria-hidden="true">&minus;</span>
          </button>
          <button type="button" onClick={() => zoomBy(1.6)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in">
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function clampCentre(view: View, across: number, down: number): { x: number; y: number } {
  const clamp = (value: number, span: number, total: number) =>
    span >= total ? total / 2 : Math.min(total - span / 2, Math.max(span / 2, value));
  return { x: clamp(view.x, across, CHART_WIDTH), y: clamp(view.y, down, CHART_HEIGHT) };
}

// --- the panel ---------------------------------------------------------------

type Select = (next: Selection) => void;
type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

function SheetTitle({ heading, children }: { heading: HeadingRef; children: ReactNode }) {
  return (
    <h2 id="radar-panel-title" ref={heading} tabIndex={-1} className="text-heading outline-none">
      {children}
    </h2>
  );
}

function count(total: number, one: string, many: string): string {
  return `${total} ${total === 1 ? one : many}`;
}

function EntryRows({ entries, places, select }: { entries: RadarEntry[]; places?: RadarPlace[]; select: Select }) {
  return (
    <ul className="radar-rows">
      {entries.map((entry) => {
        const named = places?.filter((place) => entry.places.includes(place.id)).map((place) => place.label) ?? [];
        return (
          <li key={entry.id}>
            <button type="button" onClick={() => select({ kind: 'entry', id: entry.id })}>
              <span className="radar-row-title">{entry.title}</span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted">
                <StatusBadge status={entry.status} />
                {named.length > 0 ? <span>{named.join(', ')}</span> : null}
                <span>{count(entry.assessments.length, 'name affected', 'names affected')}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Overview({
  entries,
  places,
  heading,
  select,
}: {
  entries: RadarEntry[];
  places: RadarPlace[];
  heading: HeadingRef;
  select: Select;
}) {
  const onChart = entries.filter((entry) => entry.places.length > 0);
  const elsewhere = entries.filter((entry) => entry.places.length === 0);

  return (
    <>
      <SheetTitle heading={heading}>Open disruptions</SheetTitle>
      <p className="mt-2 text-[0.9375rem] text-muted" role="status">
        {entries.length === 0
          ? 'Nothing matches those filters.'
          : `${count(entries.length, 'entry', 'entries')} shown. Pick a place on the chart, or open one here.`}
      </p>
      {onChart.length > 0 ? (
        <>
          <h3 className="radar-group">On the chart</h3>
          <EntryRows entries={onChart} places={places} select={select} />
        </>
      ) : null}
      {elsewhere.length > 0 ? (
        <>
          <h3 className="radar-group">Not tied to one place</h3>
          <p className="text-[0.9375rem] text-muted">
            Trade rules, materials and seasons, which have no single spot on a chart.
          </p>
          <EntryRows entries={elsewhere} select={select} />
        </>
      ) : null}
    </>
  );
}

function Results({
  query,
  entries,
  companies,
  places,
  heading,
  select,
}: {
  query: string;
  entries: RadarEntry[];
  companies: RadarCompany[];
  places: RadarPlace[];
  heading: HeadingRef;
  select: Select;
}) {
  const foundPlaces = places.filter((place) => matchesWords(`${place.name} ${place.label}`, query));
  const foundCompanies = companies.filter(({ entity }) =>
    matchesWords(`${entity.name} ${entity.ticker ?? ''} ${entity.sector}`, query),
  );
  const foundEntries = entries.filter((entry) => matchesWords(`${entry.title} ${entry.summary}`, query));
  const total = foundPlaces.length + foundCompanies.length + foundEntries.length;

  return (
    <>
      <SheetTitle heading={heading}>Search results</SheetTitle>
      <p className="mt-2 text-[0.9375rem] text-muted" role="status">
        {total === 0 ? 'Nothing here matches. Try a shorter word.' : count(total, 'match', 'matches')}
      </p>
      {foundPlaces.length > 0 ? (
        <>
          <h3 className="radar-group">Places</h3>
          <ul className="radar-rows">
            {foundPlaces.map((place) => (
              <li key={place.id}>
                <button type="button" onClick={() => select({ kind: 'place', id: place.id })}>
                  <span className="radar-row-title">{place.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {foundCompanies.length > 0 ? (
        <>
          <h3 className="radar-group">Companies and industries</h3>
          <ul className="radar-rows">
            {foundCompanies.map(({ entity, claims }) => (
              <li key={entity.id}>
                <button type="button" onClick={() => select({ kind: 'company', id: entity.id })}>
                  <span className="radar-row-title">{entity.name}</span>
                  <span className="mt-1 block text-meta text-muted">
                    {entity.ticker ? `${entity.ticker}, ` : ''}
                    {entity.sector}. {count(claims.length, 'disruption', 'disruptions')}.
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {foundEntries.length > 0 ? (
        <>
          <h3 className="radar-group">Disruptions</h3>
          <EntryRows entries={foundEntries} places={places} select={select} />
        </>
      ) : null}
    </>
  );
}

function PlaceSheet({
  place,
  entries,
  filtered,
  heading,
  select,
}: {
  place: RadarPlace;
  entries: RadarEntry[];
  filtered: boolean;
  heading: HeadingRef;
  select: Select;
}) {
  return (
    <>
      <p className="text-meta text-muted">{PLACE_KIND_LABELS[place.kind]}</p>
      <SheetTitle heading={heading}>{place.name}</SheetTitle>
      {place.traffic ? (
        <div className="mt-5 border-y border-rule py-4">
          <p className="font-semibold">Ship traffic: {place.traffic.line}</p>
          <p className="mt-0.5">{place.traffic.news}</p>
          <p className="mt-1 text-meta text-muted">
            Week of {place.traffic.week}.{' '}
            {place.traffic.stale ? 'These figures had not been refreshed when this page was built. ' : ''}
            IMF PortWatch and GDELT, scored by Novus Data.
          </p>
          <details className="mt-2 text-[0.9375rem]">
            <summary className="cursor-pointer font-medium text-link">Read this before quoting it</summary>
            <p className="mt-2 text-muted">{place.traffic.note}</p>
          </details>
          <p className="mt-2 text-[0.9375rem]">
            <PanelLink href={place.traffic.href}>Its page on the Mancalë Index</PanelLink>
          </p>
        </div>
      ) : null}
      {entries.length > 0 ? (
        <>
          <h3 className="radar-group">What is happening here</h3>
          <EntryRows entries={entries} select={select} />
        </>
      ) : (
        <p className="mt-5 text-muted">
          {filtered
            ? 'Nothing here matches the filters above.'
            : 'We watch this place. No open entry in the register names it.'}
        </p>
      )}
      {place.posts.length > 0 ? (
        <>
          <h3 className="radar-group">What we have written about it</h3>
          <ul>
            {place.posts.map((post) => (
              <li key={post.href} className="border-b border-hairline py-3">
                <PanelLink href={post.href}>{post.title}</PanelLink>
                {post.date ? <span className="mt-0.5 block text-meta text-muted">{post.date}</span> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function EntrySheet({
  entry,
  places,
  heading,
  select,
}: {
  entry: RadarEntry;
  places: RadarPlace[];
  heading: HeadingRef;
  select: Select;
}) {
  const here = places.filter((place) => entry.places.includes(place.id));

  return (
    <>
      <p className="text-meta text-muted">{CATEGORY_LABELS[entry.category]}</p>
      <SheetTitle heading={heading}>{entry.title}</SheetTitle>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted">
        <StatusBadge status={entry.status} />
        <span>Reviewed {entry.reviewed}</span>
      </p>
      {entry.stale ? (
        <p className="mt-2 text-meta text-muted">
          Not reviewed recently when this page was built, so check the date before relying on it.
        </p>
      ) : null}
      <p className="mt-4">{entry.summary}</p>
      {here.length > 0 ? (
        <p className="mt-3 flex flex-wrap gap-2">
          {here.map((place) => (
            <button key={place.id} type="button" className="radar-chip" onClick={() => select({ kind: 'place', id: place.id })}>
              {place.label}
            </button>
          ))}
        </p>
      ) : null}
      <p className="mt-4 text-[0.9375rem]">
        <PanelLink href={`/disruptions/${entry.id}`}>The full entry, with its notes and sources</PanelLink>
      </p>

      <h3 className="radar-group">Who it reaches</h3>
      {entry.assessments.length === 0 ? (
        <p className="text-muted">No company or industry has been assessed against this yet.</p>
      ) : (
        <ul className="radar-claims">
          {entry.assessments.map((assessment) => (
            <li key={assessment.entity.id}>
              <Claim assessment={assessment}>
                <button
                  type="button"
                  className="radar-name"
                  onClick={() => select({ kind: 'company', id: assessment.entity.id })}
                >
                  {assessment.entity.name}
                </button>
              </Claim>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CompanySheet({ company, heading, select }: { company: RadarCompany; heading: HeadingRef; select: Select }) {
  const { entity, claims } = company;

  return (
    <>
      <p className="text-meta text-muted">
        {entity.ticker ? `${entity.ticker}, ` : ''}
        {entity.sector}
      </p>
      <SheetTitle heading={heading}>{entity.name}</SheetTitle>
      <p className="mt-3 text-[0.9375rem]">
        <PanelLink href={`/entities/${entity.id}`}>Its page, with a feed you can follow</PanelLink>
      </p>
      <h3 className="radar-group">What reaches it</h3>
      <ul className="radar-claims">
        {claims.map(({ entry, assessment }) => (
          <li key={entry.id}>
            <Claim assessment={assessment}>
              <button type="button" className="radar-name" onClick={() => select({ kind: 'entry', id: entry.id })}>
                {entry.title}
              </button>
            </Claim>
          </li>
        ))}
      </ul>
    </>
  );
}

/** One assessment with the four things it must carry, and never fewer. */
function Claim({ assessment, children }: { assessment: RadarAssessment; children: ReactNode }) {
  return (
    <>
      <p className="flex items-start justify-between gap-4">
        {children}
        <span className="mt-0.5 flex shrink-0 items-center gap-2 text-meta text-muted">
          <SeverityMeter severity={assessment.severity} />
          {SEVERITY_LABELS[assessment.severity]}
        </span>
      </p>
      <p className="mt-1.5 text-[0.9375rem]">{assessment.mechanism}</p>
      <p className="mt-1.5 text-meta text-muted">
        {CONFIDENCE_LABELS[assessment.confidence]}, as of {assessment.asOf}. Source:{' '}
        {assessment.sources.map((source, index) => (
          <span key={source.url}>
            {index > 0 ? '; ' : ''}
            <a
              href={source.url}
              title={source.title}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link underline decoration-mark/60 underline-offset-2 hover:text-mark"
            >
              {source.publisher}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </span>
        ))}
      </p>
    </>
  );
}

function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-link underline decoration-mark/60 underline-offset-4 hover:text-mark">
      {children}
    </Link>
  );
}
