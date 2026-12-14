/**
 * Cargo guesses from a ship's reported destination. Pure functions.
 *
 * ---------------------------------------------------------------------------
 * READ THIS BEFORE USING IT
 *
 * AIS does not carry cargo. This module makes the one inference the radar
 * allows, and only one way round:
 *
 *   A ship heading for a port that the research list says DISCHARGES one
 *   cargo fitting the ship's AIS category is guessed to carry that cargo.
 *
 * A ship heading for an export port is most likely arriving empty to load,
 * so the list's `loads` are never used for a guess. Every guess is "low"
 * confidence, because every row of the list is itself an inference, and it
 * carries one sentence saying what it rests on. Anything unclear (no match,
 * two ports with the same name, two cargoes that fit) gives null.
 *
 * The list is the research thread's port-cargo.json
 * (schema novus-trade-radar-research/1), loaded by the runner from
 * RADAR_RESEARCH_DIR. No list, no guesses. A port without a source URL is
 * ignored.
 *
 * This is looser than the site: CLAUDE.md §6d rule 2 forbids any cargo claim
 * from AIS on novusdata.news. The radar is a private tool; showing these
 * guesses publicly is a decision for both founders.
 * ---------------------------------------------------------------------------
 */

import { isRecord, str } from '../live/sources/http';
import type { ShipCategory } from '../live/vessels';
import type { CargoGuess, RadarShip } from './types';

/**
 * Which AIS category can carry each cargo value the research list uses.
 * Liquids and gases go in tankers (gas carriers report tanker types); dry bulk
 * in bulk carriers, which report cargo types 70 to 79. Sulphur and fertilizer
 * move both ways (molten sulphur, ammonia), so they fit either, which makes a
 * guess less likely, never more.
 */
export const CARGO_CATEGORIES: Record<string, ShipCategory[]> = {
  'crude-oil': ['tanker'],
  'refined-products': ['tanker'],
  condensate: ['tanker'],
  lng: ['tanker'],
  lpg: ['tanker'],
  'liquid-bulk': ['tanker'],
  'iron-ore': ['cargo'],
  coal: ['cargo'],
  'coal-metallurgical': ['cargo'],
  bauxite: ['cargo'],
  salt: ['cargo'],
  grain: ['cargo'],
  corn: ['cargo'],
  wheat: ['cargo'],
  soybeans: ['cargo'],
  'soybean-meal': ['cargo'],
  sulphur: ['cargo', 'tanker'],
  fertilizer: ['cargo', 'tanker'],
};

export interface PortCargoEntry {
  id: string;
  name: string;
  /** ISO 3166 alpha-2, used to tell apart ports that share a name. */
  country: string | null;
  /** Names crews type, normalised on load. */
  aliases: string[];
  /** What the port discharges: the only side used for guesses. */
  discharges: string[];
  shipCategories: ShipCategory[];
  basis: string | null;
  sourceUrl: string;
}

export interface PortCargoList {
  /** Where the list was loaded from, shown on every guess. */
  listSource: string;
  asOf: string | null;
  ports: PortCargoEntry[];
}

/** Upper case, letters and digits only. */
export function normaliseDestination(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Parse the research file. Anything malformed is dropped, not repaired; a
 * port without an https source is dropped.
 */
export function parsePortCargoList(body: unknown, listSource: string): PortCargoList {
  const list: PortCargoList = { listSource, asOf: isRecord(body) ? str(body.asOf) : null, ports: [] };
  const ports = isRecord(body) && Array.isArray(body.ports) ? body.ports : [];
  for (const p of ports) {
    if (!isRecord(p)) continue;
    const id = str(p.id);
    const name = str(p.name);
    if (!id || !name) continue;
    const sources = Array.isArray(p.sources) ? p.sources : [];
    const sourceUrl = sources.map((s) => (isRecord(s) ? str(s.url) : null)).find((u): u is string => !!u && /^https:\/\//.test(u));
    if (!sourceUrl) continue;
    const countryRaw = str(p.country)?.trim().toUpperCase();
    const aliases = [name, ...(Array.isArray(p.matchNames) ? p.matchNames : [])]
      .map((a) => (typeof a === 'string' ? normaliseDestination(a) : ''))
      .filter((a) => a.length >= 4);
    const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x in CARGO_CATEGORIES) : []);
    list.ports.push({
      id,
      name,
      country: countryRaw && /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : null,
      aliases: [...new Set(aliases)],
      discharges: strings(p.discharges),
      shipCategories: Array.isArray(p.shipCategories) ? p.shipCategories.filter((x): x is ShipCategory => typeof x === 'string') : [],
      basis: str(p.basis),
      sourceUrl,
    });
  }
  return list;
}

/**
 * The port a destination names, or null. Crews write a name ("QINGDAO"),
 * sometimes with a country code in front ("CN QINGDAO"), or a route
 * ("SOHAR>QINGDAO", where the last part is the destination). Only the last
 * part of a route is used. Two ports matching gives null: Freeport, Newcastle
 * and others exist twice, and a country code in front is the only tiebreak.
 */
export function matchDestination(destination: string | null, list: PortCargoList): PortCargoEntry | null {
  if (!destination) return null;
  const parts = destination.split(/>|=>|->/);
  const target = normaliseDestination(parts[parts.length - 1] ?? '');
  if (target.length < 4) return null;
  const exact = list.ports.filter((p) => p.aliases.includes(target));
  const withCountry = list.ports.filter((p) => p.country && p.aliases.some((a) => target === p.country + a));
  const hits = withCountry.length ? withCountry : exact;
  return hits.length === 1 ? hits[0] : null;
}

export function guessCargo(ship: RadarShip, list: PortCargoList | null): CargoGuess | null {
  if (!list || !ship.destination) return null;
  const port = matchDestination(ship.destination, list);
  if (!port || !port.shipCategories.includes(ship.category)) return null;
  const fits = port.discharges.filter((c) => CARGO_CATEGORIES[c]?.includes(ship.category));
  if (fits.length !== 1) return null; // none fits, or several do: no single honest guess
  const cargo = fits[0];
  return {
    cargo,
    confidence: 'low',
    basis: `AIS type ${ship.category} and crew-typed destination “${ship.destination}”, which matches ${port.name}, inferred to discharge ${cargo} (${port.sourceUrl}). Inferred, not reported: AIS carries no cargo, and the ship may be carrying something else or nothing.`,
    listSource: list.listSource,
  };
}
