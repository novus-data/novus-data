import type { Metadata } from 'next';
import Link from 'next/link';

import { ActionLink } from '@/components/action';
import { Band } from '@/components/band';
import { Container } from '@/components/container';
import { CompanySearch } from '@/components/company-search';
import { HeroChart } from '@/components/home/hero-chart';
import { ProductTabs, type ProductTab } from '@/components/home/product-tabs';
import { TraceStory } from '@/components/home/trace-story';
import { JsonLd } from '@/components/json-ld';
import { TideGauges } from '@/components/mancale/tide-gauges';
import { ArticleShelf, NewsletterShelf } from '@/components/newsletter-shelf';
import { RadarPreview } from '@/components/radar/radar-preview';
import { SeverityMeter } from '@/components/severity-legend';
import { SignInPanel } from '@/components/sign-in-panel';
import { StatusBadge } from '@/components/status-badge';
import { SubscribeAction } from '@/components/subscribe-action';
import { ExternalLink, HullLink, TextLink } from '@/components/text-link';
import { articlesEnabled, mancaleEnabled, radarBetaEnabled } from '@/config/launch';
import { PRODUCT_STATUS_LABELS, productById } from '@/config/products';
import { authorById, publication } from '@/config/publication';
import { chartPoint } from '@/lib/chart';
import type { IssueSummary } from '@/lib/content';
import { listArticles, listIssues } from '@/lib/content';
import type { DisruptionSummary, EntityExposure, Exposure } from '@/lib/disruptions';
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_NOTES,
  SEVERITY_LABELS,
  SEVERITY_RANK,
  STATUS_LABELS,
  buildExposureMatrix,
  listDisruptions,
  mostPressingFirst,
  worstAsOf,
} from '@/lib/disruptions';
import { absoluteUrl, accountsConfigured, env } from '@/lib/env';
import { filingRows, isSecUrl, type FilingRow } from '@/lib/filings';
import { formatShortDate } from '@/lib/format';
import { getMancale } from '@/lib/indicators';
import type { MancaleIndex } from '@/lib/indicators/types';
import { CHOKEPOINTS } from '@/lib/live/nodes';
import { placeMarkers, type PlaceMarker } from '@/lib/place-markers';
import { photoForPost } from '@/lib/related';
import { metaDescription } from '@/lib/seo';
import { publicationJsonLd } from '@/lib/structured-data';
import { deliveryLine } from '@/lib/subscribe';

export const metadata: Metadata = {
  // The words a reader searches for, after the name. The page itself opens on
  // its own headline; this is the line a search result shows.
  title: { absolute: publication.homeTitle },
  description: publication.description,
  alternates: { canonical: absoluteUrl('/') },
};

/**
 * The company's front door. It opens on the world chart, follows one real
 * disruption from the water to the document that proves it, shows the ship
 * traffic, then each product, the newsletter and the people behind it.
 *
 * Nothing on it is written by hand per issue or per entry. The story, the
 * markers, the lists and the dates all come from the register, the archive and
 * the index at build time, and a band with nothing real in it does not render.
 */
