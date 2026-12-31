import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Assessment } from '@/components/assessment';
import { CreditedPhoto } from '@/components/credited-photo';
import { ActionLink } from '@/components/action';
import { Container } from '@/components/container';
import { JsonLd } from '@/components/json-ld';
import { PrintPermalink } from '@/components/print-permalink';
import { ProseBody } from '@/components/prose-body';
import { ShareLinks } from '@/components/share-links';
import { SourceList } from '@/components/source-list';
import { articlesEnabled, mancaleEnabled, portfolioEnabled, radarBetaEnabled } from '@/config/launch';
import { hasCoAuthors, publication, recordedBy } from '@/config/publication';
import { StatusBadge } from '@/components/status-badge';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import type { Exposure } from '@/lib/disruptions';
import {
  CATEGORY_LABELS,
  STALE_AFTER_DAYS,
  getDisruption,
  isStale,
  listDisruptionIds,
} from '@/lib/disruptions';
import { POST_KIND_LABELS, postPath } from '@/lib/content';
import { absoluteUrl, env } from '@/lib/env';
import { formatLongDate, formatShortDate } from '@/lib/format';
import { getMancale, mancaleIdsForPlaces } from '@/lib/indicators';
import { getPhotoForPlaces } from '@/lib/photos';
import { postsAboutPlaces } from '@/lib/related';
import { metaDescription, previewImages } from '@/lib/seo';
import { disruptionJsonLd } from '@/lib/structured-data';

export async function generateStaticParams() {
  const ids = await listDisruptionIds();
  return ids.map((id) => ({ id }));
}

export const dynamicParams = false;

export async function generateMetadata(props: PageProps<'/disruptions/[id]'>): Promise<Metadata> {
  const { id } = await props.params;
  const disruption = await getDisruption(id);
  if (!disruption) return { title: 'Disruption not found' };

  // The summary runs to several sentences; search results and link previews
  // show about one. The page and its structured data keep the whole summary.
  const description = metaDescription(disruption.summary);
  // The place's photo as the preview where there is one; otherwise the drawn
  // card in opengraph-image.tsx, as before.
  const photo = await getPhotoForPlaces(disruption.places);
  const images = photo ? { images: previewImages(photo) } : {};

  return {
    title: disruption.title,
    description,
    alternates: { canonical: absoluteUrl(`/disruptions/${disruption.id}`) },
    openGraph: {
      type: 'article',
      title: disruption.title,
      description,
      url: absoluteUrl(`/disruptions/${disruption.id}`),
      ...images,
    },
    ...(photo ? { twitter: { card: 'summary_large_image' as const, title: disruption.title, description, ...images } } : {}),
  };
}

