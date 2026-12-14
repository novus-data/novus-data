/**
 * What is known about each radar source before anything is fetched: who runs
 * it, where it reaches, and how far its terms were checked. Pure data.
 *
 * The `terms` lines say exactly what was read and when, in the same spirit as
 * ../live/meta.ts: an honest gap beats a plausible licence. All were read on
 * 7 December 2026 from the publishers' own pages.
 */

import type { BoundingBox } from '../live/types';
import type { CommercialUse, RadarSourceId, RadarSourceKind } from './types';

export interface RadarSourceMeta {
  id: RadarSourceId;
  kind: RadarSourceKind;
  name: string;
  url: string;
  coverage: string;
  /**
   * Where the source can hear anything, roughly. Zones outside every live
   * source's coverage get no count (null), because zero there would mean "no
   * receiver", not "no ships". Null means worldwide (still from receivers on land).
   */
  coverageBox: BoundingBox | null;
  commercialUse: CommercialUse;
  terms: string;
  attribution: string | null;
  /** Environment variables the source needs, all of which must be set. */
  requiresEnv: string[];
}

export const RADAR_SOURCES: Record<RadarSourceId, RadarSourceMeta> = {
  aisstream: {
    id: 'aisstream',
    kind: 'ships',
    name: 'AISStream',
    url: 'https://aisstream.io/',
    coverage: 'Worldwide where a receiver on land is in range; thin offshore',
    coverageBox: null,
    commercialUse: 'unconfirmed',
    terms:
      'Needs an API key, read from a server only. Its homepage (7 Dec 2026) says new sign-ups and key creation are currently disabled, and allows three connections per IP address and three per account. No terms of use page was found; commercial use is unconfirmed.',
    attribution: 'Ship positions: AISStream.io',
    requiresEnv: ['AISSTREAM_API_KEY'],
  },
  digitraffic: {
    id: 'digitraffic',
    kind: 'ships',
    name: 'Digitraffic marine AIS',
    url: 'https://www.digitraffic.fi/en/marine-traffic/',
    coverage: 'Finnish waters and much of the northern Baltic',
    // Our own conservative box (northern Baltic, Gulf of Finland, Gulf of Bothnia), not Fintraffic's
    // statement, so ports like Hamburg are never counted as covered by a feed that may not reach them.
    coverageBox: [[57.5, 19.0], [66.0, 30.5]],
    commercialUse: 'allowed',
    terms:
      'Fintraffic open data, CC BY 4.0: use, even commercially, with credit (Digitraffic terms of service page). No key needed.',
    attribution: 'Source: Fintraffic / digitraffic.fi, license CC 4.0 BY',
    requiresEnv: [],
  },
  adsblol: {
    id: 'adsblol',
    kind: 'aircraft',
    name: 'adsb.lol',
    url: 'https://www.adsb.lol/',
    coverage: 'Worldwide where a volunteer receiver is in range',
    coverageBox: null,
    commercialUse: 'unconfirmed',
    terms:
      'adsb.lol’s historical-data page licenses its data under ODbL 1.0 (“use it freely, just keep it open”), which allows commercial use with attribution and share-alike for a derived database. The live API page did not state its licence, and says API keys will be required in future (given to people who feed it). Rate limits are dynamic.',
    attribution: 'Aircraft positions: adsb.lol, ODbL 1.0',
    requiresEnv: [],
  },
  opensky: {
    id: 'opensky',
    kind: 'aircraft',
    name: 'OpenSky Network',
    url: 'https://opensky-network.org/',
    coverage: 'Worldwide where a volunteer receiver is in range',
    coverageBox: null,
    commercialUse: 'not-allowed',
    terms:
      'OpenSky describes its API as for research and non-commercial purposes and asks commercial users to contact it (see src/lib/live/meta.ts). Off unless OPENSKY_CLIENT_ID and OPENSKY_CLIENT_SECRET are set.',
    attribution: 'Aircraft positions: The OpenSky Network, https://opensky-network.org',
    requiresEnv: ['OPENSKY_CLIENT_ID', 'OPENSKY_CLIENT_SECRET'],
  },
};

/** Free flight feeds checked and NOT used, with why. Kept so nobody re-adds one without reading its terms. */
export const SOURCES_CONSIDERED_AND_LEFT_OUT = [
  { name: 'adsb.fi open data', why: 'Its README says “personal, non-commercial use only”.' },
  { name: 'airplanes.live', why: 'Its API guide says “Non-Commercial Use”.' },
  {
    name: 'Kystverket open AIS (Norway)',
    why: 'Open under NLOD (any purpose, with attribution) and needs no key, but it is a raw NMEA stream that needs an AIS decoder this repo does not have. A good next source for Norwegian waters.',
  },
] as const;
