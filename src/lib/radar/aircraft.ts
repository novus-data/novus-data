/**
 * Aircraft for the radar: adsb.lol (and any readsb-style "v2" API) and OpenSky
 * state vectors, into one shape. Pure functions; no network.
 *
 * ---------------------------------------------------------------------------
 * WHAT WAS VERIFIED, AND WHAT WAS NOT
 *
 * adsb.lol's /v2 endpoints return the readsb JSON format: `{ ac: [...], now }`,
 * with `now` in epoch milliseconds and, per aircraft, `hex`, `flight`, `r`
 * (registration), `t` (ICAO type), `lat`, `lon`, `alt_baro` (feet, or the
 * string "ground"), `gs` (knots), `track`, `squawk`, `emergency`, `category`
 * ("A1".."C7") and `seen_pos` (seconds before `now`). That is the readsb
 * format as published in the readsb project's README-json, written from
 * that description; nothing here has run against adsb.lol, which the
 * environment this was written in could not reach.
 *
 * OpenSky rows go through the live layer's own parser (../live/air.ts
 * parseStates), so the two never disagree about what a valid row is.
 *
 * Emergency squawks (7500, 7600, 7700) are reported as the transponder sends
 * them. A squawk is set by a crew and can be set in error; the radar says
 * "squawking 7700", never "in distress".
 * ---------------------------------------------------------------------------
 */

import type { AircraftCategory, AircraftSighting } from '../live/air';
import { sanitiseCallsign } from '../live/air';
import { isRecord, num, str } from '../live/sources/http';
import type { Emergency, RadarAircraft, RadarSourceId } from './types';
import { AIR_ZONE_KINDS, zoneContaining } from './zones';

/**
 * ADS-B emitter category ("A0".."C7", DO-260B) to the live layer's coarse
 * category. C1..C7 are surface vehicles and obstacles, not aircraft: null,
 * and the parser drops them. A0, B0, C0 and anything unrecognised: unknown.
 */
export function adsbCategory(code: unknown): AircraftCategory | null {
  const value = str(code)?.toUpperCase();
  if (!value) return 'unknown';
  if (/^C[1-7]$/.test(value)) return null;
  switch (value) {
    case 'A1':
      return 'light';
    case 'A2':
      return 'small';
    case 'A3':
    case 'A4': // high vortex large, such as a B-757
      return 'large';
    case 'A5':
      return 'heavy';
    case 'A7':
      return 'rotorcraft';
    case 'A6': // high performance
    case 'B1': // glider
    case 'B2': // lighter than air
    case 'B3': // parachutist
    case 'B4': // ultralight
    case 'B6': // unmanned
    case 'B7': // space vehicle
      return 'other';
    default:
      return 'unknown';
  }
}

const EMERGENCIES: Emergency[] = ['none', 'general', 'lifeguard', 'minfuel', 'nordo', 'unlawful', 'downed'];

export function emergencyValue(value: unknown): Emergency | null {
  const v = str(value)?.toLowerCase();
  return v && (EMERGENCIES as string[]).includes(v) ? (v as Emergency) : null;
}

export const EMERGENCY_SQUAWKS: Record<string, string> = {
  '7500': 'unlawful interference',
  '7600': 'radio failure',
  '7700': 'general emergency',
};

function squawkValue(value: unknown): string | null {
  const s = str(value);
  return s && /^[0-7]{4}$/.test(s) ? s : null;
}

function registration(value: unknown): string | null {
  const s = str(value)?.trim().toUpperCase();
  return s && /^[A-Z0-9-]{2,10}$/.test(s) ? s : null;
}

function typeCode(value: unknown): string | null {
  const s = str(value)?.trim().toUpperCase();
  return s && /^[A-Z0-9]{2,4}$/.test(s) ? s : null;
}

export interface AdsbParse {
  aircraft: RadarAircraft[];
  latest: string | null;
  dropped: { noPosition: number; malformed: number; notAircraft: number; stale: number };
}

/**
 * One readsb-style response. Positions older than `maxPositionAgeSeconds`
 * before the response's own `now` are dropped as stale, not shown as current.
 */
