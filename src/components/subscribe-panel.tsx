import clsx from 'clsx';

import { StoryBox } from '@/components/story-box';
import { SubscribeAction } from '@/components/subscribe-action';
import { TextLink } from '@/components/text-link';
import { subscribeVia } from '@/config/launch';
import { publication } from '@/config/publication';
import { env } from '@/lib/env';
import { deliveryLine } from '@/lib/subscribe';

/**
 * Subscribing happens on Beehiiv, which owns delivery, the subscriber list and
 * compliance. The site's job is to make the step obvious and get out of the
 * way. There is deliberately no email field here: with no backend, a form
 * would discard addresses silently, which is worse than no form.
 */
export function SubscribePanel({
  heading = 'Get the next briefing',
  level = 2,
  className,
  strip = false,
  campaign = 'site',
  sampleHref,
}: {
  heading?: string;
  level?: 2 | 3;
  className?: string;
  /**
   * One slim row for the top of a page: the same facts and the same button,
   * with its own anchor id so a page can carry it and the full panel below
   * without two elements sharing `#subscribe`. It replaced a compact box that
   * was about as tall as the lead story's headline on a phone.
   */
  strip?: boolean;
  /**
   * Which page this panel sits on, sent to Beehiiv as utm_campaign so the
   * acquisition report can rank pages by sign-ups. A page name, never data
   * about the reader.
   */
  campaign?: string;
  sampleHref?: string;
}) {
  const byEmail = subscribeVia === 'mailto' && env.contactEmail;
  const action = <SubscribeAction campaign={strip ? `${campaign}-top` : campaign} />;

  if (strip) {
    return (
      <section
        id="subscribe-top"
        aria-label={`Subscribe to ${publication.newsletter.name}`}
        className={clsx(
          'flex flex-col gap-3 border border-rule bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5',
          className,
        )}
      >
        <p className="max-w-measure text-[0.9375rem] text-muted">
          <span className="block font-semibold text-fg">{publication.newsletter.headline}</span>
          {deliveryLine}{' '}
          {sampleHref ? <TextLink href={sampleHref}>Read a sample</TextLink> : null}
        </p>
        <div className={byEmail ? 'min-w-0' : 'shrink-0'}>{action}</div>
      </section>
    );
  }

  return (
    <StoryBox
      as="section"
      id="subscribe"
      level={level}
      kicker={publication.newsletter.name}
      title={heading}
      className={className}
      footer={
        byEmail ? (
          <span>
            I add each address to the list by hand, so the first briefing may not arrive straight
            away. Beehiiv then sends the emails. Every issue carries an unsubscribe link.
          </span>
        ) : (
          <span>
            Your address goes to Beehiiv, which sends the emails. Every issue carries an unsubscribe
            link.
          </span>
        )
      }
    >
      <p>{publication.newsletter.description} {deliveryLine}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {action}
        <TextLink standalone href="/subscribe">See what arrives</TextLink>
      </div>
    </StoryBox>
  );
}
