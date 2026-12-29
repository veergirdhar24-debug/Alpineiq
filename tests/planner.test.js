const test = require('node:test');
const assert = require('node:assert/strict');
const planner = require('../src/planner.js');

const prefs = { maxLevel: 'black', groomed: 'prefer', moguls: 'neutral', trees: 'neutral' };
const run = (name, level, groomed) => ({ name, level, groomed, moguls: null, trees: null, miles: 1 });
const groups = [
  run('Easy Street', 'green', true), run('Cruiser', 'blue', true), run('Bumpy Blue', 'blue', false),
  run('Steep One', 'black', true), run('Steep Two', 'black', false), run('Cliff', 'double', null),
  run('Mystery', 'unknown', null), { name: '', level: 'blue', groomed: true, miles: 1 }
];

test('a day never includes a run above the limit, unmapped or unnamed', () => {
  const day = planner.buildDay(groups, prefs, 'full');
  const names = [].concat(day.warmup, day.main, day.finish).map((g) => g.name);
  assert.ok(!names.includes('Cliff') && !names.includes('Mystery') && !names.includes(''));
  assert.equal(new Set(names).size, names.length);
});

test('warm-up uses the easiest level and the main part leads with the best score', () => {
  const day = planner.buildDay(groups, prefs, 'short');
  assert.deepEqual(day.warmup.map((g) => g.name), ['Easy Street']);
  assert.equal(day.main[0].name, 'Steep One');
  assert.ok(day.finish.every((g) => g.level !== 'black'));
});

test('no eligible run means no plan', () => {
  assert.equal(planner.buildDay([run('Cliff', 'double', null)], prefs, 'half'), null);
  assert.equal(planner.buildDay([], prefs, 'half'), null);
});

test('one level only still gives a main list and explains the missing warm-up', () => {
  const day = planner.buildDay([run('A', 'black', true), run('B', 'black', false)], prefs, 'half');
  assert.equal(day.warmup.length, 0);
  assert.equal(day.main.length, 2);
  assert.match(day.notes[0], /same level/);
});

test('facts for the assistant carry only plan data', () => {
  const day = planner.buildDay(groups, prefs, 'short');
  const facts = planner.toFacts(day, { name: 'Testville' }, 'Colorado', prefs, { free: { name: 'Lot A', dist: 0.44 } });
  assert.equal(facts.resort, 'Testville');
  assert.equal(facts.runs[0].part, 'warmup');
  assert.deepEqual(facts.freeParking, { name: 'Lot A', miles: 0.4 });
  assert.equal(facts.paidParking, null);
});

test('the hotel shortlist is named places, closest first, with distance to a stop', () => {
  const pois = [
    { kind: 'hotel', name: 'Far Inn', dist: 2.44, pt: [-106.8, 40.49], website: '', lodging: { type: 'motel', stars: null, features: [] } },
    { kind: 'hotel', name: '', dist: 0.1, pt: [-106.8, 40.451], website: '' },
    { kind: 'hotel', name: 'Base Lodge', dist: 0.21, pt: [-106.8, 40.453], website: 'https://example.com/', lodging: { type: 'hotel', stars: 4, features: ['pool'] } },
    { kind: 'bus', name: 'Stop', dist: 0.2, pt: [-106.8, 40.4531] }, { kind: 'free', name: 'Lot', dist: 0.3, pt: [-106.8, 40.46] }
  ];
  const list = planner.hotelShortlist(pois);
  assert.deepEqual(list.map((h) => h.name), ['Base Lodge', 'Far Inn']);
  assert.equal(list[0].baseMiles, 0.2);
  assert.ok(list[0].busMiles < 0.05);
  const facts = planner.hotelFacts(list, { name: 'Testville' }, 'Colorado', 'a pool');
  assert.equal(facts.mode, 'hotel');
  assert.equal(facts.hotels[0].website, true);
  assert.equal(facts.hotels[0].pt, undefined);
  assert.equal(planner.hotelShortlist([{ kind: 'hotel', name: 'Solo', dist: 1, pt: [0, 0] }])[0].busMiles, null);
});
