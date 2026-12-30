import type { Metadata } from 'next';

import { Band } from '@/components/band';
import { ArticleShelf, NewsletterShelf } from '@/components/newsletter-shelf';
import { PageHeader } from '@/components/page-header';
import { SubscribeAction } from '@/components/subscribe-action';
import { HullLink, TextLink } from '@/components/text-link';
import { articlesEnabled } from '@/config/launch';
import { formatAuthorNames, publication } from '@/config/publication';
import { listArticles, listIssues } from '@/lib/content';
import { pageMetadata } from '@/lib/page-metadata';
import { photoForPost } from '@/lib/related';
import { deliveryLine } from '@/lib/subscribe';

const { newsletter } = publication;

export const metadata: Metadata = pageMetadata({
  title: 'Newsletter',
  description: `${newsletter.description} ${deliveryLine}`,
  path: '/newsletter',
});

/**
 * The newsletter's own page: what arrives, when, the latest issues and the
 * longer pieces. /subscribe stays the page a shared link opens, and /briefings
 * stays the full archive.
 */
export default async function NewsletterPage() {
  const [issues, articles] = await Promise.all([
    listIssues(6),
    articlesEnabled ? listArticles() : Promise.resolve([]),
  ]);
  const photo = issues[0] ? await photoForPost(issues[0]) : null;
  const authors = formatAuthorNames();

  // Each line is a fact the site already states elsewhere, or is left out.
  const facts = [
    { term: 'What it answers', detail: 'Which companies a disruption reaches, how it reaches them, and the filing or report that says so.' },
    publication.cadence
      ? { term: 'When it arrives', detail: `By email ${publication.cadence}.` }
      : null,
    { term: 'What it costs', detail: 'Nothing. Every past issue is open to read here too.' },
    authors ? { term: 'Who writes it', detail: `${authors}.` } : null,
    {
      term: 'Your address',
      detail: 'It goes to Beehiiv, which sends the emails. Every issue carries an unsubscribe link.',
    },
  ].filter((fact) => fact !== null);

  return (
    <>
      <PageHeader
        title={newsletter.name}
        lede={newsletter.description}
        actions={<SubscribeAction campaign="newsletter-top" />}
      />

      {issues.length > 0 ? (
        <Band id="latest" title="The latest issues">
          <NewsletterShelf issues={issues} photo={photo} />
        </Band>
      ) : null}

      <Band
        id="what-arrives"
        tone="white"
        title="What you get"
        actions={
          <>
            <TextLink href="/about#method">How we source it</TextLink>
            <TextLink href="/privacy">Privacy</TextLink>
          </>
        }
      >
        <dl className="border-t-2 border-fg" data-reveal="lines">
          {facts.map((fact, index) => (
            <div
              key={fact.term}
              className="grid gap-x-10 gap-y-1 border-b border-hairline py-4 sm:grid-cols-[14rem_1fr]"
              style={{ '--i': index } as React.CSSProperties}
            >
              <dt className="font-semibold">{fact.term}</dt>
              <dd className="max-w-[62ch] text-muted">{fact.detail}</dd>
            </div>
          ))}
        </dl>
      </Band>

      {articles.length > 0 ? (
        <Band
          id="longer-reading"
          title="Articles and reviews"
          lede="Longer pieces that take one part of the supply chain and follow it from the port to the price."
          actions={<TextLink href="/articles">All articles and reviews</TextLink>}
        >
          <ArticleShelf posts={articles.slice(0, 6)} bare />
        </Band>
      ) : null}

      <Band
        id="subscribe"
        tone="hull"
        title="Get the next issue"
        lede={deliveryLine}
        actions={<SubscribeAction campaign="newsletter" />}
      >
        <p className="flex flex-wrap gap-x-7 gap-y-2 text-[0.9375rem]">
          <HullLink href="/briefings">Every past issue</HullLink>
          <HullLink href="/rss.xml">Read it by RSS</HullLink>
          <HullLink href="/follow">Follow one company or place</HullLink>
        </p>
      </Band>
    </>
  );
}
