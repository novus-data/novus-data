import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ActionLink } from '@/components/action';
import { Band } from '@/components/band';
import { Container } from '@/components/container';
import { RadarPreview } from '@/components/radar/radar-preview';
import { StatusTag } from '@/components/status-tag';
import { SubscribeAction } from '@/components/subscribe-action';
import { MailtoLink, TextLink } from '@/components/text-link';
import { radarBetaEnabled } from '@/config/launch';
import { productById } from '@/config/products';
import { env } from '@/lib/env';
import { listDisruptions } from '@/lib/disruptions';
import { CHOKEPOINTS } from '@/lib/live/nodes';
import { pageMetadata } from '@/lib/page-metadata';
import { placeMarkers } from '@/lib/place-markers';

export const metadata: Metadata = pageMetadata({
  title: 'Novus Trade Radar',
  description:
    'Novus Trade Radar puts supply chain disruptions on a world chart and names the companies each one reaches. Beta 4 is open to everyone.',
  path: '/radar',
});

const CAN_DO = [
  {
    term: 'Pick a place',
    detail:
      'Open a strait, a canal or a port and see every open disruption there, who each one reaches, and the week’s ship traffic where we measure it.',
  },
  {
    term: 'Pick a company',
    detail: 'See every disruption that reaches it, the places they come from, how each one gets there and the document that says so.',
  },
  {
    term: 'Pick a disruption',
    detail: 'Read what is happening, where it is on the chart and every company it reaches, hardest hit first.',
  },
  {
    term: 'Share what you found',
    detail: 'The address changes as you click, so you can send someone the exact view you are looking at.',
  },
];

const IN_BETA = [
  'Every open disruption in our register, on or beside the chart',
  'Search across companies, tickers, places and disruptions',
  'Filters for status and for the kind of disruption',
  'Weekly ship traffic from the Mancalë Index, with its care notes',
  'A source and a date on every claim',
];

const NOT_IN_BETA = [
  'Ship positions. The chart marks places, not vessels',
  'Notifications when something changes',
  'A saved list of the companies you follow',
  'Price or stock data',
];

/** What the Radar is. The tool itself is at /radar/beta-4. */
export default async function RadarPage() {
  const radar = productById('trade-radar');
  if (!radarBetaEnabled || !radar) notFound();
  const open = (await listDisruptions()).filter((entry) => entry.status !== 'resolved');
  const places = placeMarkers(CHOKEPOINTS, open, []);

  return (
    <>
      <section aria-labelledby="radar-title" className="on-hull bg-hull py-12 text-surface sm:py-16 print:bg-surface print:text-fg">
        <Container className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.35fr]">
          <div>
            <h1 id="radar-title" className="text-display">
              {radar.name}
            </h1>
            <p className="mt-5 text-subhead text-hull-text print:text-muted">
              Every disruption we track, on one world chart, with the companies each one reaches.
            </p>
            <p className="mt-6 flex items-center gap-3 text-[0.9375rem] text-hull-text print:text-muted">
              <StatusTag product={radar} dark large /> Open to everyone. No account needed.
            </p>
            <p className="mt-7">
              <ActionLink href={radar.href}>{radar.action}</ActionLink>
            </p>
          </div>
          <div className="text-fg">
            <RadarPreview places={places} />
          </div>
        </Container>
      </section>

      <Band id="what-you-can-do" tone="white" title="What you can do with it">
        <dl className="grid gap-x-12 md:grid-cols-2" data-reveal="lines">
          {CAN_DO.map((item, index) => (
            <div key={item.term} className="border-t-2 border-fg py-5" style={{ '--i': index } as React.CSSProperties}>
              <dt className="text-[1.1875rem] font-semibold">{item.term}</dt>
              <dd className="mt-1.5 max-w-[52ch] text-muted">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </Band>

      <Band
        id="beta-4"
        title="What is in Beta 4"
        lede="A beta is unfinished on purpose. This is exactly what works today and what does not exist yet."
      >
        <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
          <List heading="It has" items={IN_BETA} />
          <List heading="It does not have" items={NOT_IN_BETA} />
        </div>
        <p className="mt-8 max-w-[66ch] text-muted">
          The Radar is drawn from <TextLink href="/disruptions">our register</TextLink> as it stood when the site was
          last published, so it is only as recent as each entry&rsquo;s review date. An entry we have not reviewed
          lately says so. <TextLink href="/about#method">How we assess a company</TextLink>
        </p>
      </Band>

      <Band
        id="feedback"
        tone="white"
        title="Tell us what is missing"
        lede="Tell us what you looked for and could not find. We read every reply."
        actions={
          env.contactEmail ? (
            <MailtoLink href={`mailto:${env.contactEmail}?subject=${encodeURIComponent('Radar Beta 4')}`}>
              Email us about the Radar
            </MailtoLink>
          ) : (
            <TextLink href="/contact">Contact us</TextLink>
          )
        }
      >
        <div className="flex flex-col gap-4 border-t border-rule pt-7 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
          <p className="max-w-[56ch] text-muted">
            The briefing says when a new version is out, along with what moved in the register that week.
          </p>
          <SubscribeAction campaign="radar" />
        </div>
      </Band>
    </>
  );
}

function List({ heading, items }: { heading: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-[1.1875rem] font-semibold">{heading}</h3>
      <ul className="mt-3 border-t-2 border-fg">
        {items.map((item) => (
          <li key={item} className="border-b border-rule py-3">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
