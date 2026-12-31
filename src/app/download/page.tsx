import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';

import { ExternalActionLink, UnavailableAction } from '@/components/action';
import { Container } from '@/components/container';
import { DocPage, DocSection } from '@/components/doc-page';
import { StatusTag } from '@/components/status-tag';
import { SubscribeAction } from '@/components/subscribe-action';
import { ExternalLink, TextLink } from '@/components/text-link';
import { portfolioEnabled, terminalEnabled } from '@/config/launch';
import { productById } from '@/config/products';
import { publication } from '@/config/publication';
import { terminal } from '@/config/terminal';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: terminal.name,
  description: `${terminal.name}: a free desktop app from ${publication.name} that puts supply chain disruptions, prices, news and your own companies in one window.`,
  path: '/download',
});

const DOES = [
  {
    term: 'Follow what is disrupted',
    detail:
      'Every disruption in our register on a world map, each with its own page: what happened, who it reaches, the sources, and the news since.',
  },
  {
    term: 'Check your portfolio',
    detail:
      'Add companies and index funds. For any disruption, the app shows how many of your companies are exposed, which ones, how much, and why, with the source for each. Funds are opened up using what they file with the SEC.',
  },
  {
    term: 'Watch prices',
    detail: 'Energy, metals, crops, fertilizer and freight figures from public sources, each with its date and where it came from.',
  },
  {
    term: 'Read the reports',
    detail: 'Trade news and official notices, matched to the disruption they are about. Rumors are marked as unconfirmed.',
  },
  {
    term: 'Ask Claude',
    detail:
      'If you have your own Claude API key, you can ask questions and get answers from the app’s data, with the sources listed. Anthropic charges you for each question. The app works without it.',
  },
];

const SOURCES = [
  { what: 'Company filings and fund holdings', who: 'US Securities and Exchange Commission' },
  { what: 'Ships', who: 'Open Waters and Fintraffic, from what ships report' },
  { what: 'Aircraft', who: 'adsb.lol, adsb.fi and airplanes.live, run by volunteers' },
  { what: 'Ships through chokepoints', who: 'IMF PortWatch' },
  { what: 'Prices', who: 'US Energy Information Administration, World Bank, European Commission, US Department of Agriculture and others' },
  { what: 'News', who: 'GDELT, trade publishers whose feeds allow it, and government agencies' },
  { what: 'Storms, earthquakes and warnings to ships', who: 'NOAA, US Geological Survey, GDACS and the US National Geospatial-Intelligence Agency' },
];

/**
 * The desktop app. Nothing here may run ahead of the app: while
 * src/config/terminal.ts lists no release, the page says so in its first line
 * and offers no file. "Before you open it" describes what Apple and Microsoft
 * show for an app nobody has paid to sign, so nobody is surprised by it.
 */
