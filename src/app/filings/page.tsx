import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { FilingFinder } from '@/components/filing-finder';
import { PageHeader } from '@/components/page-header';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { STALE_AFTER_DAYS, listDisruptions } from '@/lib/disruptions';
import { filingRows } from '@/lib/filings';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'What companies told the SEC about supply chain disruption',
  description:
    'Search companies whose own SEC filings bear on a supply chain disruption: how it may reach them, the date, and a link to the filing.',
  path: '/filings',
});

/** /filings: the register's assessments that rest on a company's own SEC filing (src/lib/filings.ts). */
export default async function FilingsPage() {
  const rows = filingRows(await listDisruptions());

  return (
    <>
      <PageHeader
        title="What companies told the SEC"
        lede={
          <>
            Companies whose own SEC filings bear on a disruption we track, with a link to each
            filing. <TextLink href="/filings/hormuz">See the Hormuz filings on one page</TextLink>.
          </>
        }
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
          <FilingFinder rows={rows} />
        )}
      </Container>

      <Container className="mt-8 flex flex-col gap-5">
        <StoryBox as="section" level={2} kicker="How to read this" kickerTone="muted" title="What this list leaves out">
          <p>
            A company is listed when an assessment in our register rests on its own filing. Some say
            the problem has not hurt them so far. The descriptions are ours, so open the filing for
            the company&rsquo;s own words. Resolved disruptions are left out here and stay on each
            company&rsquo;s page.
          </p>
          <p>
            Only companies that file with the SEC can appear, and we have not read every filing. A
            company missing from this list may still be affected. Each date is when the
            assessment was last true. Filings come out a few times a year, so a date here can be
            older than the {STALE_AFTER_DAYS} days we aim to review within. This is not financial
            advice.
          </p>
        </StoryBox>
        <SubscribePanel campaign="filings" strip />
      </Container>
    </>
  );
}