export default async function HomePage() {
  const [disruptions, briefings, matrix, articles] = await Promise.all([
    listDisruptions(),
    listIssues(),
    buildExposureMatrix(),
    articlesEnabled ? listArticles() : Promise.resolve([]),
  ]);

  const open = disruptions.filter((entry) => entry.status !== 'resolved').sort(mostPressingFirst);
  const places = placeMarkers(CHOKEPOINTS, open, []);
  const trace = traceFrom(open, places);
  // The promise is "which companies", so this page lists companies. The chart
  // and /entities keep the industries as well.
  const companies = matrix.rows.filter((row) => row.entity.kind === 'company');
  const filings = filingRows(open);
  // Ship traffic, scored at build time from the weekly data `/mancale` prints.
  const mancale = mancaleEnabled ? await getMancale() : null;

  const issues = briefings.slice(0, 4);
  const issuePhoto = issues[0] ? await photoForPost(issues[0]) : null;

  return (
    <>
      <JsonLd data={publicationJsonLd()} />

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-words">
          <h1 id="hero-title" className="text-display">
            {publication.openingLine}
          </h1>
          <p className="mt-6 max-w-[46ch] text-subhead text-muted">
            {publication.openingBody}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <SubscribeAction campaign="home-top" />
            {radarBetaEnabled ? (
              <ActionLink href="/radar/beta-4" variant="secondary" className="w-full sm:w-auto">
                Open Radar Beta 4
              </ActionLink>
            ) : (
              <ActionLink href="/disruptions" variant="secondary" className="w-full sm:w-auto">
                Open the register
              </ActionLink>
            )}
          </div>
          <p className="hero-key">
            <span>
              <span className="chart-key-dot" data-open aria-hidden="true" /> An open disruption
            </span>
            <span>
              <span className="chart-key-dot" aria-hidden="true" /> Watched, none open
            </span>
          </p>
        </div>
        <HeroChart places={places} />
      </section>

      <Latest lead={open[0] ?? null} issue={briefings[0] ?? null} mancale={mancale} />

      {trace ? (
        <Band
          id="trace"
          tone="white"
          title="From a strait to a company, one step at a time"
          lede="This is a real entry from our register. Every company on this site is traced the same way."
        >
          <TraceStory
            point={chartPoint([trace.place.lon, trace.place.lat])}
            place={trace.place.label}
            names={trace.shown.map((exposure) => exposure.entity.name)}
            chosen={trace.chosenIndex}
            proof={{
              publisher: trace.chosen.sources[0].publisher,
              date: formatShortDate(trace.chosen.asOf),
            }}
            steps={traceSteps(trace)}
          />
        </Band>
      ) : null}

      {mancale ? (
        <Band
          id="ship-traffic"
          title={`Ship traffic at ${mancale.chokepoints.length} straits and canals`}
          lede="The water shows how many ships passed in the week. The dashed line is normal."
          actions={<TextLink href="/mancale">How the Mancalë Index works</TextLink>}
        >
          <TideGauges index={mancale} />
        </Band>
      ) : null}

      <Band
        id="products"
        tone="white"
        title="What we make"
        lede="Tools and reading that follow a disruption to the companies it reaches. All of it is free to use."
        actions={<TextLink href="/products">See every product</TextLink>}
      >
        <ProductTabs tabs={productTabs({ open, places, companies, filings })} />
      </Band>

      {companies.length > 0 ? (
        <Band
          id="look-up"
          tone="hull"
          title="Look up a company"
          lede="Search a company, a ticker, an industry or a disruption, and see what reaches it."
        >
          <CompanySearch id="home-company-search" />
          <ul className="exposed" data-reveal="lines">
            {companies.slice(0, 6).map((row, index) => (
              <li key={row.entity.id} style={{ '--i': index } as React.CSSProperties}>
                <ExposedCompany row={row} />
              </li>
            ))}
          </ul>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[0.9375rem]">
            <HullLink href="/entities">Every company and industry</HullLink>
            <HullLink href="/exposure">The exposure chart</HullLink>
            <HullLink href="/about#method">How these assessments are made</HullLink>
          </p>
        </Band>
      ) : null}

      {issues.length > 0 ? (
        <Band
          id="newsletter"
          title={publication.newsletter.name}
          lede={`${publication.newsletter.description} ${deliveryLine}`}
          actions={<SubscribeAction campaign="home" />}
        >
          <NewsletterShelf issues={issues} photo={issuePhoto} />
          {articles.length > 0 ? <ArticleShelf posts={articles.slice(0, 3)} /> : null}
        </Band>
      ) : null}

      <CompanyBand />

      {accountsConfigured() ? (
        <Container className="mt-14 max-w-reading">
          <SignInPanel enabled />
        </Container>
      ) : null}

      <Band
        id="contact"
        title="Talk to us"
        lede="Tell us about a disruption we have missed, a claim that looks wrong, or what would save you time at work."
      >
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4 text-[1.0625rem]">
          {env.contactEmail ? (
            <a
              href={`mailto:${env.contactEmail}`}
              className="font-semibold text-link underline decoration-mark decoration-2 underline-offset-[0.3em] [overflow-wrap:anywhere] hover:text-mark"
            >
              {env.contactEmail}
            </a>
          ) : null}
          <TextLink href="/contact">Ways to reach us</TextLink>
          <TextLink href="/press">Press and brand</TextLink>
        </div>
      </Band>
    </>
  );
}

/**
 * Three things that changed most recently, each read from the data with its own
 * absolute date. Never "N days ago": the page is static, so a relative date
 * would freeze at build and understate its age (CLAUDE.md §6a).
 */
