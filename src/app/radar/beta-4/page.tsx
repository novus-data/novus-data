import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { Container } from '@/components/container';
import { TradeRadar } from '@/components/radar/trade-radar';
import { MailtoLink, TextLink } from '@/components/text-link';
import { radarBetaEnabled } from '@/config/launch';
import { PRODUCT_STATUS_LABELS } from '@/config/products';
import { env } from '@/lib/env';
import { pageMetadata } from '@/lib/page-metadata';
import { getRadar, type RadarEntry } from '@/lib/radar';

export const metadata: Metadata = pageMetadata({
  title: 'Trade Radar Beta 4',
  description:
    'A world chart of supply chain disruption. Pick a strait, a port or a company to see what is happening, who it reaches and the source.',
  path: '/radar/beta-4',
});

/** The tool itself. What it is and what it leaves out are on /radar. */
export default async function RadarBetaPage() {
  if (!radarBetaEnabled) notFound();
  const { entries, places } = await getRadar();
  const feedback = env.contactEmail
    ? (`mailto:${env.contactEmail}?subject=${encodeURIComponent('Radar Beta 4')}` as const)
    : null;

  return (
    <div className="mx-auto w-full max-w-[110rem] px-3 pt-6 sm:px-6 sm:pt-8">
      <div className="mb-5 flex flex-col gap-2 px-2 sm:px-0 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <h1 className="flex flex-wrap items-center gap-x-4 gap-y-1 text-title">
          Novus Trade Radar
          <span className="border-2 border-mark px-2.5 py-0.5 font-sans text-[1rem] font-semibold tracking-normal text-mark">
            {PRODUCT_STATUS_LABELS.beta}
          </span>
        </h1>
        <p className="max-w-[56ch] text-muted">
          Pick a place, a disruption or a company. A number on the chart is how many open
          disruptions name that place.
        </p>
      </div>

      <Suspense fallback={<WithoutScript entries={entries} />}>
        <TradeRadar entries={entries} places={places} />
      </Suspense>

      <Container className="mt-10 !px-2 sm:!px-0">
        <div className="grid gap-x-12 gap-y-6 text-[0.9375rem] text-muted md:grid-cols-3">
          <p>
            <strong className="block font-semibold text-fg">It shows places, not ships</strong>
            There are no ship positions in this beta. Each marker is a place we track, and the dashed
            lines are the usual sea routes, drawn by hand.
          </p>
          <p>
            <strong className="block font-semibold text-fg">Everything carries its date</strong>
            The Radar shows our register as it stood when this page was built. Check the review date
            on an entry before you rely on it. <TextLink href="/about#method">How we assess</TextLink>
          </p>
          <p>
            <strong className="block font-semibold text-fg">Tell us what is missing</strong>
            This is a beta, so some of it will change.{' '}
            {feedback ? <MailtoLink href={feedback}>Send us a note</MailtoLink> : <TextLink href="/contact">Send us a note</TextLink>}
            , or read <TextLink href="/radar">what is in Beta 4</TextLink>.
          </p>
        </div>
      </Container>
    </div>
  );
}

/** Holds the tool's space while it loads, and is the page for a reader with no JavaScript. */
function WithoutScript({ entries }: { entries: RadarEntry[] }) {
  return (
    <div className="radar">
      <noscript>
        <div className="p-6">
          <p>The chart needs JavaScript. These are the open disruptions it shows.</p>
          <ul className="mt-4 columns-1 gap-10 lg:columns-2">
            {entries.map((entry) => (
              <li key={entry.id} className="break-inside-avoid py-1.5">
                <Link href={`/disruptions/${entry.id}`} className="text-link underline underline-offset-4">
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </noscript>
    </div>
  );
}
