import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ActionLink } from '@/components/action';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { radarBetaEnabled } from '@/config/launch';
import type { DisruptionSummary } from '@/lib/disruptions';
import { CATEGORY_LABELS, STALE_AFTER_DAYS, isStale, listDisruptions, mostPressingFirst } from '@/lib/disruptions';
import { formatShortDate } from '@/lib/format';
import { metaDescription } from '@/lib/seo';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  // The page is headed "Disruptions"; a search result needs the subject too.
  title: 'Supply chain disruption register',
  description:
    'The register of tracked supply chain disruptions: what is going wrong, where, how far along it is, and when each entry was last reviewed.',
  path: '/disruptions',
});

/**
 * The register as a log: one row per problem, most pressing first. Entries that
 * had not been reviewed lately when the site was built sit in their own list
 * under the current ones, so a reader never takes an old line for a new one and
 * nothing is hidden (CLAUDE.md §6a). Resolved entries stay, last.
 */
export default async function DisruptionsPage() {
  const disruptions = await listDisruptions();
  const open = disruptions.filter((entry) => entry.status !== 'resolved').sort(mostPressingFirst);
  const current = open.filter((entry) => !isStale(entry.updatedAt));
  const older = open.filter((entry) => isStale(entry.updatedAt));
  const resolved = disruptions.filter((entry) => entry.status === 'resolved');

  return (
    <>
      <PageHeader
        title="Disruptions"
        lede="The register: what is going wrong in physical trade right now, and how far along each problem is."
        actions={
          disruptions.length > 0 ? (
            <>
              {radarBetaEnabled ? (
                <ActionLink href="/radar/beta-4" variant="secondary">
                  See them on the Radar
                </ActionLink>
              ) : null}
              <ActionLink href="/exposure" variant={radarBetaEnabled ? 'quiet' : 'secondary'}>
                Open the exposure chart
              </ActionLink>
              <ActionLink href="/data" variant="quiet">
                Download the data
              </ActionLink>
            </>
          ) : undefined
        }
      />

      <div className="border-b border-rule bg-surface">
        <Container className="py-10 sm:py-14">
          {disruptions.length === 0 ? <EmptyRegister /> : null}
          <Log id="current" title="Reviewed recently" entries={current} withSummary />
          <Log
            id="older"
            title={current.length > 0 ? 'Not reviewed recently' : 'Every open entry'}
            note={
              <>
                These had gone more than <span data-numeric>{STALE_AFTER_DAYS}</span> days without a review when this page
                was built. Check the date before you rely on one.
              </>
            }
            entries={older}
          />
          <Log
            id="resolved"
            title="Resolved"
            note="These are over. They stay listed so an old link still explains itself."
            entries={resolved}
          />
        </Container>
      </div>

      <Container className="mt-10">
        <SubscribePanel campaign="register" heading="Get the briefing by email" className="max-w-reading" />
      </Container>
    </>
  );
}

function Log({
  id,
  title,
  note,
  entries,
  withSummary = false,
}: {
  id: string;
  title: string;
  note?: ReactNode;
  entries: DisruptionSummary[];
  /** The current entries say what is happening. The older ones are an index. */
  withSummary?: boolean;
}) {
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby={id} className="not-first:mt-14">
      <h2 id={id} className="scroll-mt-8 text-heading">
        {title}
      </h2>
      {note ? <p className="mt-2 max-w-[66ch] text-muted">{note}</p> : null}
      <ul className="mt-5 border-t-2 border-fg">
        {entries.map((entry) => {
          const reviewed = formatShortDate(entry.updatedAt);
          const names = entry.exposures.length;
          return (
            <li key={entry.id} className="log-row">
              <span className="log-status">
                <StatusBadge status={entry.status} />
              </span>
              <div className="min-w-0">
                <h3 className={withSummary ? 'text-[1.25rem] font-semibold leading-snug' : 'font-semibold leading-snug'}>
                  <Link
                    href={`/disruptions/${entry.id}`}
                    className="decoration-mark decoration-2 underline-offset-4 hover:underline"
                  >
                    {entry.title}
                  </Link>
                </h3>
                {withSummary ? <p className="mt-2 max-w-[68ch] text-muted">{metaDescription(entry.summary, 240)}</p> : null}
              </div>
              <dl className="log-facts">
                <div>
                  <dt className="sr-only">Kind</dt>
                  <dd>{CATEGORY_LABELS[entry.category]}</dd>
                </div>
                <div>
                  <dt className="sr-only">Reaches</dt>
                  <dd data-numeric>
                    {names} {names === 1 ? 'name affected' : 'names affected'}
                  </dd>
                </div>
                {reviewed ? (
                  <div>
                    <dt className="sr-only">Reviewed</dt>
                    <dd>
                      Reviewed <time dateTime={entry.updatedAt}>{reviewed}</time>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function EmptyRegister() {
  return (
    <StoryBox
      as="section"
      level={2}
      className="max-w-reading"
      kicker="The register"
      kickerTone="muted"
      title="Nothing is in the register yet"
      footer={<TextLink href="/coverage">What Novus Data watches for</TextLink>}
    >
      <p>
        Entries appear here as disruptions are tracked. Each one carries the date it was last
        reviewed, the companies and sectors it reaches, and the sources behind every claim.
      </p>
    </StoryBox>
  );
}
