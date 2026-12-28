import assert from 'node:assert/strict';

import type { DisruptionSummary } from '../../src/lib/disruptions/types';
import { filingRows, isSecUrl, matchFilings } from '../../src/lib/filings';

for (const url of ['https://www.sec.gov/a', 'https://sec.gov/a']) assert.equal(isSecUrl(url), true, url);
for (const url of ['https://sec.gov.example.invalid/a', 'https://notsec.gov/a', 'https://example.invalid/sec.gov', 'http://www.sec.gov/a', 'nonsense'])
  assert.equal(isSecUrl(url), false, url);

const exposure = (id: string, url: string, over: object = {}) => ({
  entity: { id, name: `[SAMPLE] ${id}`, kind: 'company', ticker: id.toUpperCase(), sector: 'Sample sector' },
  severity: 'low', confidence: 'reported', mechanism: '[SAMPLE] Higher freight costs.', asOf: '2026-10-02',
  sources: [{ title: 'Filing', url, publisher: 'Sample', retrievedAt: '2026-10-02' }], ...over,
});
const disruption = (id: string, status: string, exposures: object[]) =>
  ({ id, title: `[SAMPLE] ${id}`, status, exposures }) as unknown as DisruptionSummary;

const rows = filingRows([
  disruption('open', 'active', [
    exposure('aaa', 'https://www.sec.gov/a'),
    exposure('bbb', 'https://www.sec.gov/b', { asOf: '2026-11-02', confidence: 'inferred' }),
    exposure('ccc', 'https://example.invalid/c'),
    exposure('ddd', 'https://www.sec.gov/d', { entity: { id: 'ddd', name: 'x', kind: 'sector', ticker: null, sector: 'x' } }),
  ]),
  disruption('done', 'resolved', [exposure('eee', 'https://www.sec.gov/e')]),
]);
assert.deepEqual(rows.map((row) => [row.entityId, row.inferred]), [['bbb', true], ['aaa', false]]);
assert.equal(matchFilings(rows, '').length, 2);
assert.deepEqual(matchFilings(rows, 'freight AAA').map((row) => row.entityId), ['aaa']);
assert.equal(matchFilings(rows, 'freight zzz').length, 0);
assert.equal(matchFilings(rows, '', 'other').length, 0);
console.log('PASS filing search: sec.gov hosts only, companies only, open disruptions only');
