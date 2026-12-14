import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { ExternalLink, TextLink } from '@/components/text-link';
import { radarEnabled } from '@/config/launch';
import { absoluteUrl } from '@/lib/env';
import { formatCount, formatUtc } from '@/lib/live/display';
import type { PublicSnapshot } from '@/lib/radar/public';
import { readPublicRadar } from '@/lib/radar/read-public';

/**
 * /radar — the Trade Radar's status page, behind `radarEnabled`.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS PAGE IS
 *
 * A plain reading of the newest public snapshot the radar uploaded: when its
 * data is from, the flags it raised with their evidence, ship counts per
 * watched place, and the state of every feed. It draws no map and lists no
 * ships; the Trade Radar page itself does that from /radar/snapshot.json.
 *
 * It adds nothing to the file: every number is the radar's, every flag keeps
 * its caveats, and a place with no published source shows no count rather
 * than zero. "Data as of" is the newest time inside the data, never the time
 * the page was built.
 *
 * `revalidate` must be the literal 300 (Next 16 reads it statically).
 * ---------------------------------------------------------------------------
 */

export const revalidate = 300;
export const maxDuration = 30;

export const metadata: Metadata = {
  title: 'Trade Radar',
  description:
    'Ship counts at chokepoints and ports from free public AIS feeds, with flags where a count moves far from its own history. Every number shows its source and time.',
  alternates: { canonical: absoluteUrl('/radar') },
};

const STATUS_WORDS: Record<string, string> = {
  ok: 'Working',
  'no-key': 'Not set up',
  failed: 'Failed this run',
  off: 'Off',
};

function count(value: number | null): string {
  return value === null ? '—' : formatCount(value);
}

