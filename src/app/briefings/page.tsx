import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { IssueList } from '@/components/issue-list';
import { PageHeader } from '@/components/page-header';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { articlesEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { GROUP_ARCHIVE_ABOVE, listIssues, listIssuesByYear } from '@/lib/content';
import { absoluteUrl } from '@/lib/env';
import { deliveryLine } from '@/lib/subscribe';

const description = `${publication.newsletter.description} ${deliveryLine} Read past issues here.`;

export const metadata: Metadata = {
  title: 'Supply chain briefing archive',
  description,
  alternates: { canonical: absoluteUrl('/briefings') },
  openGraph: {
    type: 'website',
    siteName: publication.name,
    title: publication.newsletter.name,
    description,
    url: absoluteUrl('/briefings'),
    images: [{ url: absoluteUrl('/subscribe/opengraph-image'), width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', title: publication.newsletter.name, description, images: [absoluteUrl('/subscribe/opengraph-image')] },
};

export default async function BriefingsPage() {
  const issues = await listIssues();
  const grouped = issues.length > GROUP_ARCHIVE_ABOVE ? await listIssuesByYear() : null;

  return (
    <>
      <PageHeader
        title="Briefings"
        lede={
          issues.length > 0
            ? 'Read the full briefing archive, newest first. No signup required.'
            : 'No issues have been published yet.'
        }
      />

      {issues.length ? (
        <Container className="mt-5">
          <SubscribePanel campaign="briefings" strip />
        </Container>
      ) : null}
      <Container className="mt-5">
        {articlesEnabled ? (
          <p className="mb-5 text-muted">
            Longer pieces are in <TextLink href="/articles">Articles</TextLink>.
          </p>
        ) : null}
        {issues.length === 0 ? (
          <EmptyArchive />
        ) : grouped ? (
          <div className="flex flex-col gap-14">
            {grouped.map((group) => (
              <section key={group.year} aria-labelledby={`year-${group.year}`}>
                <h2
                  id={`year-${group.year}`}
                  data-numeric
                  className="text-heading font-semibold text-fg"
                >
                  {group.year}
                </h2>
                <div className="mt-5">
                  <IssueList issues={group.issues} label={`Briefings from ${group.year}`} />
                </div>
              </section>
            ))}
          </div>
        ) : (
          <IssueList issues={issues} label="All briefings" />
        )}
      </Container>

      {issues.length > 0 ? (
        <Container className="mt-5">
          <SubscribePanel campaign="briefings" heading="Get the next one by email" />
        </Container>
      ) : null}
    </>
  );
}

function EmptyArchive() {
  return (
    <div className="grid max-w-reading gap-5">
      <StoryBox
        as="section"
        level={2}
        kicker="The archive"
        kickerTone="muted"
        title="The first issue has not gone out yet"
        footer={<TextLink href="/coverage">What Novus Data will cover</TextLink>}
      >
        <p>
          There is nothing to archive yet. Once the first issue is out it appears here and stays
          here permanently.
        </p>
      </StoryBox>
      <SubscribePanel campaign="briefings" heading="Subscribe before the first issue" />
    </div>
  );
}
