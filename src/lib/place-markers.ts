/**
 * What the site has published about each tracked place: its open register
 * entries and the posts whose writers tagged it. The home page chart and the
 * Trade Radar both read this, so a place says the same thing on both.
 *
 * Pure: it takes the entries and posts it is given and reads no files. A post
 * reaches a place only through a tag its writer chose (src/lib/places.ts), never
 * by matching its text.
 */
import type { IssueSummary } from '@/lib/content/types';
import type { DisruptionSummary } from '@/lib/disruptions/types';
import { toDate } from '@/lib/format';
import type { TradeNode } from '@/lib/live/types';
import { placesForTags } from '@/lib/places';

export interface PlaceMarker {
  id: string;
  /** Short name for a chart label. */
  label: string;
  /** Full name. */
  name: string;
  lat: number;
  lon: number;
  /** Every open entry naming this place, in the order they were given. */
  entries: DisruptionSummary[];
  /** Posts tagged with this place, newest first. */
  posts: IssueSummary[];
}

const SHORT_NAMES: Record<string, string> = {
  suez: 'Suez',
  'bab-el-mandeb': 'Bab el-Mandeb',
  hormuz: 'Hormuz',
  'singapore-strait': 'Malacca',
  'taiwan-strait': 'Taiwan Strait',
  panama: 'Panama',
  bosphorus: 'Bosporus',
  gibraltar: 'Gibraltar',
  dover: 'Dover',
  'cape-of-good-hope': 'Cape of Good Hope',
  'la-long-beach': 'Los Angeles',
};

/** Newest first. A post whose date does not parse sorts last; no date is guessed for it. */
function byNewest(a: IssueSummary, b: IssueSummary): number {
  const at = toDate(a.publishedAt)?.getTime() ?? -Infinity;
  const bt = toDate(b.publishedAt)?.getTime() ?? -Infinity;
  return at === bt ? 0 : bt > at ? 1 : -1;
}

export function placeMarkers(
  nodes: readonly TradeNode[],
  disruptions: readonly DisruptionSummary[],
  posts: readonly IssueSummary[],
): PlaceMarker[] {
  const open = disruptions.filter((entry) => entry.status !== 'resolved');
  const tagged = posts.map((post) => ({ post, places: placesForTags(post.tags) }));

  return nodes.map((node) => ({
    id: node.id,
    label: SHORT_NAMES[node.id] ?? node.name,
    name: node.name,
    lat: node.lat,
    lon: node.lon,
    entries: open.filter((entry) => entry.places.includes(node.id)),
    posts: tagged
      .filter(({ places }) => places.includes(node.id))
      .map(({ post }) => post)
      .sort(byNewest),
  }));
}
