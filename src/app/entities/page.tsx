import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { Container } from '@/components/container';
import { EntityFinder, type FinderRow } from '@/components/entity-finder';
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

  // One box per sector: a reader who holds one shipping name almost always
  // wants the rest of the sector beside it.
  const groups = (
    <>
          {grouped.map(([sector, profiles]) => (
            <StoryBox key={sector} as="section" level={2} kicker="Sector" kickerTone="muted" title={sector}>
              <ul className="story-list max-w-none">
                {profiles.map((profile) => (
                  <EntityRow key={profile.entity.id} profile={profile} />
                ))}
              </ul>
            </StoryBox>
          ))}

          {cleared.length > 0 ? (
            <StoryBox
              as="section"
              level={2}
              className="lg:col-span-2"
              kicker="Resolved"
              kickerTone="muted"
              title="No longer reached"
              deck={
                <p className="text-muted">
                  Every disruption that reached these names has resolved. They stay listed, and
                  their pages stay up, because an assessment quietly disappearing is
                  indistinguishable from one that was wrong.
                </p>
              }
            >
              <ul className="story-list max-w-none">
                {cleared.map((profile) => (
                  <EntityRow key={profile.entity.id} profile={profile} />
                ))}
              </ul>
            </StoryBox>
          ) : null}
        </>
  );

  return (
    <>
      <Container className="pt-10 sm:pt-14">
        <h1 className="text-title font-semibold text-fg">{title}</h1>
        <p className="mt-5 max-w-measure text-subhead text-muted">{description}</p>
        <p className="mt-4 max-w-measure text-muted">
          Each name has its own page listing every disruption that reaches it, the mechanism by
          which it does, how well established that is, and the sources behind it. Nothing appears
          here without a source. <TextLink href="/exposure">See it as a chart</TextLink>, or{' '}
          <TextLink href="/filings">search what companies told the SEC</TextLink>.
        </p>
      </Container>

      <Container className="mt-6">
        <SubscribePanel campaign="entities" strip />
      </Container>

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
        <Container className="mt-8">
          {/* The fallback is the whole list, so the static page and a reader
              without JavaScript get every name. */}
          <Suspense fallback={<div className="grid gap-4 lg:grid-cols-2">{groups}</div>}>
            <EntityFinder rows={entities.map(finderRow)}>
              <div className="mt-2 grid gap-4 lg:grid-cols-2">{groups}</div>
            </EntityFinder>
          </Suspense>
        </Container>
      )}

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

function EntityRow({ profile }: { profile: EntityProfile }) {
  const { entity, claims, worstSeverity } = profile;
  // The date of the assessment that set the severity, not the newest of any.
  const worstDate = worstAsOf(claims.map((claim) => claim.exposure));
  const asOf = worstDate ? formatShortDate(worstDate) : null;

  return (
    <li>
      <Link
        href={`/entities/${entity.id}`}
        className="group -mx-3 grid gap-x-6 gap-y-2 px-3 py-3 transition-colors hover:bg-surface-2 sm:grid-cols-[1fr_auto]"
      >
        <div className="min-w-0">
          <span className="block text-[1.0625rem] text-fg transition-colors group-hover:text-link">
            {entity.name}
          </span>
          <span className="mt-0.5 block text-meta text-muted">
            {entity.ticker ? `${entity.ticker} · ` : ''}
            {entity.kind === 'sector' ? 'Sector' : entity.sector}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:justify-end">
          {worstSeverity ? (
            <>
              <SeveritySwatch severity={worstSeverity} />
              <span className="text-meta text-muted">
                {SEVERITY_LABELS[worstSeverity]}
                {asOf ? ` as of ${asOf}` : ''} · <span data-numeric>{claims.length}</span>{' '}
                {claims.length === 1 ? 'disruption' : 'disruptions'}
              </span>
            </>
          ) : (
            <span className="text-meta text-muted">Resolved</span>
          )}
        </div>
      </Link>
    </li>
  );
}
