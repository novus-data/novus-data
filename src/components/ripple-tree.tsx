/**
 * Ripples: how one register entry leads to another.
 *
 * Server components only. Every link drawn here has already passed the
 * loader's checks (a mechanism, a confidence, a date and a followable source),
 * so these components only decide how to show a claim, never whether it may
 * be shown.
 *
 * Three rules hold across the file:
 *   - the relation is always a word, read before the title it points at; the
 *     arrow beside it is decoration and is hidden from assistive technology;
 *   - confidence is carried twice, as the edge's line style (solid for
 *     reported, dashed otherwise) and in words, so it never rests on a line
 *     style alone;
 *   - severity along a chain is listed claim by claim and never added up.
 */

import Link from 'next/link';

import { SourceList } from '@/components/source-list';
import { StatusBadge } from '@/components/status-badge';
import { TextLink } from '@/components/text-link';
import type {
  ChainReach,
  DisruptionSummary,
  Milestone,
  RippleChain,
  RippleLink,
} from '@/lib/disruptions/types';
import {
  CATEGORY_LABELS,
  CONFIDENCE_LABELS,
  RIPPLE_RELATION_LABELS,
  SEVERITY_LABELS,
} from '@/lib/disruptions/types';
import { formatLongDate } from '@/lib/format';

type EntryLookup = Map<string, DisruptionSummary>;

/** The node line: title link · status · category. */
function NodeLine({ entry }: { entry: DisruptionSummary }) {
  return (
    <>
      <Link href={`/disruptions/${entry.id}`} className="text-link font-medium text-fg">
        {entry.title}
      </Link>
      <span className="text-muted" aria-hidden="true">
        {' · '}
      </span>
      <StatusBadge status={entry.status} />
      <span className="text-muted">
        <span aria-hidden="true">{' · '}</span>
        {CATEGORY_LABELS[entry.category]}
      </span>
    </>
  );
}

/** The edge: relation word, then mechanism, confidence and date in words. */
function EdgeNote({ link }: { link: RippleLink }) {
  const checked = formatLongDate(link.asOf);
  return (
    <p className="mt-1 text-meta text-muted">
      {link.mechanism} {CONFIDENCE_LABELS[link.confidence]}
      {checked ? `, checked ${checked}` : ''}.
    </p>
  );
}

