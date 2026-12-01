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
 *   - confidence is carried twice, as the line style of the edge or card
 *     (solid for reported, dashed otherwise) and in words, so it never rests
 *     on a line style alone;
 *   - severity along a chain is listed claim by claim and never added up.
 *
 * On /ripples a chain is a flow of short cards (RippleFlow); the detail of
 * each link opens on tap with plain <details>, so the page stays static.
 */

import Link from 'next/link';

import { SourceList } from '@/components/source-list';
import { StatusBadge } from '@/components/status-badge';
import { TextLink } from '@/components/text-link';
import type {
  DisruptionSummary,
  Milestone,
  RippleChain,
  RippleLink,
  RippleStep,
} from '@/lib/disruptions/types';
import {
  CATEGORY_LABELS,
  CONFIDENCE_LABELS,
  RIPPLE_RELATION_LABELS,
  RIPPLE_STEP_LABELS,
  rippleStepOf,
  SEVERITY_LABELS,
} from '@/lib/disruptions/types';
import { formatLongDate } from '@/lib/format';

type EntryLookup = Map<string, DisruptionSummary>;

/**
 * The node line: title link · status · category.
 *
 * Each separator travels with the item after it inside a no-wrap span, so a
 * wrapped line starts with a status or a category, never with a lone "·".
 */
