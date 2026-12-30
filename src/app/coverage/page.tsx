import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { DocPage, DocSection } from '@/components/doc-page';
import { PageHeader } from '@/components/page-header';
import { SubscribePanel } from '@/components/subscribe-panel';
import { coverageTopics } from '@/config/coverage';
import { publication } from '@/config/publication';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Coverage',
  description: `The topics ${publication.name} tracks, and why each one matters.`,
  path: '/coverage',
});

export default function CoveragePage() {
  return (
    <>
      <PageHeader
        title="Coverage"
        lede="What Novus Data follows, why each of these matters, and what a briefing actually tells you about it."
      />

      <DocPage contents={coverageTopics.map((topic) => ({ id: topic.id, label: topic.title }))}>
        {coverageTopics.map((topic) => (
          <DocSection key={topic.id} id={topic.id} title={topic.title}>
            <p className="text-subhead text-muted">{topic.definition}</p>
            <dl className="flex flex-col gap-4">
              <div>
                <dt className="font-semibold text-fg">Why it matters to investors and analysts</dt>
                <dd className="mt-1">{topic.whyItMatters.toInvestors}</dd>
              </div>
              <div>
                <dt className="font-semibold text-fg">Why it matters to procurement and operations</dt>
                <dd className="mt-1">{topic.whyItMatters.toOperators}</dd>
              </div>
              <div>
                <dt className="font-semibold text-fg">What Novus Data reports</dt>
                <dd className="mt-1">{topic.whatIsReported}</dd>
              </div>
            </dl>
          </DocSection>
        ))}
      </DocPage>

      <Container className="mt-10">
        <SubscribePanel strip campaign="coverage" />
      </Container>
    </>
  );
}