function Latest({
  lead,
  issue,
  mancale,
}: {
  lead: DisruptionSummary | null;
  issue: IssueSummary | null;
  mancale: MancaleIndex | null;
}) {
  const week = mancale ? formatShortDate(mancale.latestWeekStart) : null;
  const items = [
    lead
      ? {
          href: `/disruptions/${lead.id}`,
          label: 'Top of the register',
          title: lead.title,
          note: `Reviewed ${formatShortDate(lead.updatedAt) ?? 'date not recorded'}`,
        }
      : null,
    issue
      ? {
          href: `/briefings/${issue.slug}`,
          label: 'Latest briefing',
          title: issue.title,
          note: formatShortDate(issue.publishedAt),
        }
      : null,
    mancale && week
      ? {
          href: '/mancale',
          label: 'Mancalë Index',
          title: 'Ship traffic against the news',
          note: `Week of ${week}`,
        }
      : null,
  ].filter((item) => item !== null);
  if (items.length === 0) return null;

  return (
    <nav aria-label="Latest" className="on-hull bg-hull text-surface print:bg-surface print:text-fg">
      <Container className="latest">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="group block py-5">
            <span className="block text-meta text-hull-text print:text-muted">{item.label}</span>
            <span className="mt-1 block text-[1.0625rem] font-semibold leading-snug decoration-hull-text underline-offset-4 group-hover:underline">
              {item.title}
            </span>
            {item.note ? <span className="mt-1 block text-meta text-hull-text print:text-muted">{item.note}</span> : null}
          </Link>
        ))}
      </Container>
    </nav>
  );
}

// --- the story ---------------------------------------------------------------

interface Trace {
  entry: DisruptionSummary;
  place: PlaceMarker;
  shown: Exposure[];
  chosen: Exposure;
  chosenIndex: number;
}

/**
 * The entry the home page follows: the most pressing open one that has a place
 * on the chart and a company whose own SEC filing is the evidence, and within it
 * the newest such filing. Null when the register has no such entry, and then the
 * band does not render.
 */
function traceFrom(open: DisruptionSummary[], places: PlaceMarker[]): Trace | null {
  for (const entry of open) {
    const place = places.find((candidate) => entry.places.includes(candidate.id));
    if (!place) continue;
    const companies = entry.exposures
      .filter((exposure) => exposure.entity.kind === 'company')
      .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
    const shown = companies.slice(0, 6);
    const chosen = shown
      .filter((exposure) => exposure.confidence === 'reported' && isSecUrl(exposure.sources[0].url))
      .sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
    if (!chosen) continue;
    return { entry, place, shown, chosen, chosenIndex: shown.indexOf(chosen) };
  }
  return null;
}

function traceSteps({ entry, place, shown, chosen }: Trace) {
  const reached = entry.exposures.filter((exposure) => exposure.entity.kind === 'company').length;
  const source = chosen.sources[0];
  const reviewed = formatShortDate(entry.updatedAt);

  return [
    <div key="place">
      <h3 className="trace-title">What is happening, and where</h3>
      <p className="font-semibold">{entry.title}</p>
      <p>{metaDescription(entry.summary, 240)}</p>
      <p className="flex flex-wrap items-center gap-3 text-meta text-muted">
        <StatusBadge status={entry.status} />
        {reviewed ? <span>Reviewed {reviewed}</span> : null}
      </p>
    </div>,
    <div key="who">
      <h3 className="trace-title">Which companies it reaches</h3>
      <p>
        {reached > shown.length
          ? `Our register names ${reached} companies for ${place.label}. These carry the highest severity.`
          : `These are the companies our register names for ${place.label}.`}
      </p>
      <ul className="border-t border-hairline">
        {shown.map(({ entity, severity }) => (
          <li key={entity.id} className="flex items-center justify-between gap-3 border-b border-hairline py-2">
            <TextLink href={`/entities/${entity.id}`}>{entity.name}</TextLink>
            <span className="flex shrink-0 items-center gap-2 text-meta text-muted">
              <SeverityMeter severity={severity} />
              {SEVERITY_LABELS[severity]}
            </span>
          </li>
        ))}
      </ul>
    </div>,
    <div key="how">
      <h3 className="trace-title">How it gets to {chosen.entity.name}</h3>
      <p>{metaDescription(chosen.mechanism, 340)}</p>
      <p className="text-meta text-muted">
        Severity: {SEVERITY_LABELS[chosen.severity].toLowerCase()}. Confidence:{' '}
        {CONFIDENCE_LABELS[chosen.confidence].toLowerCase()}. {CONFIDENCE_NOTES[chosen.confidence]}
      </p>
    </div>,
    <div key="proof">
      <h3 className="trace-title">Where it says so</h3>
      <p>
        <ExternalLink href={source.url}>{source.title}</ExternalLink>, {source.publisher}.
        {formatShortDate(chosen.asOf) ? ` We assessed it as of ${formatShortDate(chosen.asOf)}.` : ''}
      </p>
      <p>A claim with no source, no date or no explanation of how it gets there does not go on the site.</p>
      <p>
        <ActionLink href={`/disruptions/${entry.id}`} variant="secondary">
          Read the whole entry
        </ActionLink>
      </p>
    </div>,
  ];
}

