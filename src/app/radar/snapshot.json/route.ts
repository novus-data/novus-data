import { radarEnabled } from '@/config/launch';
import { readPublicRadar } from '@/lib/radar/read-public';

/**
 * /radar/snapshot.json — the Trade Radar's public snapshot, served from the
 * site's own address so the Trade Radar page (and any reader) never needs the
 * storage address or the home network. The file is exactly what the radar
 * uploaded (src/lib/radar/public.ts decides what is in it); this route only
 * passes it on, re-read at most every five minutes.
 *
 * `dataAsOf` inside the file is the only valid age of the data.
 */

export const dynamic = 'force-static';
// Literal: Next 16 reads this statically.
export const revalidate = 300;
export const maxDuration = 30;

export async function GET() {
  if (!radarEnabled) return new Response(null, { status: 404 });
  const read = await readPublicRadar();
  const headers = {
    'access-control-allow-origin': '*',
    'content-type': 'application/json; charset=utf-8',
    'x-content-type-options': 'nosniff',
  };
  if (read.status !== 'ok') {
    return new Response(JSON.stringify({ error: read.reason }), { status: 503, headers });
  }
  return new Response(JSON.stringify(read.snapshot), { status: 200, headers });
}
