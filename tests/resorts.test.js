const test = require('node:test');
const assert = require('node:assert/strict');
const { resorts, states } = require('../src/data/resorts.js');

// Rough outer boxes: [west, east, south, north]. They catch typos, not small errors.
const BOX = {
  CO: [-109.1, -102.0, 36.9, 41.1], UT: [-114.1, -109.0, 36.9, 42.1], CA: [-124.5, -114.1, 32.5, 42.1],
  WY: [-111.1, -104.0, 40.9, 45.1], MT: [-116.1, -104.0, 44.3, 49.1], ID: [-117.3, -111.0, 41.9, 49.1],
  WA: [-124.8, -116.9, 45.5, 49.1], OR: [-124.6, -116.4, 41.9, 46.3], NM: [-109.1, -103.0, 31.3, 37.1],
  VT: [-73.5, -71.4, 42.7, 45.1]
};

test('there are ten states and every resort belongs to one', () => {
  assert.equal(Object.keys(states).length, 10);
  for (const r of resorts) assert.ok(states[r.state], r.name);
});

test('resort ids are unique and usable in a link', () => {
  const ids = resorts.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('every resort sits inside its own state', () => {
  for (const r of resorts) {
    const [w, e, s, n] = BOX[r.state];
    assert.ok(r.lon > w && r.lon < e && r.lat > s && r.lat < n, r.name + ' is outside ' + r.state);
  }
});
