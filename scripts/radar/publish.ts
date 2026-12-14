/**
 * Trade Radar — upload the PUBLIC snapshot to Vercel Blob, where the site
 * reads it. Used two ways:
 *
 *   npm run radar:publish-once   one refresh, keep its history, upload once
 *                                (the scheduled GitHub job runs this)
 *   npm run radar:run            the NUC: uploads every RADAR_PUBLISH_SECONDS
 *                                (3 hours by default) when a token is set
 *
 * ---------------------------------------------------------------------------
 * OFF UNLESS A TOKEN IS SET
 *
 * With RADAR_BLOB_TOKEN unset this writes the public file next to latest.json
 * (so it can be checked by eye) and uploads nothing. The token is read from
 * the environment only, passed straight to the Blob client, and never logged
 * or written anywhere.
 *
 * What goes into the file is decided in src/lib/radar/public.ts, not here.
 * ---------------------------------------------------------------------------
 */

import { rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { serializePublicSnapshot, toPublicSnapshot } from '@/lib/radar/public';
import type { RadarSnapshot } from '@/lib/radar/types';

import type { RadarConfig } from './store';

/** One fixed name, overwritten each time, so the site's address never changes. */
export const BLOB_PATHNAME = 'trade-radar/snapshot.json';

/** Browsers and Vercel's edge may keep the file this long; the site revalidates on its own schedule. */
const CACHE_SECONDS = 300;

export type BlobPut = (
  pathname: string,
  body: string,
  options: {
    access: 'public';
    addRandomSuffix: false;
    allowOverwrite: true;
    contentType: string;
    cacheControlMaxAge: number;
    token: string;
  },
) => Promise<{ url: string }>;

export interface PublishResult {
  status: 'not-configured' | 'uploaded';
  bytes: number;
  /** The public file's address, printed so it can be copied into RADAR_SNAPSHOT_URL. */
  url: string | null;
  localFile: string;
  ships: number;
  flags: number;
}

/** Loaded only when a token is set, so a run without one never pulls the client in (as with Supabase, §7). */
async function defaultPut(): Promise<BlobPut> {
  const { put } = await import('@vercel/blob');
  return (pathname, body, options) => put(pathname, body, options);
}

export async function publishSnapshot(
  snapshot: RadarSnapshot,
  config: Pick<RadarConfig, 'blobToken' | 'publishAlso' | 'dataDir'>,
  deps: { put?: BlobPut } = {},
): Promise<PublishResult> {
  const publicSnapshot = toPublicSnapshot(snapshot, { alsoPublish: config.publishAlso });
  const body = serializePublicSnapshot(publicSnapshot);
  const bytes = new TextEncoder().encode(body).length;

  const localFile = path.join(config.dataDir, 'public-snapshot.json');
  const tmp = `${localFile}.tmp`;
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, localFile);

  const base = { bytes, localFile, ships: publicSnapshot.ships.length, flags: publicSnapshot.flags.length };
  if (!config.blobToken) return { status: 'not-configured', url: null, ...base };

  const put = deps.put ?? (await defaultPut());
  const { url } = await put(BLOB_PATHNAME, body, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: CACHE_SECONDS,
    token: config.blobToken,
  });
  return { status: 'uploaded', url, ...base };
}
