import Link from 'next/link';

import { CreditedPhoto } from '@/components/credited-photo';
import { TextLink } from '@/components/text-link';
import type { IssueSummary } from '@/lib/content';
import { formatShortDate } from '@/lib/format';
import type { Photo } from '@/lib/photos';

/** The latest issue with its photo, and the ones before it. */
export function NewsletterShelf({ issues, photo }: { issues: IssueSummary[]; photo: Photo | null }) {
  const [latest, ...earlier] = issues;

  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
      <article className={photo ? 'grid gap-6 sm:grid-cols-2 sm:items-start' : undefined}>
        {photo ? (
          <div data-reveal="wipe">
            <CreditedPhoto photo={photo} compact sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" />
          </div>
        ) : null}
        <div>
          <p className="text-meta text-muted">Latest issue, {formatShortDate(latest.publishedAt)}</p>
          <h3 className="mt-2 text-heading">
            <Link href={`/briefings/${latest.slug}`} className="hover:text-mark">
              {latest.title}
            </Link>
          </h3>
          {latest.excerpt ? <p className="mt-3 text-muted">{latest.excerpt}</p> : null}
          <p className="mt-4">
            <TextLink href={`/briefings/${latest.slug}`}>Read this issue</TextLink>
          </p>
        </div>
      </article>
      {earlier.length > 0 ? (
        <div>
          <ul className="border-t-2 border-fg" data-reveal="lines">
            {earlier.map((issue, index) => (
              <li key={issue.slug} className="border-b border-rule" style={{ '--i': index } as React.CSSProperties}>
                <Link href={`/briefings/${issue.slug}`} className="group block py-3.5">
                  <span className="block font-semibold leading-snug group-hover:text-mark">{issue.title}</span>
                  <span className="mt-0.5 block text-meta text-muted">{formatShortDate(issue.publishedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            <TextLink href="/briefings">Every past issue</TextLink>
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** Articles in columns. `bare` drops the heading, for a page whose band already has one. */
export function ArticleShelf({ posts, bare = false }: { posts: IssueSummary[]; bare?: boolean }) {
  return (
    <div className={bare ? undefined : 'mt-12'}>
      {bare ? null : (
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h3 className="text-heading">Longer reading</h3>
          <TextLink href="/articles">All articles and reviews</TextLink>
        </div>
      )}
      <ul className="grid gap-x-8 md:grid-cols-3" data-reveal="lines">
        {posts.map((post, index) => (
          <li key={post.slug} className="border-t-2 border-fg" style={{ '--i': index } as React.CSSProperties}>
            <Link href={`/articles/${post.slug}`} className="group block py-4">
              <span className="block text-[1.125rem] font-semibold leading-snug group-hover:text-mark">{post.title}</span>
              {post.excerpt ? <span className="mt-2 block text-[0.9375rem] text-muted">{post.excerpt}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
