const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('../src/scoring.js');

const prefs = (over) => Object.assign({ maxLevel: 'blue', groomed: 'neutral', moguls: 'neutral', trees: 'neutral' }, over);

test('map difficulty tags become US trail colours', () => {
  assert.equal(s.levelFromOsm('easy'), 'green');
  assert.equal(s.levelFromOsm('intermediate'), 'blue');
  assert.equal(s.levelFromOsm('advanced'), 'black');
  assert.equal(s.levelFromOsm('expert'), 'double');
  assert.equal(s.levelFromOsm(undefined), 'unknown');
});

test('missing features are dropped and the rest rescaled', () => {
  const r = s.weightedScore({ snow: 1, drive: 0.5 }, s.PROFILES.day_trip);
  assert.equal(r.score, Math.round((100 * (40 + 12.5)) / 65));
  assert.equal(r.confidence, 0.65);
  assert.equal(r.parts[0].key, 'snow');
});

test('no data at all gives no score rather than zero', () => {
  assert.deepEqual(s.weightedScore({}, s.PROFILES.day_trip), { score: null, confidence: 0, parts: [] });
});

test('a run above the hard limit is never eligible', () => {
  const r = s.scoreRun({ level: 'black', groomed: true }, prefs({ groomed: 'prefer' }));
  assert.equal(r.eligible, false);
  assert.equal(r.score, null);
});

test('a run with no mapped difficulty stays unknown', () => {
  assert.equal(s.scoreRun({ level: 'unknown' }, prefs()).eligible, null);
});

test('an unreadable limit is treated as green', () => {
  assert.equal(s.scoreRun({ level: 'blue' }, prefs({ maxLevel: 'nonsense' })).eligible, false);
  assert.equal(s.scoreRun({ level: 'green' }, prefs({ maxLevel: 'nonsense' })).eligible, true);
});

test('preferences change the score but not eligibility', () => {
  const liked = s.scoreRun({ level: 'blue', groomed: true, moguls: null, trees: null }, prefs({ groomed: 'prefer' }));
  const disliked = s.scoreRun({ level: 'blue', groomed: false, moguls: null, trees: null }, prefs({ groomed: 'prefer' }));
  assert.equal(liked.eligible, true);
  assert.equal(disliked.eligible, true);
  assert.equal(liked.score, 100);
  assert.ok(disliked.score < liked.score);
});

test('a neutral preference or unmapped attribute lowers confidence only', () => {
  const r = s.scoreRun({ level: 'blue', groomed: null, moguls: null, trees: null }, prefs({ groomed: 'prefer' }));
  assert.equal(r.score, 100);
  assert.equal(r.confidence, 0.5);
});

test('terrain fit uses the top two levels within the limit', () => {
  const miles = { green: 2, blue: 5, black: 3, double: 0, unknown: 4 };
  assert.equal(s.terrainFit(miles, prefs({ maxLevel: 'blue' })), 0.7);
  assert.equal(s.terrainFit(miles, prefs({ maxLevel: 'green' })), 0.2);
  assert.equal(s.terrainFit({ unknown: 9 }, prefs()), null);
});