// --- the products ------------------------------------------------------------

function productTabs({
  open,
  places,
  companies,
  filings,
}: {
  open: DisruptionSummary[];
  places: PlaceMarker[];
  companies: EntityExposure[];
  filings: FilingRow[];
}): ProductTab[] {
  const previews: Record<string, React.ReactNode> = {
    'trade-radar': <RadarPreview places={places} />,
    register: open.length > 0 ? <RegisterPreview entries={open.slice(0, 5)} /> : null,
    companies: companies[0] ? <CompanyPreview row={companies[0]} entries={open} /> : null,
    filings: filings.length > 0 ? <FilingsPreview rows={onePerCompany(filings).slice(0, 4)} /> : null,
    data: open.length > 0 ? <DataPreview entries={open.slice(0, 4)} /> : null,
  };

  return ['trade-radar', 'register', 'companies', 'filings', 'data'].flatMap((id) => {
    const product = productById(id);
    if (!product || !previews[id]) return [];
    return [
      {
        id,
        name: product.name,
        short: product.short,
        tag: product.status === 'beta' ? PRODUCT_STATUS_LABELS.beta : undefined,
        panel: (
          <div>
            {previews[id]}
            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
              <p className="max-w-[58ch] text-muted">{product.description}</p>
              <ActionLink href={product.href} variant="secondary" className="shrink-0">
                {product.action}
              </ActionLink>
            </div>
          </div>
        ),
      },
    ];
  });
}

/** One row per company, keeping the newest assessment of each. */
function onePerCompany(rows: FilingRow[]): FilingRow[] {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.entityId) && seen.add(row.entityId));
}

function RegisterPreview({ entries }: { entries: DisruptionSummary[] }) {
  return (
    <ul className="preview px-5 py-2 sm:px-7">
      {entries.map((entry) => (
        <li key={entry.id} className="grid gap-x-5 gap-y-1 border-b border-hairline py-3.5 last:border-b-0 sm:grid-cols-[7rem_1fr_auto] sm:items-baseline">
          <span>
            <StatusBadge status={entry.status} />
          </span>
          <TextLink href={`/disruptions/${entry.id}`}>{entry.title}</TextLink>
          <span className="text-meta text-muted">Reviewed {formatShortDate(entry.updatedAt)}</span>
        </li>
      ))}
    </ul>
  );
}