export default async function DisruptionPage(props: PageProps<'/disruptions/[id]'>) {
  const { id } = await props.params;
  const disruption = await getDisruption(id);
  if (!disruption) notFound();

  const started = formatLongDate(disruption.startedAt);
  const updated = formatLongDate(disruption.updatedAt);
  const stale = isStale(disruption.updatedAt);

  // A licensed photo of the place this entry is about, if the site has one,
  // found through the entry's `places` (src/lib/photos). None is shown for an
  // entry about somewhere the site has no photo of: Rule 3 says a photo has to
  // show what the text is about, and a stand-in would not.
  const photo = await getPhotoForPlaces(disruption.places);

  // Chokepoints this entry names that the Mancalë Index also scores. Only ones
  // present in the index's data file are linked, so a link never 404s.
  const mancale = mancaleEnabled ? await getMancale() : null;
  const mancaleLinks = mancale
    ? mancaleIdsForPlaces(disruption.places).flatMap((mancaleId) => {
        const point = mancale.chokepoints.find((candidate) => candidate.id === mancaleId);
        return point ? [{ id: point.id, label: point.label }] : [];
      })
    : [];

  // Briefings and articles whose writers tagged them with this entry's place,
  // newest first (src/lib/related.ts). Decided by the tag, never by the text.
  const coverage = await postsAboutPlaces(disruption.places);

  // The person who made this assessment. Falls back to the editor, who stands
  // behind anything the publication prints, and renders nothing at all while
  // there is only one author — see the comment at the <dl> below.
  const recorder = hasCoAuthors() ? recordedBy(disruption.author) : null;

  return (
    <article>
      <JsonLd
        data={disruptionJsonLd(disruption, absoluteUrl(`/disruptions/${disruption.id}`), photo)}
      />

      <div className="page-band">
      <Container width="reading" className="py-10 sm:py-14">
        <p className="text-meta text-muted">
          <TextLink href="/disruptions" className="no-underline hover:underline">
            Disruptions
          </TextLink>
        </p>

        <div className="mt-4 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <StatusBadge status={disruption.status} />
            <span className="kicker kicker-muted">{CATEGORY_LABELS[disruption.category]}</span>
          </div>

          <h1 className="text-title font-semibold text-fg">{disruption.title}</h1>

          {/* The picture comes first: under a long summary, a phone reader had
              to scroll past a screen of text to reach it. */}
          {photo ? <CreditedPhoto photo={photo} priority sizes="(min-width: 832px) 780px, 100vw" /> : null}

          <p className="max-w-measure text-subhead text-muted">{disruption.summary}</p>

          <dl className="flex flex-wrap gap-x-12 gap-y-3 border-t border-hairline pt-4 text-meta">
            {started ? (
              <div>
                <dt className="text-muted">Began</dt>
                <dd className="mt-0.5 text-fg">
                  <time dateTime={disruption.startedAt}>{started}</time>
                </dd>
              </div>
            ) : null}
            {updated ? (
              <div>
                <dt className="text-muted">Last reviewed</dt>
                <dd className="mt-0.5 text-fg">
                  <time dateTime={disruption.updatedAt}>{updated}</time>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-muted">Names affected</dt>
              <dd data-numeric className="mt-0.5 text-fg">
                {disruption.exposures.length}
              </dd>
            </div>
            {/* Only shown once there is more than one person on the masthead.
                On a one-author publication it would repeat the site-wide byline
                on every entry, which is noise; with two it is the answer to
                "who made this call", which is the whole point of the register. */}
            {recorder ? (
              <div>
                <dt className="text-muted">Recorded by</dt>
                <dd className="mt-0.5 text-fg">{recorder.name}</dd>
              </div>
            ) : null}
          </dl>

          {/* An assessment that has not been looked at recently says so, rather
              than presenting itself as current.

              Phrased against the build rather than against "now" on purpose: the
              page is static, so a day count rendered here would freeze at build
              time and could only ever understate the age. The absolute review
              date above is the figure that stays true. */}
          {stale ? (
            <p className="border-l-2 border-status-active pl-4 text-meta text-muted">
              This entry had not been reviewed for over{' '}
              <span data-numeric>{STALE_AFTER_DAYS}</span> days when this page was built, and may
              have aged further since. Trust the review date above, not the freshness of the page.
            </p>
          ) : null}

          {disruption.status !== 'resolved' && (radarBetaEnabled || portfolioEnabled) ? (
            <p className="flex flex-wrap gap-3 print:hidden">
              {portfolioEnabled ? (
                <ActionLink href={`/portfolio?entry=${disruption.id}`} variant="secondary">
                  Check my portfolio
                </ActionLink>
              ) : null}
              {radarBetaEnabled ? (
                <ActionLink href={`/radar/beta-4?entry=${disruption.id}`} variant="secondary">
                  See it on the Radar
                </ActionLink>
              ) : null}
            </p>
          ) : null}
        </div>
      </Container>
      </div>

      <Container width="reading" className="mt-8 flex flex-col gap-5">
        <StoryBox
          as="section"
          level={2}
          id="reaches"
          kicker="Exposure"
          kickerTone="muted"
          title="Who this reaches"
          deck={
            <p className="text-muted">
              Each entry states how the disruption reaches that company or sector, how well
              established the assessment is, and where it comes from.
            </p>
          }
          footer={
            <>
              <TextLink href="/exposure">See this alongside every other tracked disruption</TextLink>
              <TextLink href="/about#method">How these assessments are made</TextLink>
            </>
          }
        >
          {disruption.exposures.length === 0 ? (
            <p>
              No exposure has been established yet. Nothing is listed here until the mechanism,
              confidence, date and source behind it all exist.
            </p>
          ) : (
            <ul className="story-list flex max-w-none flex-col">
              {disruption.exposures.map((exposure) => (
                <ExposureEntry key={exposure.entity.id} exposure={exposure} />
              ))}
            </ul>
          )}
        </StoryBox>

        {/* After the companies, not before them: a reader comes for who is
            reached, and several bodies are mostly a log of who recorded what. */}
        {disruption.contentHtml ? (
          <StoryBox
            as="section"
            level={2}
            id="notes"
            kicker="Analysis"
            kickerTone="muted"
            title="Notes and what comes next"
          >
            <ProseBody html={disruption.contentHtml} />
          </StoryBox>
        ) : null}

        {/* The chokepoints this entry names that the Mancalë Index scores, as
            links and nothing else. The index's labels and figures are licensed
            for /mancale only (CLAUDE.md §4), so this box names the place and
            sends the reader there rather than quoting a reading here. */}
        {mancaleLinks.length > 0 ? (
          <StoryBox
            as="section"
            size="compact"
            level={2}
            id="mancale"
            kicker="Mancalë Index"
            kickerTone="muted"
            title={
              mancaleLinks.length === 1
                ? 'This chokepoint on the Mancalë Index'
                : 'These chokepoints on the Mancalë Index'
            }
            footer={<TextLink href="/mancale#method">How the index is calculated</TextLink>}
          >
            <p>
              The Mancalë Index compares each week’s ship traffic and news coverage at a chokepoint
              with a fixed 2019–22 normal. Its readings are published on the index, with their
              method and sources beside them.
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {mancaleLinks.map((point) => (
                <li key={point.id}>
                  <TextLink href={`/mancale/${point.id}`}>{point.label} on the Mancalë Index</TextLink>
                </li>
              ))}
            </ul>
          </StoryBox>
        ) : null}

        <StoryBox as="section" level={2} id="sources" kicker="Sources" kickerTone="muted" title="Where this comes from">
          <SourceList sources={disruption.sources} />
        </StoryBox>

        {coverage.length > 0 ? (
          <StoryBox
            as="section"
            size="compact"
            level={2}
            id="coverage"
            kicker="Coverage"
            kickerTone="muted"
            title="Briefings and articles about this place"
            footer={
              <>
                <TextLink href="/briefings">Every briefing</TextLink>
                {articlesEnabled ? <TextLink href="/articles">Every article</TextLink> : null}
              </>
            }
          >
            <ul className="flex flex-col gap-3">
              {coverage.map((post) => (
                <li key={post.slug}>
                  <TextLink href={postPath(post)}>{post.title}</TextLink>
                  <p className="mt-0.5 text-meta text-muted">
                    {POST_KIND_LABELS[post.kind]}
                    {formatShortDate(post.publishedAt) ? (
                      <>
                        {', '}
                        <time data-numeric dateTime={post.publishedAt}>
                          {formatShortDate(post.publishedAt)}
                        </time>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </StoryBox>
        ) : null}
      </Container>

      <Container width="reading" className="mt-8">
        <SubscribePanel campaign="register-entry" heading="Get the briefing by email" />
      </Container>

      <Container width="reading" className="mt-8 flex flex-col gap-3">
        <ShareLinks path={`/disruptions/${disruption.id}`} title={disruption.title} />
        {/* The citation /data asks for, filled in, so quoting an entry correctly
            takes no work. Only with a real site address: a citation naming a
            preview or localhost address would send a reader nowhere. */}
        {env.siteUrlIsConfigured && updated ? (
          <p className="max-w-measure text-meta text-muted">
            Cite this entry as: Novus Data, “{disruption.title}”, disruption register, last reviewed{' '}
            {updated}, {env.siteUrl}/disruptions/{disruption.id}
          </p>
        ) : null}
        <PrintPermalink path={`/disruptions/${disruption.id}`} />
        <p className="max-w-measure text-meta text-muted">
          {publication.disclaimer}
        </p>
      </Container>
    </article>
  );
}

/** Anchored by entity id, so a chart cell can link straight to its own claim. */
function ExposureEntry({ exposure }: { exposure: Exposure }) {
  return (
    <li id={`entity-${exposure.entity.id}`} className="py-5 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-[1.0625rem] font-medium">
          <TextLink
            standalone
            href={`/entities/${exposure.entity.id}`}
            className="no-underline hover:underline"
          >
            {exposure.entity.name}
          </TextLink>
        </h3>
        <p className="text-meta text-muted">
          {exposure.entity.ticker ? `${exposure.entity.ticker}, ` : ''}
          {exposure.entity.sector}
        </p>
      </div>

      <Assessment exposure={exposure} />
    </li>
  );
}