function NodeLine({ entry }: { entry: DisruptionSummary }) {
  return (
    <>
      <Link href={`/disruptions/${entry.id}`} className="text-link font-medium text-fg">
        {entry.title}
      </Link>
      <span className="whitespace-nowrap">
        <span className="text-muted" aria-hidden="true">
          {' · '}
        </span>
        <StatusBadge status={entry.status} />
      </span>
      <span className="whitespace-nowrap text-muted">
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

/** A link is drawn dashed, and named as such, unless a source reported it. */
function isFirm(link: RippleLink): boolean {
  return link.confidence === 'reported';
}

/**
 * One entry as a card in the flow. Closed, it shows the title and status and,
 * when every link into it is inferred, says so in words; open, it shows how
 * each link reaches it, with the mechanism, confidence, date and sources, and
 * a link to the entry itself. Plain `<details>`: no client JavaScript.
 */
function FlowCard({
  entry,
  incoming,
  entries,
}: {
  entry: DisruptionSummary;
  incoming: RippleLink[];
  entries: EntryLookup;
}) {
  // A card reached by several links is firm if any of them is reported; each
  // link still states its own confidence inside the card.
  const firm = incoming.length === 0 || incoming.some(isFirm);
  const weakest = incoming.find((link) => !isFirm(link));

  return (
    <li className="ripple-card" data-firm={firm ? 'true' : 'false'}>
      <details>
        <summary>
          <span className="block font-medium text-fg">{entry.title}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={entry.status} />
            {!firm && weakest ? (
              <span className="text-meta text-muted">{CONFIDENCE_LABELS[weakest.confidence]} link</span>
            ) : null}
          </span>
        </summary>
        <div className="mt-3 border-t border-hairline pt-3">
          {incoming.length === 0 ? (
            <p className="text-meta text-muted">
              Where this chain starts. {CATEGORY_LABELS[entry.category]}.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {incoming.map((link) => {
                const from = entries.get(link.from);
                return (
                  <li key={`${link.from}-${link.to}`} className="ripple-link" data-confidence={link.confidence}>
                    <p className="text-meta text-fg">
                      {from ? (
                        <Link href={`/disruptions/${from.id}`} className="text-link">
                          {from.title}
                        </Link>
                      ) : (
                        link.from
                      )}{' '}
                      <span className="ripple-relation" data-confidence={link.confidence}>
                        {RIPPLE_RELATION_LABELS[link.relation].toLowerCase()} this
                      </span>
                      .
                    </p>
                    <EdgeNote link={link} />
                    <SourceList sources={link.sources} compact className="mt-2" />
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-meta">
            <TextLink href={`/disruptions/${entry.id}`}>Read the entry</TextLink>
          </p>
        </div>
      </details>
    </li>
  );
}

const STEPS: RippleStep[] = ['cause', 'first', 'knock-on'];

/** The entries of a chain, grouped into the step each one sits at. */
function entriesByStep(chain: RippleChain): Record<RippleStep, string[]> {
  const grouped: Record<RippleStep, string[]> = { cause: [], first: [], 'knock-on': [] };
  for (const id of chain.entryIds) {
    const depth = chain.depth[id];
    if (depth === undefined) continue;
    grouped[rippleStepOf(depth)].push(id);
  }
  // Roots in their own order (oldest first); the rest in link order, so a
  // column reads in the order the source file lists the effects.
  grouped.cause = chain.roots.filter((id) => grouped.cause.includes(id));
  const linkOrder = new Map<string, number>();
  chain.links.forEach((link, index) => {
    if (!linkOrder.has(link.to)) linkOrder.set(link.to, index);
  });
  for (const step of ['first', 'knock-on'] as const) {
    grouped[step].sort((a, b) => (linkOrder.get(a) ?? 0) - (linkOrder.get(b) ?? 0));
  }
  return grouped;
}

/**
 * One chain as a flow: Cause, First effects, Knock-on effects, then who is
 * hit. Columns side by side on wide screens, stacked top to bottom on phones.
 * Each entry is drawn once, in the column of its shortest path from a cause;
 * a card reached by more than one link lists every one when opened.
 */
export function RippleFlow({ chain, entries }: { chain: RippleChain; entries: EntryLookup }) {
  const byStep = entriesByStep(chain);
  const incomingOf = (id: string) => chain.links.filter((link) => link.to === id);
  const columns = STEPS.filter((step) => byStep[step].length > 0);

  return (
    <ol className="ripple-flow" aria-label="How this chain spreads, step by step">
      {columns.map((step) => (
        <li key={step} className="ripple-step">
          <h3 className="ripple-step-title">{RIPPLE_STEP_LABELS[step]}</h3>
          <ul className="ripple-cards">
            {byStep[step].map((id) => {
              const entry = entries.get(id);
              if (!entry) return null;
              return <FlowCard key={id} entry={entry} incoming={incomingOf(id)} entries={entries} />;
            })}
          </ul>
        </li>
      ))}
      {chain.reach.length > 0 ? (
        <li className="ripple-step">
          <h3 className="ripple-step-title">Who&rsquo;s hit</h3>
          <ChainReachByStep chain={chain} entries={entries} />
        </li>
      ) : null}
    </ol>
  );
}

/**
 * A chain with a single link, as one line: cause, relation, effect. Opening
 * it shows the mechanism, confidence, date and sources.
 */
export function SmallerChainList({ chains, entries }: { chains: RippleChain[]; entries: EntryLookup }) {
  return (
    <ul className="flex flex-col">
      {chains.flatMap((chain) =>
        chain.links.map((link) => {
          const from = entries.get(link.from);
          const to = entries.get(link.to);
          if (!from || !to) return null;
          return (
            <li key={`${link.from}-${link.to}`} id={chain.anchor} className="border-t border-hairline py-4">
              <div className="ripple-link" data-confidence={link.confidence}>
                <p>
                  <Link href={`/disruptions/${from.id}`} className="text-link font-medium text-fg">
                    {from.title}
                  </Link>{' '}
                  <span className="ripple-relation text-muted" data-confidence={link.confidence}>
                    {RIPPLE_RELATION_LABELS[link.relation].toLowerCase()}
                  </span>{' '}
                  <Link href={`/disruptions/${to.id}`} className="text-link font-medium text-fg">
                    {to.title}
                  </Link>
                </p>
                <details className="ripple-more mt-1">
                  <summary className="text-meta text-muted">
                    {CONFIDENCE_LABELS[link.confidence]}. How, and the source
                  </summary>
                  <EdgeNote link={link} />
                  <SourceList sources={link.sources} compact className="mt-2" />
                </details>
              </div>
            </li>
          );
        }),
      )}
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

const REACH_HEADINGS: Record<RippleStep, string> = {
  cause: 'Hit by the cause',
  first: 'Hit by the first effects',
  'knock-on': 'Hit by the knock-on effects',
};

/**
 * Who a chain reaches, grouped by the step whose entry names them, each group
 * closed until opened. Every claim names its entry in full and keeps its own
 * severity, confidence and date. There is deliberately no total: a "high"
 * from one entry and a "low" from another are two assessments, and summing
 * them would invent a third.
 */
export function ChainReachByStep({ chain, entries }: { chain: RippleChain; entries: EntryLookup }) {
  const groups = STEPS.map((step) => {
    const rows = chain.reach
      .map((row) => ({
        ...row,
        claims: row.claims.filter((claim) => rippleStepOf(chain.depth[claim.disruptionId] ?? 0) === step),
      }))
      .filter((row) => row.claims.length > 0);
    return { step, rows };
  }).filter((group) => group.rows.length > 0);

  return (
    <div className="flex flex-col gap-2">
      {groups.map(({ step, rows }) => (
        <details key={step} className="ripple-reach">
          <summary className="font-medium text-fg">{REACH_HEADINGS[step]}</summary>
          <ul className="mt-2 flex flex-col">
            {rows.map((row) => (
              <li key={row.entity.id} className="border-t border-hairline py-2">
                <p>
                  <TextLink href={`/entities/${row.entity.id}`}>{row.entity.name}</TextLink>
                </p>
                <ul className="mt-1 flex flex-col gap-1 text-meta text-muted">
                  {row.claims.map((claim) => {
                    const entry = entries.get(claim.disruptionId);
                    const asOf = formatLongDate(claim.asOf);
                    return (
                      <li key={claim.disruptionId}>
                        {SEVERITY_LABELS[claim.severity]}, {CONFIDENCE_LABELS[claim.confidence].toLowerCase()}
                        {asOf ? `, as of ${asOf}` : ''}, from {entry?.title ?? claim.disruptionId}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <p className="text-meta text-muted">Each entry&rsquo;s assessment is listed on its own. They are not added up.</p>
    </div>
  );
}
