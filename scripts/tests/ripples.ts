/**
 * Ripples: the loader refuses links it cannot stand behind, breaks cycles the
 * same way every time, and groups chains without blending severities.
 *
 * Every id, name and source below is fictional.
 */
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const SOURCE = `
      - title: "[SAMPLE] Linking report"
        url: "https://example.invalid/link"
        publisher: "[SAMPLE] Example publisher"
        retrievedAt: "2026-11-30"`;

function link(to: string, overrides: Partial<Record<'relation' | 'confidence' | 'mechanism' | 'asOf' | 'sources', string | null>> = {}): string {
  const field = (name: keyof typeof overrides, value: string) => {
    const chosen = name in overrides ? overrides[name] : value;
    return chosen === null ? '' : `\n    ${name}: ${chosen}`;
  };
  return `\n  - to: "${to}"${field('relation', '"leads-to"')}${field('confidence', '"reported"')}${field(
    'mechanism',
    '"[SAMPLE] The first problem removes the supply the second depends on."',
  )}${field('asOf', '"2026-11-30"')}${field('sources', SOURCE)}`;
}

function entry(
  id: string,
  options: {
    startedAt?: string;
    status?: string;
    links?: string[];
    exposures?: string;
    milestones?: string;
    rippleSummary?: string;
  } = {},
): string {
  return `---
id: "${id}"
title: "[SAMPLE] ${id}"
shortLabel: "SMP"
status: "${options.status ?? 'active'}"
category: "chokepoint"
startedAt: "${options.startedAt ?? '2026-01-01'}"
updatedAt: "2026-11-30"
summary: "[SAMPLE] Isolated Ripples test."
sources:
  - title: "[SAMPLE] Entry report"
    url: "https://example.invalid/entry"
    publisher: "[SAMPLE] Example publisher"
    retrievedAt: "2026-11-30"
exposures: ${options.exposures ?? '[]'}
${options.links ? `leadsTo:${options.links.join('')}` : ''}
${options.milestones ? `milestones:${options.milestones}` : ''}
${options.rippleSummary ? `rippleSummary: "${options.rippleSummary}"` : ''}
---
`;
}

function exposure(entityId: string, name: string, severity: string): string {
  return `
  - entity:
      id: "${entityId}"
      name: "${name}"
      kind: "company"
      ticker: null
      sector: "[SAMPLE] Shipping"
    severity: "${severity}"
    confidence: "inferred"
    mechanism: "[SAMPLE] Routes cargo through the affected passage."
    asOf: "2026-11-30"
    sources:${SOURCE.replace(/\n {6}/g, '\n      ')}`;
}

