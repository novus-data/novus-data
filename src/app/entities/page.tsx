import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { ActionLink } from '@/components/action';
import { Container } from '@/components/container';
import { EntityFinder, type FinderRow } from '@/components/entity-finder';
import { PageHeader } from '@/components/page-header';
import { SeveritySwatch } from '@/components/severity-legend';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { publication } from '@/config/publication';
import type { EntityProfile } from '@/lib/disruptions';
import { SEVERITY_LABELS, listEntities, worstAsOf } from '@/lib/disruptions';
import { absoluteUrl } from '@/lib/env';
import { formatShortDate } from '@/lib/format';

const title = 'Companies and sectors';
const description =
  'Every company and sector the register currently reaches, and how hard each one is reached.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl('/entities') },
  // A page's own openGraph replaces the layout's whole object, image included,
  // so the site card is named here or a shared link previews with no image
  // (the same class of bug /mancale/scorecard fixed).
  openGraph: {
    type: 'website',
    siteName: publication.name,
    title,
    description,
    url: absoluteUrl('/entities'),
    locale: 'en_GB',
    images: [{ url: absoluteUrl('/opengraph-image'), width: 1200, height: 630, alt: publication.name }],
  },
};

export default async function EntitiesPage() {
  const entities = await listEntities();
  const open = entities.filter((profile) => profile.claims.length > 0);
  const cleared = entities.filter((profile) => profile.claims.length === 0);

  // Grouped by sector rather than listed flat: a reader who holds one shipping
  // name almost always wants to see the rest of the sector beside it.
  const sectors = new Map<string, EntityProfile[]>();
  for (const profile of open) {
    const bucket = sectors.get(profile.entity.sector);
    if (bucket) bucket.push(profile);
    else sectors.set(profile.entity.sector, [profile]);
  }
  const grouped = [...sectors.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  const groups = (
    <div className="border-b border-rule">
      {grouped.map(([sector, profiles]) => (
        <IndexGroup key={sector} title={sector} profiles={profiles} />
      ))}
      {cleared.length > 0 ? (
        <IndexGroup
          title="No longer reached"
          note="Every disruption that reached these names has resolved. Their pages stay up, so the record can still be checked."
          profiles={cleared}
        />
      ) : null}
    </div>
  );

  return (
    <>
      <PageHeader
        title={title}
        lede={description}
        actions={
          <>
            <ActionLink href="/exposure" variant="secondary">
              See it as a chart
            </ActionLink>
            <ActionLink href="/filings" variant="quiet">
              Search SEC filings
            </ActionLink>
          </>
        }
      />

      {entities.length === 0 ? (
        <Container className="mt-8">
          <StoryBox
            as="section"
            level={2}
            className="max-w-reading"
            kicker="Companies and sectors"
            kickerTone="muted"
            title="No company or sector is listed yet"
            footer={<TextLink href="/disruptions">Open the register</TextLink>}
          >
            <p>
              Names appear here once a disruption in the register is assessed as reaching them,
              with a mechanism, a confidence level, a date and a source attached to the claim.
            </p>
          </StoryBox>
        </Container>
      ) : (
        <div className="band band-white !pt-8">
          <Container>
            {/* The fallback is the whole list, so the static page and a reader
                without JavaScript get every name. */}
            <Suspense fallback={groups}>
              <EntityFinder rows={entities.map(finderRow)}>
                <div className="mt-4">{groups}</div>
              </EntityFinder>
            </Suspense>
          </Container>
        </div>
      )}

      <Container className="mt-10">
        <SubscribePanel strip campaign="entities" />
      </Container>

      <Container className="mt-8">
        <p className="max-w-measure text-meta text-muted">
          {publication.disclaimer}
        </p>
      </Container>
    </>
  );
}

/** What the search matches and prints for one name. Nothing here is not also on its page. */
function finderRow({ entity, claims, resolved, worstSeverity }: EntityProfile): FinderRow {
  const worstDate = worstAsOf(claims.map((claim) => claim.exposure));
  const asOf = worstDate ? formatShortDate(worstDate) : null;
  return {
    id: entity.id,
    name: entity.name,
    detail: [entity.ticker, entity.kind === 'sector' ? 'Sector' : entity.sector].filter(Boolean).join(', '),
    level: worstSeverity ? `Strongest: ${SEVERITY_LABELS[worstSeverity]}${asOf ? ` as of ${asOf}` : ''}` : 'Resolved',
    disruptions: (claims.length ? claims : resolved).map((claim) => claim.disruption.title),
  };
}

/** One industry and the names in it. */
function IndexGroup({ title, note, profiles }: { title: string; note?: string; profiles: EntityProfile[] }) {
  return (
    <section className="index-group">
      <div>
        <h2>{title}</h2>
        {note ? <p className="mt-2 max-w-measure text-meta text-muted">{note}</p> : null}
      </div>
      <ul className="max-w-none">
        {profiles.map((profile) => (
          <EntityRow key={profile.entity.id} profile={profile} />
        ))}
      </ul>
    </section>
  );
}

function EntityRow({ profile }: { profile: EntityProfile }) {
  const { entity, claims, worstSeverity } = profile;
  // The date of the assessment that set the severity, not the newest of any.
  const worstDate = worstAsOf(claims.map((claim) => claim.exposure));
  const asOf = worstDate ? formatShortDate(worstDate) : null;

  return (
    <li className="border-t border-hairline first:border-t-0">
      <Link
        href={`/entities/${entity.id}`}
        className="group grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline"
      >
        <span className="min-w-0">
          <span className="text-[1.0625rem] font-semibold text-fg group-hover:text-link group-hover:underline">
            {entity.name}
          </span>
          {entity.kind === 'sector' || entity.ticker ? (
            <span className="ml-2 text-meta text-muted">
              {entity.kind === 'sector' ? 'Sector' : entity.ticker}
            </span>
          ) : null}
        </span>

        {worstSeverity ? (
          <span className="flex items-center gap-2.5 text-meta text-muted">
            <SeveritySwatch severity={worstSeverity} />
            <span>
              {SEVERITY_LABELS[worstSeverity]}
              {asOf ? ` as of ${asOf}` : ''}, <span data-numeric>{claims.length}</span>{' '}
              {claims.length === 1 ? 'disruption' : 'disruptions'}
            </span>
          </span>
        ) : (
          <span className="text-meta text-muted">Resolved</span>
        )}
      </Link>
    </li>
  );
}
