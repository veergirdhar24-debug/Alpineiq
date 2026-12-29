const test = require('node:test');
const assert = require('node:assert/strict');
const osm = require('../src/osm.js');

const base = [-106.8, 40.45];
const way = (id, tags, pts) => ({ type: 'way', id, tags, geometry: pts.map(([lon, lat]) => ({ lon, lat })) });
const sample = [
  way(1, { 'piste:type': 'downhill', 'piste:difficulty': 'easy', name: 'Why Not', 'piste:grooming': 'classic' }, [[-106.8, 40.45], [-106.8, 40.46]]),
  way(2, { 'piste:type': 'downhill', 'piste:difficulty': 'advanced', name: 'Why Not' }, [[-106.8, 40.46], [-106.8, 40.47]]),
  way(3, { 'piste:type': 'downhill', name: 'Mystery' }, [[-106.81, 40.45], [-106.81, 40.46]]),
  way(4, { aerialway: 'chair_lift', name: 'Storm Peak Express' }, [[-106.79, 40.45], [-106.78, 40.46]]),
  way(5, { aerialway: 'station' }, [[-106.79, 40.45], [-106.79, 40.451]]),
  { type: 'node', id: 6, lon: -106.8, lat: 40.451, tags: { amenity: 'parking', fee: 'no', name: 'Meadows' } },
  { type: 'node', id: 7, lon: -106.8, lat: 40.47, tags: { amenity: 'parking', fee: 'no' } },
  { type: 'node', id: 8, lon: -106.8, lat: 40.452, tags: { amenity: 'parking', fee: 'yes' } },
  { type: 'node', id: 9, lon: -106.8, lat: 40.453, tags: { amenity: 'parking' } },
  { type: 'node', id: 10, lon: -106.8, lat: 40.454, tags: { amenity: 'parking', access: 'private' } },
  { type: 'node', id: 11, lon: -106.8, lat: 40.4505, tags: { highway: 'bus_stop', name: 'Gondola Transit Center' } },
  { type: 'node', id: 12, lon: -106.8, lat: 40.455, tags: { tourism: 'hotel', name: 'A Hotel', website: 'example.com/stay' } },
  { type: 'node', id: 13, lon: -106.8, lat: 40.456, tags: { tourism: 'hotel', name: 'Bad Link', website: 'javascript:alert(1)' } }
];

test('query asks for runs, lifts, parking, stops and hotels', () => {
  const q = osm.buildQuery(base);
  for (const part of ['piste:type', 'aerialway', 'parking', 'bus_stop', 'tourism']) assert.ok(q.includes(part));
});

test('runs, lifts and places are read from the map data', () => {
  const d = osm.parse(sample, base);
  assert.equal(d.runs.length, 3);
  assert.equal(d.lifts.length, 1);
  assert.equal(d.lifts[0].type, 'chair lift');
  assert.equal(d.runs[0].groomed, true);
  assert.equal(d.runs[1].groomed, null);
  assert.equal(d.runs[2].level, 'unknown');
  assert.ok(d.stats.milesByLevel.green > 0.6 && d.stats.milesByLevel.green < 0.8);
});

test('parking fee is free, paid or unknown, and private lots are skipped', () => {
  const kinds = osm.parse(sample, base).pois.filter((p) => p.kind !== 'hotel' && p.kind !== 'bus').map((p) => p.kind);
  assert.deepEqual(kinds, ['free', 'free', 'paid', 'unknown']);
});

test('the closest of each kind is flagged', () => {
  const d = osm.parse(sample, base);
  assert.equal(d.nearest.free.name, 'Meadows');
  assert.equal(d.nearest.bus.name, 'Gondola Transit Center');
  assert.equal(d.pois.filter((p) => p.nearest).length, 4);
  assert.equal(d.nearest.hotel, undefined);
});

test('hotel websites are kept only when they are ordinary web links', () => {
  const hotels = osm.parse(sample, base).pois.filter((p) => p.kind === 'hotel');
  assert.equal(hotels[0].website, 'https://example.com/stay');
  assert.equal(hotels[1].website, '');
  assert.deepEqual(hotels[0].lodging, { type: 'hotel', stars: null, features: [] });
  const tagged = osm.parse([{ type: 'node', id: 1, lon: -106.8, lat: 40.45, tags: { tourism: 'guest_house', name: 'G', stars: '3', swimming_pool: 'yes', sauna: 'no', internet_access: 'wlan', dog: 'yes' } }], base).pois[0];
  assert.deepEqual(tagged.lodging, { type: 'guest house', stars: 3, features: ['pool', 'wifi', 'pets allowed'] });
});

test('pieces of one run are joined and take the hardest difficulty', () => {
  const groups = osm.groupRuns(osm.parse(sample, base).runs);
  assert.equal(groups.length, 2);
  const whyNot = groups.find((g) => g.name === 'Why Not');
  assert.equal(whyNot.level, 'black');
  assert.ok(whyNot.miles > 1.3);
  assert.equal(whyNot.groomed, true);
});