function Flags({ snapshot }: { snapshot: PublicSnapshot }) {
  const zoneName = new Map(snapshot.zones.map((z) => [z.id, z.name]));
  if (!snapshot.flags.length) {
    return (
      <p className="border-l-2 border-rule pl-3 text-[0.9375rem] text-muted">
        No flags in this snapshot.
        {snapshot.baselineBuilding.length
          ? ` ${snapshot.baselineBuilding.length} of ${snapshot.zones.length} places are still building the 14 days of history a flag needs.`
          : null}
      </p>
    );
  }
  return (
    <ul className="border-b border-hairline">
      {snapshot.flags.map((flag) => (
        <li key={flag.id} className="border-t border-hairline py-3">
          <span className="block text-[0.9375rem] font-semibold leading-snug text-fg">{flag.title}</span>
          <span className="mt-0.5 block text-[0.9375rem] text-muted">
            {flag.evidence.metric.charAt(0).toUpperCase() + flag.evidence.metric.slice(1)}: {formatCount(flag.evidence.observed)}
            {flag.evidence.baseline !== null ? ` against a usual ${formatCount(flag.evidence.baseline)}` : null}
            {flag.evidence.changePct !== null ? ` (${flag.evidence.changePct > 0 ? '+' : ''}${Math.round(flag.evidence.changePct)}%)` : null}
            {flag.evidence.baselineMethod ? `. ${flag.evidence.baselineMethod}` : null}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-meta text-muted">
            <span>{flag.level === 'warning' ? 'Warning' : 'Watch'}</span>
            {flag.zoneId ? <span>{zoneName.get(flag.zoneId) ?? flag.zoneId}</span> : null}
            <span>Heard {formatUtc(flag.detectedAt)}</span>
          </span>
          {flag.caveats.length ? (
            <ul className="mt-1 list-disc pl-5 text-meta text-muted">
              {flag.caveats.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Places({ snapshot }: { snapshot: PublicSnapshot }) {
  const stats = new Map(snapshot.zoneStats.map((s) => [s.zoneId, s]));
  return (
    <table className="mt-2 w-full border-collapse text-meta">
      <caption className="sr-only">Ships heard at each watched place in this snapshot.</caption>
      <thead>
        <tr className="border-b border-rule text-left text-muted">
          <th scope="col" className="py-2 pr-4 font-normal">Place</th>
          <th scope="col" className="py-2 pr-3 text-right font-normal">Ships heard</th>
          <th scope="col" className="py-2 pr-3 text-right font-normal">Moving</th>
          <th scope="col" className="py-2 text-right font-normal">Not moving</th>
        </tr>
      </thead>
      <tbody>
        {snapshot.zones.map((zone) => {
          const s = stats.get(zone.id);
          return (
            <tr key={zone.id} className="border-b border-hairline">
              <th scope="row" className="py-2.5 pr-4 text-left text-[0.9375rem] font-normal text-fg">
                {zone.name}
              </th>
              <td className="py-2.5 pr-3 text-right tabular-nums">{count(s?.shipsHeard ?? null)}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{count(s?.underway ?? null)}</td>
              <td className="py-2.5 text-right tabular-nums">{count(s?.stationary ?? null)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Sources({ snapshot }: { snapshot: PublicSnapshot }) {
  return (
    <ul className="border-b border-hairline">
      {snapshot.sources.map((s) => (
        <li key={s.id} className="border-t border-hairline py-3">
          <span className="block text-[0.9375rem] text-fg">
            <ExternalLink href={s.url}>{s.name}</ExternalLink>: {s.published ? (STATUS_WORDS[s.status] ?? s.status) : 'Not published'}
            {s.published && s.status === 'ok' ? `, ${formatCount(s.records)} positions` : null}
          </span>
          <span className="mt-0.5 block text-meta text-muted">
            {s.coverage}.{s.latestDataAt ? ` Newest data ${formatUtc(s.latestDataAt)}.` : null}
            {s.note ? ` ${s.note}` : null}
          </span>
          <span className="mt-0.5 block text-meta text-muted">{s.terms}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function RadarPage() {
  if (!radarEnabled) notFound();
  const read = await readPublicRadar();

  return (
    <>
      <PageHeader
        eyebrow="Live"
        title="Trade Radar"
        lede="Ships heard at chokepoints and ports on free public AIS feeds, and flags where a count moves far from this radar's own history. The radar uploads a new reading every few hours; every number shows when its source produced it."
      />
      <Container className="mt-5 pb-16">
        {read.status !== 'ok' ? (
          <p className="border-l-2 border-rule pl-3 text-[0.9375rem] text-muted">
            No reading to show. {read.reason}
          </p>
        ) : (
          <>
            <p className="text-[0.9375rem] text-fg">
              {read.snapshot.dataAsOf
                ? `Data as of ${formatUtc(read.snapshot.dataAsOf)}.`
                : 'No published feed returned data in this reading.'}{' '}
              <span className="text-muted">
                {formatCount(read.snapshot.ships.length)} ships in the file
                {read.snapshot.limits.shipsLeftOut ? `, ${formatCount(read.snapshot.limits.shipsLeftOut)} more left out to keep it small` : ''}.
              </span>
            </p>

            <h2 className="kicker mt-10 mb-2">Flags</h2>
            <Flags snapshot={read.snapshot} />

            <h2 className="kicker mt-10 mb-2">Watched places</h2>
            <p className="max-w-[64ch] text-meta text-muted">
              A dash means no published feed covers the place, not that no ship is there.
            </p>
            <Places snapshot={read.snapshot} />

            <h2 className="kicker mt-10 mb-2">Read before using</h2>
            <ul className="max-w-[64ch] list-disc pl-5 text-[0.9375rem] text-muted">
              {read.snapshot.caveats.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>

            <h2 className="kicker mt-10 mb-2">Feeds</h2>
            <Sources snapshot={read.snapshot} />

            {read.snapshot.attribution.length ? (
              <p className="mt-6 text-meta text-muted">{read.snapshot.attribution.join(' · ')}</p>
            ) : null}
            <p className="mt-6 text-meta">
              <TextLink href="/radar/snapshot.json" prefetch={false}>The same reading as a file</TextLink>
            </p>
          </>
        )}
      </Container>
    </>
  );
}
