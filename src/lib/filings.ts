/**
 * Register assessments that rest on a company's own SEC filing.
 *
 * Derived, not stored: a company appears here only because a named editor put
 * the assessment in the register, with its mechanism, date and source. Nothing
 * is read from EDGAR at build time, and `npm run filing-watch` leads never
 * reach this page until a person has turned one into an assessment.
 */
import type { DisruptionSummary } from '@/lib/disruptions/types';

export interface FilingLink {
  title: string;
  url: string;
}

export interface FilingRow {
  /** Unique per company and disruption. */
  key: string;
  entityId: string;
  name: string;
  ticker: string | null;
  sector: string;
  disruptionId: string;
  disruption: string;
  mechanism: string;
  /** True when part of the assessment is our reading. The mechanism says which part. */
  inferred: boolean;
  asOf: string;
  filings: FilingLink[];
}

/** An sec.gov address, checked on the host so a look-alike cannot pass. */
export function isSecUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && (hostname === 'sec.gov' || hostname.endsWith('.sec.gov'));
  } catch {
    return false;
  }
}

/** Newest assessment first, then by name. Resolved disruptions are left out. */
export function filingRows(disruptions: DisruptionSummary[]): FilingRow[] {
  return disruptions
    .filter((disruption) => disruption.status !== 'resolved')
    .flatMap((disruption) =>
      disruption.exposures.flatMap((exposure): FilingRow[] => {
        const filings = exposure.sources.filter((source) => isSecUrl(source.url));
        if (exposure.entity.kind !== 'company' || filings.length === 0) return [];
        return [
          {
            key: `${disruption.id}/${exposure.entity.id}`,
            entityId: exposure.entity.id,
            name: exposure.entity.name,
            ticker: exposure.entity.ticker,
            sector: exposure.entity.sector,
            disruptionId: disruption.id,
            disruption: disruption.title,
            mechanism: exposure.mechanism,
            inferred: exposure.confidence !== 'reported',
            asOf: exposure.asOf,
            filings: filings.map(({ title, url }) => ({ title, url })),
          },
        ];
      }),
    )
    .sort((a, b) => b.asOf.localeCompare(a.asOf) || a.name.localeCompare(b.name));
}

/** Every word must appear somewhere in the row; an empty search matches all. */
export function matchFilings(rows: FilingRow[], query: string, disruptionId = ''): FilingRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (disruptionId && row.disruptionId !== disruptionId) return false;
    const text = [row.name, row.ticker, row.sector, row.disruption, row.mechanism].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