async function main() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'novus-ripples-'));
  process.env.NOVUS_DISRUPTIONS_DIR = dir;
  Object.assign(process.env, { NODE_ENV: 'development' });

  const files: Record<string, string> = {
    // A chain: alpha → bravo → charlie, alpha → delta (resolved). Bravo also
    // carries every refused shape, each aimed at a real target so only the
    // missing piece can be the reason.
    'a-alpha.md': entry('sample-alpha', {
      startedAt: '2026-02-01',
      rippleSummary: '[SAMPLE] One problem spreads to two more.',
      links: [link('sample-bravo'), link('sample-delta', { relation: '"worsens"', confidence: '"inferred"' })],
      exposures: exposure('sample-shipco', '[SAMPLE] Shipco', 'high'),
      milestones: `
  - date: "2027-02-01"
    what: "[SAMPLE] Waiver ends."
    sources:${SOURCE.replace(/\n {6}/g, '\n      ')}
  - date: "2027-01-05"
    what: "[SAMPLE] Review due."
    sources:${SOURCE.replace(/\n {6}/g, '\n      ')}
  - what: "[SAMPLE] Undated milestone."
    sources:${SOURCE.replace(/\n {6}/g, '\n      ')}`,
    }),
    'b-bravo.md': entry('sample-bravo', {
      links: [
        link('sample-charlie'),
        link('sample-echo', { relation: null }),
        link('sample-echo', { confidence: null }),
        link('sample-echo', { mechanism: null }),
        link('sample-echo', { asOf: null }),
        link('sample-echo', { sources: null }),
        link('sample-bravo'),
        link('sample-charlie'),
        link('sample-nowhere'),
      ],
      exposures: exposure('sample-shipco', '[SAMPLE] Shipco', 'low'),
    }),
    'c-charlie.md': entry('sample-charlie', { exposures: exposure('sample-portco', '[SAMPLE] Portco', 'moderate') }),
    'd-delta.md': entry('sample-delta', { status: 'resolved' }),
    'e-echo.md': entry('sample-echo'),
    // A three-node loop: xray → yankee → zulu → xray.
    'x-xray.md': entry('sample-xray', {
      startedAt: '2026-03-01',
      links: [link('sample-yankee')],
      rippleSummary: '[SAMPLE] Cut exports by 80 per cent.',
    }),
    'y-yankee.md': entry('sample-yankee', { links: [link('sample-zulu')] }),
    'z-zulu.md': entry('sample-zulu', { links: [link('sample-xray')] }),
    // No links at all.
    'u-unlinked.md': entry('sample-unlinked'),
  };
  for (const [name, body] of Object.entries(files)) await writeFile(path.join(dir, name), body);

  const register = await import('@/lib/disruptions/sources/local-files');
  const { chainsOf } = await import('@/lib/disruptions');
  const entries = await register.readDisruptions();
  const warnings = (await register.readDisruptionDiagnostics()).warnings.join('\n');
  const byId = new Map(entries.map((e) => [e.id, e]));

  assert.equal(entries.length, Object.keys(files).length, 'refused links must never drop their entry');

  const bravo = byId.get('sample-bravo')!;
  assert.deepEqual(bravo.leadsTo.map((l) => l.to), ['sample-charlie']);
  for (const reason of [
    /bravo.md → leadsTo "sample-echo": refused — relation must be one of/,
    /bravo.md → leadsTo "sample-echo": refused — confidence must be one of/,
    /bravo.md → leadsTo "sample-echo": refused — no mechanism\. State how the first disruption reaches the second, or do not claim it does\./,
    /bravo.md → leadsTo "sample-echo": refused — asOf must be a valid date/,
    /bravo.md → leadsTo "sample-echo": refused — a link needs at least one followable source/,
  ]) {
    assert.match(warnings, reason);
  }
  console.log('PASS each of the four required fields, and the relation, is refused when missing');

  assert.match(warnings, /bravo.md → leadsTo "sample-bravo": refused — an entry cannot lead to itself/);
  assert.match(warnings, /bravo.md → leadsTo "sample-charlie": refused — this entry already links to "sample-charlie"/);
  assert.match(warnings, /bravo.md → leadsTo "sample-nowhere": refused — no register entry has that id/);
  console.log('PASS self-links, duplicates and unknown targets are refused');

  const delta = byId.get('sample-alpha')!.leadsTo.find((l) => l.to === 'sample-delta');
  assert.ok(delta, 'a link to a resolved entry is kept');
  assert.equal(delta.relation, 'worsens');
  console.log('PASS a link to a resolved entry survives');

  assert.deepEqual(byId.get('sample-xray')!.leadsTo.map((l) => l.to), ['sample-yankee']);
  assert.deepEqual(byId.get('sample-yankee')!.leadsTo.map((l) => l.to), ['sample-zulu']);
  assert.deepEqual(byId.get('sample-zulu')!.leadsTo, [], 'the edge that closes the loop is the one refused');
  assert.match(warnings, /z-zulu.md → leadsTo "sample-xray": refused — it closes a cycle \(sample-xray → sample-yankee → sample-zulu → sample-xray\)/);
  const again = (await register.readDisruptions()).find((e) => e.id === 'sample-zulu')!;
  assert.deepEqual(again.leadsTo, [], 'cycle breaking is deterministic across reads');
  console.log('PASS a three-node cycle is broken deterministically and the warning names the path');

  assert.deepEqual(byId.get('sample-alpha')!.milestones.map((m) => m.date), ['2027-01-05', '2027-02-01']);
  assert.match(warnings, /a-alpha.md → milestone #3: refused — needs a valid "date"/);
  console.log('PASS milestones are sorted and an undated one is refused');

  const chains = chainsOf(entries);
  assert.equal(chains.length, 2);
  const [first, second] = chains;
  assert.equal(first.anchor, 'sample-alpha', 'chains are ordered by their oldest root');
  assert.deepEqual(first.roots, ['sample-alpha']);
  assert.deepEqual([...first.entryIds].sort(), ['sample-alpha', 'sample-bravo', 'sample-charlie', 'sample-delta']);
  assert.equal(second.anchor, 'sample-xray');
  assert.ok(!chains.some((c) => c.entryIds.includes('sample-unlinked')), 'an unlinked entry is in no chain');
  assert.ok(!chains.some((c) => c.entryIds.includes('sample-echo')), 'only refused links pointed at echo');
  console.log('PASS chains group connected entries and leave unlinked entries out');

  assert.deepEqual(first.depth, { 'sample-alpha': 0, 'sample-bravo': 1, 'sample-delta': 1, 'sample-charlie': 2 });
  console.log('PASS each entry sits at its distance from the cause');

  assert.equal(first.summary, '[SAMPLE] One problem spreads to two more.');
  assert.equal(second.summary, null, 'a summary with a figure is dropped');
  assert.match(warnings, /x-xray.md: "rippleSummary" was dropped because it contains a figure/);
  console.log('PASS a chain carries its cause\'s summary line, and one with a figure is refused');

  const shipco = first.reach.find((r) => r.entity.id === 'sample-shipco')!;
  assert.deepEqual(
    shipco.claims.map((c) => [c.disruptionId, c.severity]).sort(),
    [['sample-alpha', 'high'], ['sample-bravo', 'low']],
    'each entry keeps its own claim',
  );
  assert.equal(first.reach[0].entity.id, 'sample-shipco', 'worst claim orders the list');
  assert.deepEqual(first.milestones.map((m) => m.disruptionId), ['sample-alpha', 'sample-alpha']);
  console.log('PASS reach lists each claim separately and never blends severities');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
