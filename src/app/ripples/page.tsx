import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { MilestoneList, RippleFlow, SmallerChainList } from '@/components/ripple-tree';
import { StoryBox } from '@/components/story-box';
import { TextLink } from '@/components/text-link';
import { publication } from '@/config/publication';
import { listDisruptions, listRippleChains, STALE_AFTER_DAYS } from '@/lib/disruptions';
import { absoluteUrl } from '@/lib/env';

const title = 'Ripples: how one supply chain disruption leads to another';
const description =
  'How one disruption in the register leads to another, with the mechanism, the confidence and the source for every link.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl('/ripples') },
  // A page's own openGraph replaces the layout's whole object, image included,
  // so the site card is named here (the pattern /entities uses).
  openGraph: {
    type: 'website',
    siteName: publication.name,
    title,
    description,
    url: absoluteUrl('/ripples'),
    locale: 'en_GB',
    images: [{ url: absoluteUrl('/opengraph-image'), width: 1200, height: 630, alt: publication.name }],
  },
};

export default async function RipplesPage() {
  const [chains, disruptions] = await Promise.all([listRippleChains(), listDisruptions()]);
  const entries = new Map(disruptions.map((entry) => [entry.id, entry]));
  // A chain of one link has nothing to lay out as a flow; it is listed as a
  // single line under "Smaller chains" instead.
  const mainChains = chains.filter((chain) => chain.links.length > 1);
  const smallerChains = chains.filter((chain) => chain.links.length === 1);

  return (
    <>
      <PageHeader
        title="Ripples"
        lede="How one disruption in the register leads to another, with the source for every link."
      />

      <Container className="mt-6">
        <p className="max-w-reading text-muted">
          A link appears only when a named source says the first disruption produced or deepened
          the second, and it carries the same mechanism, confidence, date and source an exposure
          does. <TextLink href="/about#method">How links are checked</TextLink>.
        </p>
      </Container>

      {chains.length === 0 ? (
        <Container className="mt-8">
          <p className="max-w-reading">
            No links between register entries have been sourced yet. The{' '}
            <TextLink href="/disruptions">register</TextLink> lists every disruption on its own.
          </p>
        </Container>
      ) : (
        <>
          {mainChains.map((chain) => {
            const root = entries.get(chain.anchor);
            return (
              <Container key={chain.anchor} className="mt-8">
                <StoryBox
                  as="section"
                  level={2}
                  id={chain.anchor}
                  kicker="Chain"
                  kickerTone="muted"
                  // The summary is the headline, so the cause's own title is
                  // printed once, on its card, rather than twice.
                  title={chain.summary ?? root?.title ?? chain.anchor}
                >
                  <RippleFlow chain={chain} entries={entries} />

                  {chain.milestones.length > 0 ? (
                    <details className="ripple-reach mt-8">
                      <summary className="font-medium text-fg">What to watch</summary>
                      <div className="mt-3">
                        <MilestoneList milestones={chain.milestones} entries={entries} />
                      </div>
                    </details>
                  ) : null}
                </StoryBox>
              </Container>
            );
          })}

          {smallerChains.length > 0 ? (
            <Container className="mt-8">
              <StoryBox as="section" level={2} id="smaller-chains" kicker="Chains" kickerTone="muted" title="Smaller chains">
                <p className="text-meta text-muted">
                  Single links, each from one disruption to another. They grow into full chains as
                  more links are sourced.
                </p>
                <div className="mt-3">
                  <SmallerChainList chains={smallerChains} entries={entries} />
                </div>
              </StoryBox>
            </Container>
          ) : null}
        </>
      )}

      <Container className="mt-8">
        <p className="max-w-reading text-meta text-muted">
          Links are reviewed with the entries they sit on. An entry not reviewed within{' '}
          <span data-numeric>{STALE_AFTER_DAYS}</span> days is marked stale on its own page. Every
          link is also in the <TextLink href="/register.json">register data</TextLink>.
        </p>
      </Container>
    </>
  );
}