export function parseReadsb(body: unknown, source: RadarSourceId, maxPositionAgeSeconds = 60): AdsbParse {
  const out: AdsbParse = { aircraft: [], latest: null, dropped: { noPosition: 0, malformed: 0, notAircraft: 0, stale: 0 } };
  if (!isRecord(body) || !Array.isArray(body.ac)) return out;
  const nowMs = num(body.now);
  if (nowMs === null || nowMs < 1_000_000_000_000) {
    // No time inside the data means no honest age: keep nothing.
    out.dropped.malformed += body.ac.length;
    return out;
  }
  for (const ac of body.ac) {
    if (!isRecord(ac)) {
      out.dropped.malformed += 1;
      continue;
    }
    const hex = str(ac.hex)?.toLowerCase();
    if (!hex || !/^~?[0-9a-f]{6}$/.test(hex)) {
      out.dropped.malformed += 1;
      continue;
    }
    const lat = num(ac.lat);
    const lon = num(ac.lon);
    if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      out.dropped.noPosition += 1;
      continue;
    }
    const category = adsbCategory(ac.category);
    if (category === null) {
      out.dropped.notAircraft += 1;
      continue;
    }
    const seenPos = num(ac.seen_pos) ?? num(ac.seen) ?? 0;
    if (seenPos < 0 || seenPos > maxPositionAgeSeconds) {
      out.dropped.stale += 1;
      continue;
    }
    const seenAt = new Date(nowMs - seenPos * 1000).toISOString();
    const onGround = ac.alt_baro === 'ground';
    const alt = onGround ? null : num(ac.alt_baro);
    const zone = zoneContaining(lat, lon, AIR_ZONE_KINDS);
    out.aircraft.push({
      hex,
      callsign: sanitiseCallsign(ac.flight),
      registration: registration(ac.r),
      typeCode: typeCode(ac.t),
      category,
      lat,
      lon,
      altitudeFt: alt !== null && alt > -2000 && alt < 70_000 ? Math.round(alt) : null,
      onGround,
      groundSpeedKt: (() => {
        const gs = num(ac.gs);
        return gs !== null && gs >= 0 && gs < 2000 ? Math.round(gs) : null;
      })(),
      track: (() => {
        const t = num(ac.track);
        return t !== null && t >= 0 && t < 360 ? t : null;
      })(),
      squawk: squawkValue(ac.squawk),
      emergency: emergencyValue(ac.emergency),
      zoneId: zone?.id ?? null,
      seenAt,
      source,
    });
    if (!out.latest || seenAt > out.latest) out.latest = seenAt;
  }
  return out;
}

/** OpenSky sightings (already parsed by ../live/air.ts) to radar rows. OpenSky gives no registration or type. */
export function fromOpenSky(sightings: AircraftSighting[]): RadarAircraft[] {
  return sightings.map((s) => ({
    hex: s.icao24,
    callsign: s.callsign,
    registration: null,
    typeCode: null,
    category: s.category,
    lat: s.lat,
    lon: s.lon,
    altitudeFt: null,
    onGround: s.onGround,
    groundSpeedKt: null,
    track: null,
    squawk: null,
    emergency: null,
    zoneId: zoneContaining(s.lat, s.lon, AIR_ZONE_KINDS)?.id ?? null,
    seenAt: s.seenAt,
    source: 'opensky',
  }));
}

/** Merge aircraft from several sources: one row per hex, the latest position wins. */
export function mergeAircraft(lists: RadarAircraft[][]): RadarAircraft[] {
  const byHex = new Map<string, RadarAircraft>();
  for (const list of lists) {
    for (const a of list) {
      const prev = byHex.get(a.hex);
      if (!prev || prev.seenAt < a.seenAt) {
        // Keep identifying fields a later, thinner source did not send.
        byHex.set(a.hex, prev ? { ...a, registration: a.registration ?? prev.registration, typeCode: a.typeCode ?? prev.typeCode } : a);
      }
    }
  }
  return [...byHex.values()];
}
