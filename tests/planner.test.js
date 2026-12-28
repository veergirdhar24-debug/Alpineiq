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