function Branch({
  link,
  entries,
  byFrom,
  drawn,
}: {
  link: RippleLink;
  entries: EntryLookup;
  byFrom: Map<string, RippleLink[]>;
  drawn: Set<string>;
}) {
  const entry = entries.get(link.to);
  if (!entry) return null;

  // A node reachable by two paths is drawn once, in full, at the first path
  // the walk reaches; the second becomes a one-line reference. Drawing it
  // twice would read as two separate problems.
  const repeat = drawn.has(entry.id);
  drawn.add(entry.id);
  const children = repeat ? [] : (byFrom.get(entry.id) ?? []);

  return (
    <li className="ripple-branch">
      <div className="ripple-link" data-confidence={link.confidence}>
        <p className="flex flex-wrap items-center gap-x-1 gap-y-1">
          <span className="ripple-relation font-medium text-fg" data-confidence={link.confidence}>
            {RIPPLE_RELATION_LABELS[link.relation]}
          </span>
          <span className="text-muted" aria-hidden="true">
            {' → '}
          </span>
          {repeat ? (
            <span>
              <Link href={`/disruptions/${entry.id}`} className="text-link">
                {entry.title}
              </Link>
              <span className="text-muted">, shown above</span>
            </span>
          ) : (
            <NodeLine entry={entry} />
          )}
        </p>
        <EdgeNote link={link} />
      </div>
      {children.length > 0 ? (
        <ul className="ripple-children">
          {children.map((child) => (
            <Branch key={`${child.from}-${child.to}`} link={child} entries={entries} byFrom={byFrom} drawn={drawn} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** One chain, drawn from its roots as nested lists. */
export function RippleTree({ chain, entries }: { chain: RippleChain; entries: EntryLookup }) {
  const byFrom = new Map<string, RippleLink[]>();
  for (const link of chain.links) byFrom.set(link.from, [...(byFrom.get(link.from) ?? []), link]);
  const drawn = new Set<string>();

  return (
    <ul className="ripple-tree">
      {chain.roots.map((rootId) => {
        const root = entries.get(rootId);
        if (!root) return null;
        drawn.add(rootId);
        const children = byFrom.get(rootId) ?? [];
        return (
          <li key={rootId} className="ripple-root">
            <p className="flex flex-wrap items-center gap-x-1 gap-y-1">
              <NodeLine entry={root} />
            </p>
            {children.length > 0 ? (
              <ul className="ripple-children">
                {children.map((link) => (
                  <Branch key={`${link.from}-${link.to}`} link={link} entries={entries} byFrom={byFrom} drawn={drawn} />
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * "Comes from" or "Leads to" on an entry page: one item per link, with its
 * own sources, because the link is a claim separate from either entry.
 */
export function RippleLinkList({
  links,
  direction,
  entries,
}: {
  links: RippleLink[];
  /** `upstream` lists the entries that lead here; `downstream` where this leads. */
  direction: 'upstream' | 'downstream';
  entries: EntryLookup;
}) {
  return (
    <ul className="flex flex-col">
      {links.map((link) => {
        const other = entries.get(direction === 'upstream' ? link.from : link.to);
        if (!other) return null;
        return (
          <li key={`${link.from}-${link.to}`} className="border-t border-hairline py-4">
            <div className="ripple-link" data-confidence={link.confidence}>
              <p className="flex flex-wrap items-center gap-x-1 gap-y-1">
                <span className="ripple-relation font-medium text-fg" data-confidence={link.confidence}>
                  {direction === 'upstream'
                    ? `${RIPPLE_RELATION_LABELS[link.relation]} this`
                    : RIPPLE_RELATION_LABELS[link.relation]}
                </span>
                <span className="text-muted" aria-hidden="true">
                  {direction === 'upstream' ? ' ← ' : ' → '}
                </span>
                <NodeLine entry={other} />
              </p>
              <EdgeNote link={link} />
              <SourceList sources={link.sources} compact className="mt-2" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Milestones, soonest first. Dates before the build are labelled as passed. */
export function MilestoneList({
  milestones,
  entries,
}: {
  milestones: Array<Milestone & { disruptionId?: string }>;
  /** When given, each milestone names the entry it belongs to (the chain view). */
  entries?: EntryLookup;
}) {
  // Pages are static, so "today" is the build date. The absolute date is what
  // the reader should trust; "passed" only ever errs towards calling a date
  // upcoming that has since gone, and the date itself shows that.
  const today = new Date().toISOString().slice(0, 10);

  return (
    <ul className="flex flex-col">
      {milestones.map((milestone) => {
        const entry = milestone.disruptionId ? entries?.get(milestone.disruptionId) : undefined;
        const passed = milestone.date < today;
        return (
          <li key={`${milestone.disruptionId ?? ''}-${milestone.date}-${milestone.what}`} className="border-t border-hairline py-3">
            <p>
              <time dateTime={milestone.date} className="font-medium text-fg">
                {formatLongDate(milestone.date)}
              </time>
              {passed ? <span className="text-muted"> (passed)</span> : null}
              <span className="text-muted" aria-hidden="true">
                {' · '}
              </span>
              {milestone.what}
              {entry ? (
                <span className="text-muted">
                  {' '}
                  (<TextLink href={`/disruptions/${entry.id}`}>{entry.title}</TextLink>)
                </span>
              ) : null}
            </p>
            <SourceList sources={milestone.sources} compact className="mt-1" />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Who a chain reaches. One line per entity, then each entry's claim on it in
 * words. There is deliberately no total: a "high" from one entry and a "low"
 * from another are two assessments, and summing them would invent a third.
 */
export function ChainReachList({ reach, entries }: { reach: ChainReach[]; entries: EntryLookup }) {
  return (
    <ul className="flex flex-col">
      {reach.map((row) => (
        <li key={row.entity.id} className="border-t border-hairline py-3">
          <p>
            <TextLink href={`/entities/${row.entity.id}`}>{row.entity.name}</TextLink>
            {row.entity.ticker ? (
              <span className="text-muted">
                <span aria-hidden="true">{' · '}</span>
                <span data-numeric>{row.entity.ticker}</span>
              </span>
            ) : null}
          </p>
          <ul className="mt-1 flex flex-col gap-0.5 text-meta text-muted">
            {row.claims.map((claim) => {
              const entry = entries.get(claim.disruptionId);
              return (
                <li key={claim.disruptionId}>
                  <span aria-hidden="true" title={entry?.title}>
                    {entry?.shortLabel ?? claim.disruptionId}
                  </span>
                  <span className="sr-only">{entry?.title ?? claim.disruptionId}</span>
                  {': '}
                  {SEVERITY_LABELS[claim.severity].toLowerCase()}, {CONFIDENCE_LABELS[claim.confidence].toLowerCase()}
                  {formatLongDate(claim.asOf) ? `, as of ${formatLongDate(claim.asOf)}` : ''}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
