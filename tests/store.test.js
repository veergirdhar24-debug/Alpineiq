const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store.js');

const fake = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; };

test('answers survive a save and load', () => {
  const s = fake();
  assert.equal(store.save({ surveyDone: true, homeState: 'co', maxLevel: 'black', trees: 'prefer' }, s), true);
  const p = store.load(s);
  assert.equal(p.homeState, 'CO');
  assert.equal(p.maxLevel, 'black');
  assert.equal(p.trees, 'prefer');
  assert.equal(p.groomed, 'neutral');
});

test('bad stored values fall back to defaults', () => {
  const p = store.normalize({ maxLevel: 'triple', groomed: 'always', surveyDone: 'yes' });
  assert.equal(p.maxLevel, 'blue');
  assert.equal(p.groomed, 'neutral');
  assert.equal(p.surveyDone, false);
});

test('a browser that blocks storage reports the failure', () => {
  assert.equal(store.save({}, { setItem: () => { throw new Error('blocked'); } }), false);
  assert.equal(store.load({ getItem: () => { throw new Error('blocked'); } }).surveyDone, false);
});

test('confirmation is asked after 90 days and respects a snooze', () => {
  const now = 200 * store.DAY;
  const p = { surveyDone: true, confirmedAt: now - 91 * store.DAY, snoozedUntil: null };
  assert.equal(store.needsConfirm(p, now), true);
  assert.equal(store.needsConfirm(Object.assign({}, p, { snoozedUntil: now + store.DAY }), now), false);
  assert.equal(store.needsConfirm(Object.assign({}, p, { confirmedAt: now - 10 * store.DAY }), now), false);
  assert.equal(store.needsConfirm({ surveyDone: false, confirmedAt: 1 }, now), false);
});
