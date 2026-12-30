import type { Metadata } from 'next';

import { Container } from '@/components/container';
import { CopyText } from '@/components/copy-text';
import { SectionLabel, StoryBox } from '@/components/story-box';
import { SampleLink, SubscribeAction } from '@/components/subscribe-action';
import { ExternalLink, MailtoLink, TextLink } from '@/components/text-link';
import { subscribeVia } from '@/config/launch';
import { formatAuthorNames, publication } from '@/config/publication';
import { getIssue, listIssues, postPath } from '@/lib/content';
import { absoluteUrl, env } from '@/lib/env';
import { formatLongDate, readingTimeMinutes } from '@/lib/format';
import { deliveryLine, forwardLink } from '@/lib/subscribe';

const { newsletter } = publication;
const title = `${newsletter.name} — Free supply chain newsletter`;
const description = `${newsletter.description} ${deliveryLine}`;
const url = absoluteUrl('/subscribe');

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: {
    type: 'website',
    siteName: publication.name,
    title,
    description,
    url,
    locale: 'en_GB',
  },
  twitter: { card: 'summary_large_image', title, description },
};

export default async function SubscribePage() {
  // Use the most recent issues, whatever their subjects. No issue IDs or
  // sample headlines to maintain after the regular archive sync.
  const issues = await listIssues(2);
  const samples = await Promise.all(
    issues.map(async (issue) => {
      const post = await getIssue(issue.slug);
      return {
        ...issue,
        date: formatLongDate(issue.publishedAt),
        minutes: readingTimeMinutes(post?.contentHtml ?? null),
      };
    }),
  );
  const authors = formatAuthorNames();
  const manual = subscribeVia === 'mailto' && env.contactEmail;

  return (
    <Container className="pt-8 sm:pt-12">
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
        <section id="subscribe" aria-labelledby="offer" className="min-w-0">
          <p className="font-semibold text-muted">{newsletter.name}</p>
          <h1 id="offer" className="mt-3 max-w-[18ch] text-display font-bold text-balance text-fg">
            {newsletter.headline}
          </h1>
          <p className="mt-5 max-w-[46ch] text-subhead text-muted">{newsletter.description}</p>
          <p className="mt-5 font-semibold text-fg">{deliveryLine}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <SubscribeAction campaign="subscribe-page" />
            {samples.length ? <TextLink standalone href="#sample">Read a sample first</TextLink> : null}
          </div>
          <p className="mt-3 max-w-[54ch] text-meta text-muted">
            {manual
              ? 'Send an email to join. We add each address by hand, so the first issue may take a little longer.'
              : 'Enter your email on Beehiiv. Every issue includes an unsubscribe link.'}{' '}
            <TextLink href="/privacy">Privacy</TextLink>
          </p>
          {authors ? <p className="mt-5 text-meta text-muted">Written by {authors}.</p> : null}
        </section>

        {samples.length ? (
          <section aria-labelledby="sample" className="min-w-0">
            <SectionLabel id="sample">Inside the briefing</SectionLabel>
            <div className="mt-4 grid gap-4">
              {samples.map((sample) => (
                <StoryBox
                  key={sample.slug}
                  level={3}
                  kicker={sample.date ? <time dateTime={sample.publishedAt}>{sample.date}</time> : null}
                  kickerTone="muted"
                  title={<SampleLink headline href={postPath(sample)}>{sample.title}</SampleLink>}
                  footer={
                    <>
                      <SampleLink href={postPath(sample)}>
                        Read this issue<span className="sr-only"> — {sample.title}</span>
                      </SampleLink>
                      {sample.minutes !== null ? <span data-numeric>{sample.minutes} min read</span> : null}
                    </>
                  }
                >
                  {sample.excerpt ? <p>{sample.excerpt}</p> : null}
                </StoryBox>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <section className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-rule py-4 print:hidden">
        <h2 className="text-lg font-semibold text-fg">Know someone who would use this?</h2>
        <div className="flex flex-wrap items-center gap-x-5 text-[0.9375rem]">
          <CopyText value={absoluteUrl('/subscribe?via=share')} label="Copy signup link" />
          <MailtoLink className="inline-flex min-h-11 items-center" href={forwardLink(newsletter.name)}>
            Share by email
          </MailtoLink>
        </div>
      </section>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-meta text-muted">
        <TextLink href="/briefings">Browse the free archive</TextLink>
        {env.beehiivFeedUrl ? <ExternalLink href={env.beehiivFeedUrl}>Follow by RSS</ExternalLink> : null}
        <TextLink href="/about#method">How we source our work</TextLink>
      </p>
    </Container>
  );
}
