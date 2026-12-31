import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { PortfolioCheck, type PortfolioEntry, type PortfolioName } from '@/components/portfolio/portfolio-check';
import { TextLink } from '@/components/text-link';
import { portfolioEnabled, terminalEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { terminal } from '@/config/terminal';
import { listDisruptions, listEntities, mostPressingFirst } from '@/lib/disruptions';
import { formatShortDate } from '@/lib/format';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'My portfolio',
  description: 'List the companies you own or follow and see which open supply chain disruptions reach them, and how we know.',
  path: '/portfolio',
});

/**
 * A reader's own list against the register. Everything it can say is already on
 * the site: this page sends the register's open assessments down with it, and
 * the matching happens in the browser, so the list never leaves the device.
 * There is no blended score (CLAUDE.md §6c rule 1): each assessment keeps its
 * own severity, confidence and date.
 */
export default async function PortfolioPage() {
  if (!portfolioEnabled) notFound();
  const [entities, disruptions] = await Promise.all([listEntities(), listDisruptions()]);
  const open = disruptions.filter((entry) => entry.status !== 'resolved').sort(mostPressingFirst);

  const names: PortfolioName[] = entities
    .map(({ entity }) => ({
      id: entity.id,
      name: entity.name,
      ticker: entity.ticker,
      detail: entity.kind === 'sector' ? 'Industry' : entity.sector,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const entries: PortfolioEntry[] = open.map((entry) => ({
    id: entry.id,
    title: entry.title,
    reaches: entry.exposures.map((exposure) => ({
      id: exposure.entity.id,
      severity: exposure.severity,
      confidence: exposure.confidence,
      mechanism: exposure.mechanism,
      asOf: formatShortDate(exposure.asOf) ?? exposure.asOf,
      publisher: exposure.sources[0].publisher,
      url: exposure.sources[0].url,
    })),
  }));

  return (
    <>
      <PageHeader
        title="My portfolio"
        lede="List the companies you own or follow. This page shows which open disruptions in our register reach them, how, and the document behind each one. What that means for a company is for you to judge."
      />
      <div className="band band-white !pt-8">
        <Container>
          <noscript>
            <p className="max-w-reading">
              This page needs JavaScript, because your list is kept in your browser and compared there.{' '}
              <TextLink href="/entities">Every company in the register is listed here</TextLink>.
            </p>
          </noscript>
          <Suspense fallback={null}>
            <PortfolioCheck names={names} entries={entries} />
          </Suspense>
          <div className="mt-12 max-w-reading border-t border-rule pt-5 text-meta text-muted">
            <p>
              A company we have not assessed is shown as not assessed. That is not the same as safe: the
              register covers the names we have found a source for, and no others.{' '}
              <TextLink href="/about#method">How assessments are made</TextLink>
            </p>
            {terminalEnabled ? (
              <p className="mt-3">
                Index funds, and a rating of how exposed each company is, are part of{' '}
                <TextLink href="/download">{terminal.name}</TextLink>, our desktop app
                {terminal.releases.length > 0 ? '' : ', which is not out yet'}.
              </p>
            ) : null}
            <p className="mt-3">{publication.disclaimer}</p>
          </div>
        </Container>
      </div>
    </>
  );
}
