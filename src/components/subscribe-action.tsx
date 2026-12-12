'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';

import { ExternalActionLink, MailActionLink, UnavailableAction } from '@/components/action';
import { TextLink } from '@/components/text-link';
import { subscribeVia } from '@/config/launch';
import { env } from '@/lib/env';
import { samplePath, signupDestination } from '@/lib/subscribe';

type SampleProps = { href: string; headline?: boolean; children: ReactNode };

/** Both links on a sample card still work before hydration. */
export function SampleLink(props: SampleProps) {
  return (
    <Suspense fallback={<Sample {...props} />}>
      <InvitationSample {...props} />
    </Suspense>
  );
}

function InvitationSample(props: SampleProps) {
  const params = useSearchParams();
  return <Sample {...props} href={samplePath(props.href, params.get('via'))} />;
}

function Sample({ href, headline, children }: SampleProps) {
  return headline
    ? <Link className="transition-colors hover:text-link" href={href}>{children}</Link>
    : <TextLink href={href}>{children}</TextLink>;
}

interface Props {
  campaign: string;
  header?: boolean;
}

/** A working link in the static HTML, even with JavaScript disabled. */
export function SubscribeAction(props: Props) {
  return (
    <Suspense fallback={<Action {...props} />}>
      <InvitationAction {...props} />
    </Suspense>
  );
}

function InvitationAction(props: Props) {
  const params = useSearchParams();
  return <Action {...props} via={params.get('via')} />;
}

function Action({ campaign, header, via }: Props & { via?: string | null }) {
  const href = signupDestination(subscribeVia, env.contactEmail, env.subscribeUrl, campaign, via);
  const mail = href?.startsWith('mailto:');

  if (header) {
    // In manual mode explain the email handoff before opening a mail client.
    const hosted = href && !mail ? href : null;
    return (
      <a
        href={hosted ?? '/subscribe'}
        rel={hosted ? 'noopener noreferrer' : undefined}
        className="inline-flex min-h-11 shrink-0 items-center border border-link bg-link px-3 text-[0.9375rem] font-medium text-surface transition-colors hover:border-fg hover:bg-fg sm:px-4"
      >
        Subscribe<span className="sr-only"> to the free briefing{hosted ? ' on Beehiiv' : ''}</span>
      </a>
    );
  }

  if (!href) {
    return (
      <div>
        <UnavailableAction>Get the free briefing</UnavailableAction>
        <p className="mt-3 text-meta text-muted">Email signup is currently unavailable.</p>
      </div>
    );
  }

  if (mail) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <MailActionLink href={href}>Subscribe by email</MailActionLink>
        <span className="text-meta text-muted [overflow-wrap:anywhere]">{env.contactEmail}</span>
      </div>
    );
  }

  return (
    <ExternalActionLink href={href} className="w-full sm:w-auto">
      Get the free briefing
      <span className="sr-only"> on Beehiiv (opens in a new tab)</span>
    </ExternalActionLink>
  );
}
