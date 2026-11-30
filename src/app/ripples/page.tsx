import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { ChainReachList, MilestoneList, RippleTree } from '@/components/ripple-tree';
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
        chains.map((chain) => {
          const root = entries.get(chain.anchor);
          return (
            <Container key={chain.anchor} className="mt-8">
              <StoryBox
                as="section"
                level={2}
                id={chain.anchor}
                kicker="Chain"
                kickerTone="muted"
                title={root?.title ?? chain.anchor}
              >
                <RippleTree chain={chain} entries={entries} />

                {chain.reach.length > 0 ? (
                  <div className="mt-8">
                    <h3 className="text-[1.0625rem] font-medium text-fg">Who it reaches along this chain</h3>
                    <p className="mt-2 text-meta text-muted">
                      Each entry&rsquo;s assessment is listed on its own. They are not added up.
                    </p>
                    <div className="mt-3">
                      <ChainReachList reach={chain.reach} entries={entries} />
                    </div>
                  </div>
                ) : null}

                {chain.milestones.length > 0 ? (
                  <div className="mt-8">
                    <h3 className="text-[1.0625rem] font-medium text-fg">What to watch</h3>
                    <div className="mt-3">
                      <MilestoneList milestones={chain.milestones} entries={entries} />
                    </div>
                  </div>
                ) : null}
              </StoryBox>
            </Container>
          );
        })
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
