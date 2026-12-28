/**
 * What each company's filing says the conflict around the Strait of Hormuz has
 * done to it, for /filings/hormuz.
 *
 * The rows come from the register (filingRows). This file adds one thing: which
 * of three groups a filing falls in, sorted by hand after reading it, so the
 * page's count includes only companies that say they were hurt. A company added
 * to the register later appears on the page as "not sorted yet" and is left out
 * of the count until someone reads its filing and adds it here.
 */
import type { FilingRow } from '@/lib/filings';

export const HORMUZ_ID = 'strait-of-hormuz-closure';

/**
 * `hurt`: says it lost sales, paid more, ran short, or had work delayed.
 * `partly`: names it as one cause among several.
 * `little`: says the effect is not material, or that it has not been hurt.
 */
export type HormuzEffect = 'hurt' | 'partly' | 'little';

const EFFECT_BY_COMPANY: Record<string, HormuzEffect> = {
  cactus: 'hurt',
  'core-laboratories': 'hurt',
  'del-monte': 'hurt',
  'northern-technologies': 'hurt',
  'oil-states-international': 'hurt',
  'osi-systems': 'hurt',
  tredegar: 'hurt',
  'air-global': 'hurt',
  mosaic: 'partly',
  'thor-industries': 'partly',
  expeditors: 'little',
  'csw-industrials': 'little',
  seapeak: 'little',
};

export interface HormuzGroups {
  hurt: FilingRow[];
  partly: FilingRow[];
  little: FilingRow[];
  unsorted: FilingRow[];
}

export function groupHormuzFilings(rows: FilingRow[]): HormuzGroups {
  const groups: HormuzGroups = { hurt: [], partly: [], little: [], unsorted: [] };
  for (const row of rows) {
    if (row.disruptionId !== HORMUZ_ID) continue;
    groups[EFFECT_BY_COMPANY[row.entityId] ?? 'unsorted'].push(row);
  }
  for (const group of Object.values(groups)) group.sort((a: FilingRow, b: FilingRow) => a.name.localeCompare(b.name));
  return groups;
}
