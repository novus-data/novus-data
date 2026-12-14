/**
 * Regression tests for the Trade Radar back end: src/lib/radar and
 * scripts/radar. No network: every collector gets a mock fetch or a fake
 * socket. Ship identities below are made up.
 */

import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CANARY_KEY = 'CANARY-AIS-KEY-7f3a';
const CANARY_SECRET = 'CANARY-OPENSKY-SECRET-2c9d';

const ISO = (ms: number) => new Date(ms).toISOString();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

class FakeSocket extends EventTarget {
  sent: string[] = [];
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.dispatchEvent(new Event('close'));
  }
  emit(data: unknown) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) }));
  }
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function main() {
  const ships = await import('@/lib/radar/ships');
  const aircraftLib = await import('@/lib/radar/aircraft');
  const { RADAR_ZONES } = await import('@/lib/radar/zones');
  const { computeZoneStats } = await import('@/lib/radar/stats');
  const detectLib = await import('@/lib/radar/detect');
  const cargo = await import('@/lib/radar/cargo');
  const { assembleSnapshot } = await import('@/lib/radar/snapshot');
  const collectors = await import('../radar/collectors');
  const store = await import('../radar/store');
  type HistoryRow = import('@/lib/radar/types').HistoryRow;
  type ZoneStats = import('@/lib/radar/types').ZoneStats;

  // --- 1. AISStream messages --------------------------------------------------
  assert.equal(ships.navStatus(0), 'under-way');
  assert.equal(ships.navStatus(1), 'at-anchor');
  assert.equal(ships.navStatus(5), 'moored');
  assert.equal(ships.navStatus(15), null, '15 is "not defined"');
  assert.equal(ships.navStatus('x'), null);
  assert.equal(ships.aisStreamTime('2026-12-07 10:30:05.318353 +0000 UTC'), '2026-12-07T10:30:05.000Z');
  assert.equal(ships.aisStreamTime('yesterday'), null);

  const meta = { MMSI: 636000001, ShipName: 'TEST VESSEL A   ', latitude: 26.5, longitude: 56.4, time_utc: '2026-12-07 10:30:05.1 +0000 UTC' };
  const pos = ships.parseAisStreamMessage({ MessageType: 'PositionReport', MetaData: meta, Message: { PositionReport: { Sog: 12.3, Cog: 90, TrueHeading: 511, NavigationalStatus: 0, Valid: true } } });
  assert.equal(pos.kind, 'position');
  if (pos.kind === 'position') {
    assert.equal(pos.position.mmsi, '636000001');
    assert.equal(pos.position.heading, null, '511 means not available');
    assert.equal(pos.position.navStatus, 'under-way');
    assert.equal(pos.metaName?.name, 'TEST VESSEL A');
    assert.equal(pos.metaName?.nameFromMeta, true);
  }
  const noSpeed = ships.parseAisStreamMessage({ MetaData: meta, Message: { StandardClassBPositionReport: { Sog: 102.3, Cog: 360 } } });
  assert.ok(noSpeed.kind === 'position' && noSpeed.position.sog === null && noSpeed.position.cog === null, 'AIS "not available" sentinels become null');
  assert.equal(ships.parseAisStreamMessage({ MetaData: { ...meta, time_utc: 'bad' }, Message: { PositionReport: {} } }).kind, 'ignored', 'no time, no row');
  assert.equal(ships.parseAisStreamMessage({ MetaData: { ...meta, latitude: 0, longitude: 0 }, Message: { PositionReport: {} } }).kind, 'ignored', '0,0 is not a position');
  const stat = ships.parseAisStreamMessage({ MetaData: meta, Message: { ShipStaticData: { Name: 'TEST VESSEL A', ImoNumber: 9000001, Type: 80, Destination: 'QINGDAO', MaximumStaticDraught: 14.2, CallSign: 'TEST1' } } });
  assert.ok(stat.kind === 'static' && stat.update.shipType === 80 && stat.update.draughtM === 14.2 && stat.update.destination === 'QINGDAO');
  console.log('PASS parseAisStreamMessage: positions, sentinels, static data, junk ignored');

  // --- 2. Digitraffic -----------------------------------------------------------
  const dt = ships.parseDigitrafficLocations({
    features: [
      { mmsi: 230000001, geometry: { coordinates: [24.9, 60.1] }, properties: { sog: 0.1, cog: 12, heading: 100, navStat: 1, timestampExternal: Date.parse('2026-12-07T10:35:00Z') } },
      { mmsi: 'x', geometry: { coordinates: [24.9, 60.1] }, properties: {} },
    ],
  });
  assert.equal(dt.positions.length, 1);
  assert.equal(dt.dropped, 1);
  assert.equal(dt.latest, '2026-12-07T10:35:00.000Z');
  assert.equal(ships.parseDigitrafficVessels([{ mmsi: 230000001, draught: 95, shipType: 70 }])[0].draughtM, 9.5, 'Digitraffic draught is tenths of a metre');
  console.log('PASS Digitraffic: GeoJSON positions with data time; draught in tenths');

  // --- 3. Ship table ------------------------------------------------------------
  const table = ships.createShipTable(3);
  const t0 = Date.parse('2026-12-07T10:00:00Z');
  const p = (mmsi: string, ms: number, extra: Partial<import('@/lib/radar/ships').PositionUpdate> = {}) =>
    table.position({ mmsi, lat: 26.5, lon: 56.4, sog: 10, cog: 0, heading: null, navStatus: null, seenAt: ISO(ms), source: 'aisstream', ...extra });
  p('636000001', t0 + 60_000);
  p('636000001', t0, { lat: 1 }); // older arrives late: ignored
  table.static({ mmsi: '636000002', name: 'NAVY TEST', imo: null, callsign: 'XX', shipType: 35, destination: null, draughtM: null });
  p('636000002', t0);
  const rows = table.ships(ISO(t0 - 1));
  assert.equal(rows.find((r) => r.mmsi === '636000001')?.lat, 26.5, 'later report wins');
  const navy = rows.find((r) => r.mmsi === '636000002');
  assert.equal(navy?.name, null, 'military name withheld');
  assert.equal(navy?.callsign, null);
  assert.equal(navy?.zoneId, 'hormuz');
  table.expire(ISO(t0 + 1));
  assert.deepEqual(table.ships(ISO(0)).map((r) => r.mmsi), ['636000001'], 'expired positions drop out');
  table.static({ mmsi: '636000003', name: 'STATIC ONLY', imo: null, callsign: null, shipType: 70, destination: null, draughtM: null });
  table.static({ mmsi: '636000004', name: 'OVER CAP', imo: null, callsign: null, shipType: 70, destination: null, draughtM: null });
  assert.equal(table.overflow(), 1, 'cap counts what it refused');
  assert.equal(table.prune(ISO(t0 + 30_000)), 1, 'ship 2 not heard since before the cut');
  assert.equal(table.size(), 2, 'static-only row is marked, not yet removed');
  assert.equal(table.prune(ISO(t0 + 30_000)), 1, 'second prune removes the static-only row');
  assert.equal(table.size(), 1);
  console.log('PASS ship table: latest wins, names withheld for type 35, expiry, cap, prune');

  // --- 4. ADS-B -----------------------------------------------------------------
  const now = Date.parse('2026-12-07T10:30:00Z');
  const adsb = aircraftLib.parseReadsb(
    {
      now,
      ac: [
        { hex: 'ABC123', flight: 'TST123 ', t: 'B77L', r: 'N-TEST', lat: 35.04, lon: -89.98, alt_baro: 'ground', gs: 0, category: 'A5', seen_pos: 2 },
        { hex: 'abc124', lat: 25.2, lon: 55.3, alt_baro: 35000, category: 'A3', squawk: '7700', emergency: 'general', seen_pos: 5 },
        { hex: 'abc125', lat: 25.2, lon: 55.3, category: 'C1', seen_pos: 1 },
        { hex: 'abc126', lat: 25.2, lon: 55.3, category: 'A3', seen_pos: 600 },
        { hex: 'nothex', lat: 25.2, lon: 55.3 },
      ],
    },
    'adsblol',
  );
  assert.equal(adsb.aircraft.length, 2);
  assert.deepEqual(adsb.dropped, { noPosition: 0, malformed: 1, notAircraft: 1, stale: 1 });
  assert.equal(adsb.aircraft[0].hex, 'abc123');
  assert.equal(adsb.aircraft[0].onGround, true);
  assert.equal(adsb.aircraft[0].zoneId, 'air-memphis');
  assert.equal(adsb.aircraft[0].seenAt, ISO(now - 2000), 'time comes from the data, not our clock');
  assert.equal(aircraftLib.parseReadsb({ ac: [{ hex: 'abc123', lat: 1, lon: 1 }] }, 'adsblol').aircraft.length, 0, 'no "now" in the body, no aircraft');
  console.log('PASS parseReadsb: data time, ground, surface vehicles and stale positions dropped');

  // --- 5. Zone stats and coverage ------------------------------------------------
  const ship = (zoneId: string, sog: number | null, i: number): import('@/lib/radar/types').RadarShip => ({
    mmsi: String(636100000 + i), name: null, imo: null, callsign: null, shipType: 80, category: 'tanker', flag: null,
    lat: 0, lon: 0, sog, cog: null, heading: null, navStatus: null, destination: null, draughtM: null, zoneId,
    seenAt: ISO(now - i * 1000), source: 'aisstream', cargoGuess: null,
  });
  const hormuz = RADAR_ZONES.find((z) => z.id === 'hormuz')!;
  const hamburg = RADAR_ZONES.find((z) => z.id === 'port-hamburg')!;
  const memphis = RADAR_ZONES.find((z) => z.id === 'air-memphis')!;
  const statsA = computeZoneStats([hormuz, hamburg, memphis], [ship('hormuz', 12, 1), ship('hormuz', 0.2, 2), ship('hormuz', null, 3)], [], ['digitraffic']);
  assert.equal(statsA[0].shipsHeard, null, 'Digitraffic does not reach Hormuz: unknown, not zero');
  assert.equal(statsA[1].shipsHeard, null, 'nor Hamburg');
  assert.equal(statsA[2].aircraftHeard, null, 'no aircraft source: unknown');
  const statsB = computeZoneStats([hormuz], [ship('hormuz', 12, 1), ship('hormuz', 0.2, 2), ship('hormuz', null, 3)], [], ['aisstream']);
  assert.deepEqual([statsB[0].shipsHeard, statsB[0].underway, statsB[0].stationary, statsB[0].speedUnknown], [3, 1, 1, 1]);
  assert.deepEqual(statsB[0].sourceIds, ['aisstream']);
  console.log('PASS computeZoneStats: null where no source reaches; speed split with unknowns kept apart');

  // --- 6. Baselines and detection -------------------------------------------------
  const at = '2026-12-07T10:00:00.000Z';
  const atMs = Date.parse(at);
  const history: HistoryRow[] = [];
  for (let h = 15 * 24; h >= 1; h -= 1) {
    history.push({ at: ISO(atMs - h * HOUR), zoneId: 'hormuz', shipsHeard: 60, underway: 40, stationary: 20, aircraftHeard: null, sourceRecords: { aisstream: 1000 } });
  }
  const base = detectLib.baselineFor(history, 'hormuz', 'underway', at);
  assert.equal(base?.value, 40);
  assert.ok(base && base.readings >= detectLib.MIN_BASELINE_READINGS);
  assert.match(base!.method, /same hour of the day/);
  assert.equal(detectLib.baselineFor(history.filter((r) => atMs - Date.parse(r.at) < 10 * DAY), 'hormuz', 'underway', at), null, 'under 14 days: no baseline');

  const zs = (underway: number, stationary: number): ZoneStats => ({
    zoneId: 'hormuz', from: at, to: at, shipsHeard: underway + stationary, underway, stationary, speedUnknown: 0, byCategory: {}, aircraftHeard: null, sourceIds: ['aisstream'],
  });
  const row = (ms: number, underway: number, stationary: number, records = 1000): HistoryRow => ({ at: ISO(ms), zoneId: 'hormuz', shipsHeard: underway + stationary, underway, stationary, aircraftHeard: null, sourceRecords: { aisstream: records } });

  const quiet = detectLib.detect({ zones: [hormuz], stats: [zs(40, 20)], aircraft: [], history: [...history, row(atMs, 40, 20)], at, sourceRecords: { aisstream: 1000 } });
  assert.equal(quiet.flags.length, 0, 'normal counts: no flag');
  assert.deepEqual(quiet.baselineBuilding, []);

  const buildup = detectLib.detect({
    zones: [hormuz], stats: [zs(40, 60)], aircraft: [], history: [...history, row(atMs, 40, 60)], at, sourceRecords: { aisstream: 1000 },
    zoneDisruptions: { hormuz: ['strait-of-hormuz-closure'] },
  });
  const flag = buildup.flags.find((f) => f.kind === 'anchorage-buildup');
  assert.ok(flag, 'stationary tripled: a build-up flag');
  assert.equal(flag!.level, 'warning');
  assert.equal(flag!.evidence.observed, 60);
  assert.equal(flag!.evidence.baseline, 20);
  assert.equal(flag!.evidence.changePct, 200);
  assert.deepEqual(flag!.relatedDisruptionIds, ['strait-of-hormuz-closure']);
  assert.doesNotMatch(flag!.title, /because|caused|due to/i, 'a flag never states a cause');

  // One low reading is noise; three in a row is a drop.
  const oneLow = detectLib.detect({ zones: [hormuz], stats: [zs(10, 20)], aircraft: [], history: [...history, row(atMs, 10, 20)], at, sourceRecords: { aisstream: 1000 } });
  assert.equal(oneLow.flags.filter((f) => f.kind === 'transit-drop').length, 0, 'one low refresh: no transit flag');
  const lowHistory = [...history.slice(0, -2), row(atMs - 2 * HOUR, 10, 20), row(atMs - HOUR, 10, 20), row(atMs, 10, 20)];
  const drop = detectLib.detect({ zones: [hormuz], stats: [zs(10, 20)], aircraft: [], history: lowHistory, at, sourceRecords: { aisstream: 1000 } });
  const dropFlag = drop.flags.find((f) => f.kind === 'transit-drop');
  assert.ok(dropFlag, 'three low refreshes in a row: transit drop');
  assert.equal(dropFlag!.level, 'warning');

  // A feed outage raises a source-gap flag and suppresses the drop.
  const gapHistory = [...history.slice(0, -2), row(atMs - 2 * HOUR, 10, 20, 100), row(atMs - HOUR, 10, 20, 100), row(atMs, 10, 20, 100)];
  const gap = detectLib.detect({ zones: [hormuz], stats: [zs(10, 20)], aircraft: [], history: gapHistory, at, sourceRecords: { aisstream: 100 } });
  assert.ok(gap.flags.some((f) => f.kind === 'source-gap'), 'feed returned a tenth of its usual records');
  assert.equal(gap.flags.filter((f) => f.kind === 'transit-drop').length, 0, 'drop suppressed during a source gap');

  const young = detectLib.detect({ zones: [hormuz], stats: [zs(10, 20)], aircraft: [], history: [row(atMs, 10, 20)], at, sourceRecords: { aisstream: 1000 } });
  assert.deepEqual(young.baselineBuilding, ['hormuz'], 'no history yet: listed as building, no flag');
  assert.equal(young.flags.length, 0);

  const squawk = detectLib.detect({ zones: [], stats: [], aircraft: adsb.aircraft, history: [], at, sourceRecords: {} });
  assert.equal(squawk.flags.length, 1);
  assert.match(squawk.flags[0].title, /squawking 7700 \(general emergency\)/);
  console.log('PASS detect: baseline rules, build-up, 3-refresh drops, source-gap suppression, squawks');

  // --- 7. Cargo guesses -----------------------------------------------------------
  const list = cargo.parsePortCargoList(
    {
      asOf: '2026-12-07',
      ports: [
        { id: 'qingdao', name: 'Qingdao', country: 'CN', matchNames: ['QINGDAO'], loads: [], discharges: ['crude-oil'], shipCategories: ['tanker'], sources: [{ url: 'https://example.org/q' }] },
        { id: 'port-hedland', name: 'Port Hedland', country: 'AU', matchNames: ['PORT HEDLAND', 'HEDLAND'], loads: ['iron-ore'], discharges: [], shipCategories: ['cargo'], sources: [{ url: 'https://example.org/h' }] },
        { id: 'sohar', name: 'Sohar', country: 'OM', matchNames: ['SOHAR'], loads: [], discharges: ['iron-ore'], shipCategories: ['cargo', 'tanker'], sources: [{ url: 'https://example.org/s' }] },
        { id: 'newcastle-au', name: 'Newcastle', country: 'AU', matchNames: ['NEWCASTLE'], loads: ['coal'], discharges: ['fertilizer'], shipCategories: ['cargo'], sources: [{ url: 'https://example.org/n1' }] },
        { id: 'newcastle-gb', name: 'Newcastle', country: 'GB', matchNames: ['NEWCASTLE'], loads: [], discharges: ['coal'], shipCategories: ['cargo'], sources: [{ url: 'https://example.org/n2' }] },
        { id: 'no-source', name: 'Nowhere', matchNames: ['NOWHERE'], discharges: ['coal'], shipCategories: ['cargo'], sources: [] },
      ],
    },
    'port-cargo.json',
  );
  assert.equal(list.ports.length, 5, 'a port without an https source is dropped');
  const withDest = (category: 'tanker' | 'cargo', destination: string) => ({ ...ship('hormuz', 10, 9), category, destination });
  const crude = cargo.guessCargo(withDest('tanker', 'SOHAR>QINGDAO'), list);
  assert.equal(crude?.cargo, 'crude-oil', 'route: last part is the destination');
  assert.equal(crude?.confidence, 'low', 'every guess is low: the list itself is inference');
  assert.match(crude!.basis, /Inferred, not reported/);
  assert.equal(cargo.guessCargo(withDest('cargo', 'PORT HEDLAND'), list), null, 'export port: probably arriving empty, no guess');
  assert.equal(cargo.guessCargo(withDest('tanker', 'SOHAR'), list), null, 'tankers do not carry iron ore');
  assert.equal(cargo.guessCargo(withDest('cargo', 'SOHAR'), list)?.cargo, 'iron-ore');
  assert.equal(cargo.guessCargo(withDest('cargo', 'NEWCASTLE'), list), null, 'two Newcastles: no guess');
  assert.equal(cargo.guessCargo(withDest('cargo', 'GB NEWCASTLE'), list)?.cargo, 'coal', 'country code in front settles it');
  assert.equal(cargo.guessCargo(withDest('cargo', 'SOHAR'), null), null, 'no list, no guess');
  console.log('PASS cargo: discharges only, category fit, route parsing, name clashes, no-source rows dropped');

  // --- 8. Disruption links from the research file -----------------------------------
  const links = store.zoneDisruptionLinks(
    {
      places: [
        { placeId: 'hormuz', aliases: [], disruptionIds: ['strait-of-hormuz-closure'] },
        { placeId: 'la-long-beach', aliases: ['losangeles'], disruptionIds: ['la-long-beach-watchmen-strike-risk', 'la-long-beach-watchmen-strike-risk'] },
        { placeId: 'kaub', aliases: [], disruptionIds: ['rhine-low-water-kaub'] },
      ],
    },
    RADAR_ZONES,
  );
  assert.deepEqual(links, { hormuz: ['strait-of-hormuz-closure'], 'port-la-long-beach': ['la-long-beach-watchmen-strike-risk'] }, 'prefixes reconciled, duplicates removed, places with no zone left out');
  console.log('PASS zoneDisruptionLinks: research place ids matched to radar zones');

  // --- 9. Collectors with mock fetch and a fake socket --------------------------------
  const dtTable = ships.createShipTable();
  const dtRun = await collectors.collectDigitraffic(dtTable, {
    withVessels: false,
    windowSeconds: 900,
    fetchImpl: (async () => json({ features: [{ mmsi: 230000001, geometry: { coordinates: [24.9, 60.1] }, properties: { sog: 3, timestampExternal: Date.parse('2026-12-07T10:35:00Z') } }] })) as typeof fetch,
  });
  assert.equal(dtRun.status, 'ok');
  assert.equal(dtRun.records, 1);
  const dtFail = await collectors.collectDigitraffic(dtTable, { withVessels: false, windowSeconds: 900, fetchImpl: (async () => json({}, 503)) as typeof fetch });
  assert.equal(dtFail.status, 'failed');
  assert.match(dtFail.note!, /HTTP 503/);

  let calls = 0;
  const limited = await collectors.collectAdsbLol({ types: ['B77L'], pauseMs: 0, fetchImpl: (async () => { calls += 1; return json({}, 429); }) as typeof fetch });
  assert.equal(calls, 1, 'stops at the first 429');
  assert.equal(limited.run.status, 'failed');
  const seenUrls: string[] = [];
  const good = await collectors.collectAdsbLol({
    types: ['B77L'], pauseMs: 0,
    fetchImpl: (async (url: string) => { seenUrls.push(url); return json({ now, ac: [{ hex: 'abc123', lat: 35.04, lon: -89.98, category: 'A5', seen_pos: 1 }] }); }) as unknown as typeof fetch,
  });
  assert.equal(good.aircraft.length, 1, 'the same aircraft from many queries is one row');
  assert.ok(seenUrls.some((u) => u.endsWith('/type/B77L')) && seenUrls.some((u) => u.endsWith('/sqk/7700')));

  const off = await collectors.collectOpenSky(undefined, CANARY_SECRET);
  assert.equal(off.run.status, 'off', 'OpenSky needs both values');

  const socket = new FakeSocket();
  const logs: string[] = [];
  const aisTable = ships.createShipTable();
  const handle = collectors.startAisStream({ key: CANARY_KEY, table: aisTable, scope: 'zones', socketFactory: () => socket as unknown as WebSocket, log: (l) => logs.push(l) });
  socket.dispatchEvent(new Event('open'));
  const sub = JSON.parse(socket.sent[0]);
  assert.equal(sub.APIKey, CANARY_KEY, 'the key goes in the subscription');
  assert.ok(sub.BoundingBoxes.length > 1, 'zones scope subscribes to the zone boxes');
  socket.emit({ error: `Api Key ${CANARY_KEY} is not valid` });
  const refused = handle.takeRun(900);
  assert.equal(refused.status, 'failed');
  socket.emit({ MessageType: 'PositionReport', MetaData: meta, Message: { PositionReport: { Sog: 12, NavigationalStatus: 0 } } });
  const heard = handle.takeRun(900);
  assert.equal(heard.status, 'ok');
  assert.equal(heard.records, 1);
  handle.close();

  // --- 10. Snapshot assembly, and no secret anywhere ------------------------------------
  const assembled = assembleSnapshot({
    generatedAt: '2026-12-07T10:40:00.000Z',
    zones: RADAR_ZONES,
    runs: [refused, dtRun, good.run, off.run],
    ships: [...aisTable.ships(ISO(0)), ...dtTable.ships(ISO(0))],
    aircraft: good.aircraft,
    history: [],
    cargoList: list,
  });
  const text = JSON.stringify(assembled.snapshot) + JSON.stringify(logs);
  for (const secret of [CANARY_KEY, CANARY_SECRET]) assert.ok(!text.includes(secret), `secret ${secret} leaked`);
  assert.equal(assembled.snapshot.attribution.length, 2, 'attribution only from sources that answered (Digitraffic, adsb.lol)');
  assert.ok(assembled.snapshot.attribution.some((a) => a.includes('digitraffic')));
  assert.ok(assembled.newHistory.length > 0, 'a real refresh writes history');
  assert.equal(assembleSnapshot({ generatedAt: at, sample: true, zones: RADAR_ZONES, runs: [dtRun], ships: [], aircraft: [], history: [], cargoList: null }).newHistory.length, 0, 'a sample never writes history');
  assert.equal(assembled.snapshot.zoneStats.find((s) => s.zoneId === 'hormuz')?.shipsHeard, null, 'the AIS run failed, so Hormuz is unknown');
  console.log('PASS collectors and snapshot: mock feeds, 429 stop, socket refusal, no secret in output');

  // --- 11. Store ------------------------------------------------------------------------
  const cfg = store.readConfig({ RADAR_REFRESH_SECONDS: '5', RADAR_PORT: 'abc', RADAR_ADSB_TYPES: 'b77l, ;drop, A332', RADAR_AIS_SCOPE: 'nope' }, '/srv');
  assert.equal(cfg.refreshSeconds, 120, 'never faster than 2 minutes');
  assert.equal(store.readConfig({}, '/srv').refreshSeconds, 1_200, 'refreshes every 20 minutes by default');
  assert.equal(store.readConfig({}, '/srv').appPage, undefined, 'no page served unless asked');
  assert.equal(store.readConfig({ RADAR_APP_PAGE: 'app/index.html' }, '/srv').appPage, path.resolve('/srv', 'app/index.html'));
  assert.equal(cfg.port, 8787);
  assert.deepEqual(cfg.adsbTypes, ['B77L', 'A332']);
  assert.equal(cfg.aisScope, 'world');
  assert.equal(cfg.dataDir, path.resolve('/srv', '.radar'));
  const dir = await mkdtemp(path.join(tmpdir(), 'radar-'));
  try {
    await store.appendHistory(dir, [row(atMs, 40, 20), row(atMs - 40 * DAY, 40, 20)]);
    await writeFile(path.join(dir, 'history', '2026-12-07.jsonl'), '{not json\n', { flag: 'a' });
    const loaded = await store.loadHistory(dir, new Date(at));
    assert.equal(loaded.rows.length, 1, 'older than 35 days is not loaded');
    assert.equal(loaded.skipped, 1, 'damaged line skipped');
    await store.writeLatest(dir, assembled.snapshot);
    assert.equal(JSON.parse(await readFile(path.join(dir, 'latest.json'), 'utf8')).schema, 'novus-trade-radar/1');
    const none = await store.loadResearch(undefined, RADAR_ZONES);
    assert.equal(none.cargoList, null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  console.log('PASS store: config limits, history round trip, damaged lines, atomic latest.json');

  // --- 12. The public snapshot and the upload ------------------------------------------
  const pub = await import('@/lib/radar/public');
  const publishLib = await import('../radar/publish');
  const { readPublicRadar, radarSnapshotUrl } = await import('@/lib/radar/read-public');
  type RadarSnapshot = import('@/lib/radar/types').RadarSnapshot;

  const full: RadarSnapshot = {
    ...assembled.snapshot,
    sources: assembled.snapshot.sources.map((src) => ({ ...src, status: 'ok' as const, latestDataAt: src.id === 'aisstream' ? '2026-12-07T10:39:00.000Z' : '2026-12-07T10:35:00.000Z', records: 5 })),
    ships: [
      { ...ship('hormuz', 12, 1), destination: 'FUJAIRAH', imo: 9300001, callsign: 'ABC1', draughtM: 14.2, cargoGuess: { cargo: 'crude oil', confidence: 'low', basis: 'test', listSource: 'test' } },
      { ...ship('hormuz', 0, 2), shipType: 35, name: 'NAVAL TEST', source: 'digitraffic' as const, lat: 60.123456, lon: 24.987654 },
      { ...ship('hormuz', 9, 3), name: 'BALTIC TEST', source: 'digitraffic' as const, destination: 'HELSINKI' },
    ],
    flags: [
      { id: 'f1', kind: 'transit-drop', zoneId: 'hormuz', level: 'watch', title: 'Fewer ships moving than usual through Strait of Hormuz', detectedAt: '2026-12-07T10:39:00.000Z', evidence: { metric: 'ships under way', observed: 10, baseline: 40, baselineMethod: 'm', changePct: -75, window: { from: null, to: null }, sourceIds: ['aisstream'] }, caveats: ['c'], relatedDisruptionIds: [] },
      { id: 'f2', kind: 'emergency-squawk', zoneId: null, level: 'warning', title: 'An aircraft is squawking 7700', detectedAt: '2026-12-07T10:39:00.000Z', evidence: { metric: 'squawk', observed: 7700, baseline: null, baselineMethod: null, changePct: null, window: { from: null, to: null }, sourceIds: ['adsblol'] }, caveats: [], relatedDisruptionIds: [] },
      { id: 'f3', kind: 'source-gap', zoneId: null, level: 'watch', title: 'Feed digitraffic returned far less than usual', detectedAt: '2026-12-07T10:35:00.000Z', evidence: { metric: 'records', observed: 1, baseline: 100, baselineMethod: 'm', changePct: -99, window: { from: null, to: null }, sourceIds: ['digitraffic'] }, caveats: [], relatedDisruptionIds: [] },
    ],
    zoneStats: [
      { zoneId: 'hormuz', from: null, to: null, shipsHeard: 3, underway: 2, stationary: 1, speedUnknown: 0, byCategory: { tanker: 3 }, aircraftHeard: null, sourceIds: ['aisstream'] },
      { zoneId: 'air-memphis', from: null, to: null, shipsHeard: null, underway: null, stationary: null, speedUnknown: null, byCategory: null, aircraftHeard: 4, sourceIds: ['adsblol'] },
    ],
  };

  assert.deepEqual([...pub.publishedSourceIds()].sort(), ['digitraffic'], 'only feeds whose terms allow it, by default');
  assert.deepEqual([...pub.publishedSourceIds(['aisstream', 'opensky'])].sort(), ['aisstream', 'digitraffic'], 'OpenSky is never published, whatever the list says');
  assert.deepEqual(pub.parsePublishAlso(' AISStream, nonsense ,adsblol'), ['aisstream', 'adsblol']);

  const p0 = pub.toPublicSnapshot(full);
  assert.equal(p0.schema, 'novus-trade-radar-public/1');
  assert.deepEqual(p0.ships.map((x) => x.source), ['digitraffic', 'digitraffic'], 'AISStream ships stay home until the founders clear it');
  assert.equal(p0.zoneStats.find((z) => z.zoneId === 'hormuz')?.shipsHeard, null, 'a count fed by an unpublished source is unknown, not smaller');
  assert.equal(p0.zoneStats.find((z) => z.zoneId === 'air-memphis')?.aircraftHeard, null);
  assert.deepEqual(p0.flags.map((f) => f.id), ['f3'], 'only flags resting wholly on published sources');
  assert.equal(p0.dataAsOf, '2026-12-07T10:35:00.000Z', 'data time from published sources only');
  assert.equal(p0.sources.find((x) => x.id === 'aisstream')?.published, false);
  assert.equal(p0.sources.find((x) => x.id === 'aisstream')?.records, 0);
  assert.ok(p0.attribution.every((a) => a.includes('digitraffic')));
  assert.deepEqual(p0.aircraft, [], 'aircraft are never identified');
  const naval = p0.ships.find((x) => x.shipType === 35)!;
  assert.equal(naval.name, null, 'military names withheld');
  assert.equal(naval.nameWithheld, true);
  assert.deepEqual([naval.lat, naval.lon], [60.1235, 24.9877], 'positions rounded to 4 places');

  const p1 = pub.toPublicSnapshot(full, { alsoPublish: ['aisstream'] });
  assert.equal(p1.ships.length, 3);
  assert.equal(p1.zoneStats.find((z) => z.zoneId === 'hormuz')?.shipsHeard, 3);
  assert.deepEqual(p1.flags.map((f) => f.id).sort(), ['f1', 'f3']);
  assert.equal(p1.dataAsOf, '2026-12-07T10:39:00.000Z');
  const body1 = pub.serializePublicSnapshot(p1);
  for (const banned of ['FUJAIRAH', 'HELSINKI', 'crude oil', 'cargoGuess', 'destination', 'callsign', 'draughtM', '9300001', 'NAVAL TEST']) {
    assert.ok(!body1.includes(banned), `${banned} must not leave the machine`);
  }
  assert.ok(pub.isPublicSnapshot(JSON.parse(body1)));
  assert.equal(pub.toPublicSnapshot(full, { alsoPublish: ['aisstream'], shipsCap: 1 }).ships[0].sog, 12, 'a cap keeps moving ships first');
  assert.equal(pub.toPublicSnapshot(full, { alsoPublish: ['aisstream'], shipsCap: 1 }).limits.shipsLeftOut, 2);
  assert.throws(() => pub.serializePublicSnapshot(p1, 100), /over the 100-byte limit/);

  const pubDir = await mkdtemp(path.join(tmpdir(), 'radar-pub-'));
  try {
    const off = await publishLib.publishSnapshot(full, { blobToken: undefined, publishAlso: [], dataDir: pubDir }, { put: async () => assert.fail('no token, no upload') });
    assert.equal(off.status, 'not-configured');
    assert.equal(off.url, null);
    assert.ok(pub.isPublicSnapshot(JSON.parse(await readFile(path.join(pubDir, 'public-snapshot.json'), 'utf8'))), 'local copy written for checking');

    const calls: { pathname: string; options: Record<string, unknown> }[] = [];
    const on = await publishLib.publishSnapshot(full, { blobToken: CANARY_KEY, publishAlso: [], dataDir: pubDir }, {
      put: async (pathname, body, options) => {
        calls.push({ pathname, options });
        assert.ok(!body.includes(CANARY_KEY), 'the token never goes into the file');
        return { url: 'https://abc123.public.blob.vercel-storage.com/trade-radar/snapshot.json' };
      },
    });
    assert.equal(on.status, 'uploaded');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].pathname, 'trade-radar/snapshot.json');
    assert.equal(calls[0].options.access, 'public');
    assert.equal(calls[0].options.addRandomSuffix, false, 'one fixed address');
    assert.equal(calls[0].options.allowOverwrite, true);
  } finally {
    await rm(pubDir, { recursive: true, force: true });
  }

  const cfgPub = store.readConfig({ RADAR_BLOB_TOKEN: ' tok ', RADAR_PUBLISH_SECONDS: '60', RADAR_PUBLISH_ALSO: 'aisstream' }, '/srv');
  assert.equal(cfgPub.blobToken, 'tok');
  assert.equal(cfgPub.publishSeconds, 3_600, 'never more than hourly');
  assert.deepEqual(cfgPub.publishAlso, ['aisstream']);
  assert.equal(store.readConfig({}, '/srv').publishSeconds, 10_800, 'every 3 hours by default');
  assert.equal(store.readConfig({}, '/srv').blobToken, undefined);

  assert.equal(radarSnapshotUrl('https://abc123.public.blob.vercel-storage.com/trade-radar/snapshot.json'), 'https://abc123.public.blob.vercel-storage.com/trade-radar/snapshot.json');
  assert.equal(radarSnapshotUrl('http://abc123.public.blob.vercel-storage.com/x.json'), null, 'https only');
  assert.equal(radarSnapshotUrl('https://example.com/x.json'), null, 'Vercel Blob only');
  assert.equal(radarSnapshotUrl('https://evil.example/?h=.public.blob.vercel-storage.com'), null);
  assert.equal(radarSnapshotUrl(''), null);
  const prevUrl = process.env.RADAR_SNAPSHOT_URL;
  try {
    delete process.env.RADAR_SNAPSHOT_URL;
    assert.equal((await readPublicRadar(async () => assert.fail('no address, no fetch'))).status, 'unavailable');
    process.env.RADAR_SNAPSHOT_URL = 'https://abc123.public.blob.vercel-storage.com/trade-radar/snapshot.json';
    const good2 = await readPublicRadar(async () => json(JSON.parse(body1)));
    assert.equal(good2.status, 'ok');
    assert.equal((await readPublicRadar(async () => json({ schema: 'other' }))).status, 'unavailable', 'wrong shape is not shown');
    assert.equal((await readPublicRadar(async () => json({}, 404))).status, 'unavailable');
    assert.equal((await readPublicRadar(async () => { throw new Error('down'); })).status, 'unavailable');
  } finally {
    if (prevUrl === undefined) delete process.env.RADAR_SNAPSHOT_URL;
    else process.env.RADAR_SNAPSHOT_URL = prevUrl;
  }
  console.log('PASS public snapshot: only cleared feeds, no cargo or destinations, names withheld, no upload without a token');

  console.log('\nAll Trade Radar tests passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
