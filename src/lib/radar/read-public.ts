/**
 * The site's side of the Trade Radar: read the public snapshot the radar
 * uploaded to Vercel Blob (scripts/radar/publish.ts). Server-only.
 *
 * The address comes from RADAR_SNAPSHOT_URL, a server-only setting (§11). It
 * is accepted only if it is https on Vercel Blob's public host, so a typo can
 * never make the site fetch and republish some other page.
 *
 * A missing setting, a failed fetch or a file in the wrong shape all read as
 * "unavailable" with a reason in plain words. There is no last-known copy.
 */

import { isPublicSnapshot, type PublicSnapshot } from './public';

export type PublicRead =
  | { status: 'ok'; snapshot: PublicSnapshot }
  | { status: 'unavailable'; reason: string };

const BLOB_HOST = /\.public\.blob\.vercel-storage\.com$/;

/** The configured address, or null when unset or not a Vercel Blob public URL. */
export function radarSnapshotUrl(value = process.env.RADAR_SNAPSHOT_URL): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || !BLOB_HOST.test(url.hostname) || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function readPublicRadar(fetcher: typeof fetch = fetch): Promise<PublicRead> {
  const url = radarSnapshotUrl();
  if (!url) return { status: 'unavailable', reason: 'The radar’s storage address is not set on this deployment.' };
  try {
    const res = await fetcher(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(10_000) } as RequestInit);
    if (!res.ok) return { status: 'unavailable', reason: `The radar’s file could not be read (HTTP ${res.status}).` };
    const body: unknown = await res.json();
    if (!isPublicSnapshot(body)) return { status: 'unavailable', reason: 'The radar’s file is not in the expected format.' };
    return { status: 'ok', snapshot: body };
  } catch {
    return { status: 'unavailable', reason: 'The radar’s file could not be reached.' };
  }
}
