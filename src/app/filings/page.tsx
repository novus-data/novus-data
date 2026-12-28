import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Container } from '@/components/container';
import { FilingFinder } from '@/components/filing-finder';
import { FilingList } from '@/components/filing-list';
import { PageHeader } from '@/components/page-header';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { listDisruptions } from '@/lib/disruptions';
import { filingRows } from '@/lib/filings';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'What companies told the SEC about supply chain disruption',
  description:
    'Search companies that described a supply chain disruption in their own SEC filings: how it reaches them, the date, and a link to the filing.',
  path: '/filings',
});

/** /filings: the register's assessments that rest on a company's own SEC filing (src/lib/filings.ts). */
export default async function FilingsPage() {
  const rows = filingRows(await listDisruptions());

  return (
    <>
      <PageHeader
        title="What companies told the SEC"
        lede="Public companies have to tell investors what is hurting them. These are the ones that described a disruption we track, with a link to each filing."
      />

      <Container className="mt-8">
        {rows.length === 0 ? (
          <StoryBox
            as="section"
            level={2}
            className="max-w-reading"
            kicker="SEC filings"
            kickerTone="muted"
            title="No filing is listed yet"
            footer={<TextLink href="/entities">See every company</TextLink>}
          >
            <p>Companies appear here once an assessment in the register rests on their own filing.</p>
          </StoryBox>
        ) : (
          <Suspense fallback={<FilingList rows={rows} />}>
            <FilingFinder rows={rows} />
          </Suspense>
        )}
      </Container>

      <Container className="mt-8 flex flex-col gap-5">
        <StoryBox as="section" level={2} kicker="How to read this" kickerTone="muted" title="What this list leaves out">
          <p>
            A company is listed when its filing says how the problem reaches it. One that only
            names a problem in a list of general risks is left out. The descriptions are ours, so open the
            filing for the company&rsquo;s own words.
          </p>
          <p>
            Only companies that file with the SEC can appear, and we have not read every filing. A
            company missing from this list may still be affected. Each date is when the
            assessment was last true, and filings come out a few times a year. This is not
            financial advice.
          </p>
        </StoryBox>
        <SubscribePanel campaign="filings" strip />
      </Container>
    </>
  );
}