export default function DownloadPage() {
  const product = productById('terminal');
  if (!terminalEnabled || !product) notFound();
  const out = terminal.releases.length > 0;

  return (
    <>
      <section aria-labelledby="download-title" className="on-hull bg-hull py-12 text-surface sm:py-16 print:bg-surface print:text-fg">
        <Container>
          <h1 id="download-title" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-display">
            {terminal.name}
            <StatusTag product={product} dark large />
          </h1>
          <p className="mt-5 max-w-[56ch] text-subhead text-hull-text print:text-muted">
            {out
              ? 'Supply chain disruptions, prices, news and your own companies in one window, on your own computer. Free, with no account.'
              : 'This app is being tested and is not out yet. It will put supply chain disruptions, prices, news and your own companies in one window, on your own computer. It will be free, with no account.'}
          </p>
          <div className="mt-8 flex flex-wrap items-start gap-3 text-fg print:hidden">
            {out ? (
              terminal.releases.map((release) => (
                <ExternalActionLink key={release.platform} href={release.url} variant="hull">
                  {release.platform}, {release.size}
                </ExternalActionLink>
              ))
            ) : (
              <UnavailableAction>
                <span className="text-hull-text">Not out yet</span>
              </UnavailableAction>
            )}
          </div>
          {/* A picture of the app itself, taken with live data off, so every word and
              figure in it is from its copy of the register or IMF PortWatch. */}
          <figure className="mt-10">
            <Image
              src="/terminal/event-page.webp"
              width={1500}
              height={950}
              sizes="(min-width: 1280px) 1184px, 100vw"
              alt="The app showing the page for the Strait of Hormuz: what happened, how many of the companies covered are exposed and which, with the reason and source for each, a small map of the strait, and buttons to check a portfolio and to ask Claude."
              className="h-auto w-full border border-hull-text"
              priority
            />
            <figcaption className="mt-3 text-meta text-hull-text print:text-muted">
              The page for one disruption, in a test version with live data off. Entries last checked 21 December 2026.
            </figcaption>
          </figure>
        </Container>
      </section>

      <DocPage
        contents={[
          { id: 'does', label: 'What it does' },
          { id: 'sources', label: 'Where the data comes from' },
          { id: 'private', label: 'What stays with you' },
          { id: 'ratings', label: 'What the ratings mean' },
          { id: 'opening', label: 'Opening it the first time' },
        ]}
      >
        <DocSection
          id="does"
          title="What it does"
          footer={portfolioEnabled ? <TextLink href="/portfolio">Check your companies on this site now</TextLink> : undefined}
        >
          <dl>
            {DOES.map((item) => (
              <div key={item.term} className="mt-4 first:mt-0">
                <dt className="font-semibold text-fg">{item.term}</dt>
                <dd className="mt-1 text-muted">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </DocSection>

        <DocSection id="sources" title="Where the data comes from">
          <p>
            Your computer asks each source directly while the app is open. We use a source only where its
            own terms allow it. Some, such as worldwide ship positions, are free for personal use and not
            for a business, so the app asks how you will use it and leaves those out for work.
          </p>
          <dl className="border-t border-rule">
            {SOURCES.map((source) => (
              <div key={source.what} className="grid gap-x-6 border-b border-hairline py-2.5 sm:grid-cols-[15rem_minmax(0,1fr)]">
                <dt className="text-fg">{source.what}</dt>
                <dd className="text-muted">{source.who}</dd>
              </div>
            ))}
          </dl>
          <p>The app lists every source it uses, with a link to its terms.</p>
        </DocSection>

        <DocSection id="private" title="What stays with you">
          <p>
            There is no account and no tracking. Your portfolio, your settings and any keys you add are
            kept on your computer. We receive none of it. The sources you use see a request from your
            computer, as they would if you opened their websites. The SEC asks every program that reads
            its filings for a contact email, so the app asks you for one before it reads them.
          </p>
          <p>
            If you use Claude, your question and the data needed to answer it go to Anthropic. Your
            portfolio is included only if you turn that on.
          </p>
        </DocSection>

        <DocSection id="ratings" title="What the ratings mean">
          <p>
            Each company gets two ratings from 0 to 100: how exposed it is to one disruption, and how exposed
            it is to trade in general. They are estimates. They do not say whether a disruption is good or bad
            for a company, or what its share price will do. The app makes no predictions and gives no advice
            to buy or sell. It shows who is exposed, how and from which source, and leaves the conclusions to
            you.
          </p>
          <p>
            We checked the event rating against four past shocks. It ranked the companies that were named as
            disrupted higher than an industry guess did. Only twelve times was a company named, and we wrote
            the rating’s tables knowing how those shocks went, so it is a small check and an easy one. The
            app shows it beside the method.
          </p>
        </DocSection>

        <DocSection id="opening" title="Opening it the first time">
          <p>
            Apple and Microsoft charge developers to have an app checked and signed. {out ? 'This' : 'The first'} version
            has not been, so both will warn you. Only go on if you downloaded the app from this page.
          </p>
          <p>
            <strong className="font-medium text-fg">On a Mac,</strong> the first try is refused. Open System
            Settings, then Privacy &amp; Security, scroll down and press Open Anyway.{' '}
            <ExternalLink href="https://support.apple.com/en-us/102445">Apple explains the warning</ExternalLink>.
          </p>
          <p>
            <strong className="font-medium text-fg">On Windows,</strong> a blue box says Windows protected your
            PC. Press More info, then Run anyway.
          </p>
          <p>
            A school or work computer may not allow it at all. Ask whoever looks after it, and do not try
            to get around it.
          </p>
          {out ? (
            <>
              <p>To check that your file is the one we made, compare its SHA-256 with this list.</p>
              <dl className="text-meta">
                {terminal.releases.map((release) => (
                  <div key={release.platform} className="mt-2">
                    <dt className="text-fg">{release.platform}</dt>
                    <dd className="break-all font-mono text-muted">{release.sha256}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <>
              <p>The newsletter will say when it is ready.</p>
              <SubscribeAction campaign="download" />
            </>
          )}
        </DocSection>
      </DocPage>
    </>
  );
}
