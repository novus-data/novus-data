/**
 * Builds the Trade Radar's data from the register, the tracked places and the
 * Mancalë Index, at build time. Server only: it reads through the register's
 * public API. Components take their types from ./types.
 */
import { signed } from '@/components/mancale/mancale-charts';
import { newsLine } from '@/components/mancale/tide-gauges';
import { articlesEnabled, mancaleEnabled } from '@/config/launch';
import { chartPoint } from '@/lib/chart';
import { listArticles, listIssues, postPath } from '@/lib/content';
import { SEVERITY_RANK, isStale, listDisruptions, mostPressingFirst } from '@/lib/disruptions';
import type { Source } from '@/lib/disruptions';
import { formatShortDate } from '@/lib/format';
import { getMancale } from '@/lib/indicators';
import { nodeForMancaleId } from '@/lib/indicators/mancale-places';
import { ALL_NODES } from '@/lib/live/nodes';
import { placeMarkers } from '@/lib/place-markers';

import type { RadarEntry, RadarPlace, RadarSource } from './types';

export * from './types';

const POSTS_PER_PLACE = 4;
const NOT_RECORDED = 'date not recorded';

function source({ title, url, publisher }: Source): RadarSource {
  return { title, url, publisher };
}

export async function getRadar(): Promise<{ entries: RadarEntry[]; places: RadarPlace[] }> {
  const open = (await listDisruptions())
    .filter((entry) => entry.status !== 'resolved')
    .sort(mostPressingFirst);
  // A post reaches a place only through a tag its writer chose, never by matching
  // the text (CLAUDE.md §6a). Articles only while the section is on, so the
  // Radar never links to a page that 404s.
  const [briefings, articles] = await Promise.all([
    listIssues(),
    articlesEnabled ? listArticles() : Promise.resolve([]),
  ]);
  const mancale = mancaleEnabled ? await getMancale() : null;
  const week = mancale ? formatShortDate(mancale.latestWeekStart) : null;

  const traffic = new Map<string, NonNullable<RadarPlace['traffic']>>();
  for (const point of mancale?.chokepoints ?? []) {
    const node = nodeForMancaleId(point.id);
    if (!node || !week) continue;
    traffic.set(node, {
      line: `${signed(point.latest.flowVsBaselinePct)}% against normal`,
      news: newsLine(point),
      week,
      stale: mancale?.staleAtBuild ?? false,
      note: point.note,
      href: `/mancale/${point.id}`,
    });
  }

  const places = placeMarkers(ALL_NODES, open, [...briefings, ...articles])
    .filter((place) => {
      const kind = ALL_NODES.find((node) => node.id === place.id)?.kind;
      return kind === 'chokepoint' || place.entries.length > 0;
    })
    .map((place): RadarPlace => {
      const [x, y] = chartPoint([place.lon, place.lat]);
      return {
        id: place.id,
        name: place.name,
        label: place.label,
        kind: ALL_NODES.find((node) => node.id === place.id)!.kind,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        traffic: traffic.get(place.id) ?? null,
        posts: place.posts.slice(0, POSTS_PER_PLACE).map((post) => ({
          title: post.title,
          href: postPath(post),
          date: formatShortDate(post.publishedAt),
        })),
      };
    });
  const charted = new Set(places.map((place) => place.id));

  const entries = open.map(
    (entry): RadarEntry => ({
      id: entry.id,
      title: entry.title,
      status: entry.status,
      category: entry.category,
      summary: entry.summary,
      reviewed: formatShortDate(entry.updatedAt) ?? NOT_RECORDED,
      stale: isStale(entry.updatedAt),
      places: entry.places.filter((place) => charted.has(place)),
      sources: entry.sources.map(source),
      assessments: [...entry.exposures]
        .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
        .map(({ entity, severity, confidence, mechanism, asOf, sources }) => ({
          entity,
          severity,
          confidence,
          mechanism,
          asOf: formatShortDate(asOf) ?? NOT_RECORDED,
          sources: sources.map(source),
        })),
    }),
  );

  return { entries, places };
}