function CompanyPreview({ row, entries }: { row: EntityExposure; entries: DisruptionSummary[] }) {
  const claims = entries
    .flatMap((entry) => {
      const exposure = row.byDisruption.get(entry.id);
      return exposure ? [{ entry, exposure }] : [];
    })
    .sort((a, b) => SEVERITY_RANK[b.exposure.severity] - SEVERITY_RANK[a.exposure.severity])
    .slice(0, 3);

  return (
    <div className="preview px-5 py-5 sm:px-7 sm:py-6">
      <p className="font-display text-heading">
        <Link href={`/entities/${row.entity.id}`} className="hover:text-mark">
          {row.entity.name}
        </Link>
      </p>
      <p className="mt-1 text-meta text-muted">
        {row.entity.ticker ? `${row.entity.ticker}, ` : ''}
        {row.entity.sector}
      </p>
      <ul className="mt-4">
        {claims.map(({ entry, exposure }) => (
          <li key={entry.id} className="border-t border-hairline py-3.5">
            <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <span className="font-semibold">{entry.title}</span>
              <span className="flex items-center gap-2 text-meta text-muted">
                <SeverityMeter severity={exposure.severity} />
                {SEVERITY_LABELS[exposure.severity]}
              </span>
            </p>
            <p className="mt-1 text-[0.9375rem] text-muted">{metaDescription(exposure.mechanism, 170)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FilingsPreview({ rows }: { rows: FilingRow[] }) {
  return (
    <ul className="preview px-5 py-2 sm:px-7">
      {rows.map((row) => (
        <li key={row.key} className="border-b border-hairline py-3.5 last:border-b-0">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="font-semibold">{row.name}</span>
            <span className="text-meta">
              <ExternalLink href={row.filings[0].url}>{row.filings[0].title}</ExternalLink>
            </span>
          </p>
          <p className="mt-1 text-[0.9375rem] text-muted">{metaDescription(row.mechanism, 150)}</p>
        </li>
      ))}
    </ul>
  );
}

/** The first rows of /register.csv, with the column names the file uses. */
function DataPreview({ entries }: { entries: DisruptionSummary[] }) {
  return (
    <div className="preview overflow-x-auto" tabIndex={0} role="region" aria-label="A sample of register.csv">
      <table className="w-full min-w-[34rem] text-left text-[0.9375rem]">
        <caption className="sr-only">The first rows of the register as a spreadsheet</caption>
        <thead>
          <tr className="border-b border-rule bg-surface-2">
            {['disruption_title', 'status', 'started_at', 'reviewed_at'].map((column) => (
              <th key={column} scope="col" className="px-4 py-2.5 font-mono text-[0.8125rem] font-normal text-muted">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-b border-hairline last:border-b-0">
              <td className="px-4 py-3">{entry.title}</td>
              <td className="px-4 py-3">{STATUS_LABELS[entry.status]}</td>
              <td className="whitespace-nowrap px-4 py-3">{entry.startedAt}</td>
              <td className="whitespace-nowrap px-4 py-3">{entry.updatedAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExposedCompany({ row }: { row: EntityExposure }) {
  const asOf = worstAsOf([...row.byDisruption.values()]);
  const date = asOf ? formatShortDate(asOf) : null;

  return (
    <Link href={`/entities/${row.entity.id}`} className="group block py-4">
      <span className="block text-[1.0625rem] font-semibold leading-snug decoration-hull-text underline-offset-4 group-hover:underline">
        {row.entity.name}
      </span>
      <span className="mt-1 block text-meta text-hull-text print:text-muted">
        {row.entity.sector}. {SEVERITY_LABELS[row.worstSeverity]} severity{date ? ` as of ${date}` : ''}.
        {row.count > 1 ? ` ${row.count} disruptions.` : ''}
      </span>
    </Link>
  );
}

// --- the company -------------------------------------------------------------

/** What an assessment must carry, in the words /about#method uses. */
const STANDARD = [
  { term: 'How it gets there', detail: 'The sentence that explains the route from the problem to the company.' },
  { term: 'How sure we are', detail: 'Reported, inferred or estimated, and each one is marked.' },
  { term: 'The date', detail: 'When the assessment was last true.' },
  { term: 'A source you can open', detail: 'A filing, a notice or a report, linked.' },
];

function CompanyBand() {
  const story = publication.founderStory;
  const author = authorById(story?.authorId);

  return (
    <Band id="company" tone="white" title="Who we are" actions={<TextLink href="/about">About Novus Data</TextLink>}>
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div>
          {story && author ? (
            <>
              <h3 className="text-heading">Why we started it</h3>
              {/* The approved words, in order and uncut (publication.founderStory). */}
              {story.paragraphs.slice(0, 2).map((paragraph) => (
                <p key={paragraph} className="mt-4 text-subhead">
                  {paragraph}
                </p>
              ))}
              <p className="mt-4 text-muted">{author.name}, co-founder</p>
              <p className="mt-4">
                <TextLink href="/about#story">Read the rest</TextLink>
              </p>
            </>
          ) : (
            <p className="text-subhead">{publication.mission}</p>
          )}
        </div>
        <div>
          <h3 className="text-heading">What every claim must carry</h3>
          <dl className="mt-4 border-t-2 border-fg" data-reveal="lines">
            {STANDARD.map((item, index) => (
              <div
                key={item.term}
                className="grid gap-x-6 gap-y-1 border-b border-hairline py-4 sm:grid-cols-[11rem_1fr]"
                style={{ '--i': index } as React.CSSProperties}
              >
                <dt className="font-semibold">{item.term}</dt>
                <dd className="text-muted">{item.detail}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4">
            <TextLink href="/about#method">The full standard</TextLink>
          </p>
        </div>
      </div>
    </Band>
  );
}
