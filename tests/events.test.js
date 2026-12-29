const test = require('node:test');
const assert = require('node:assert/strict');
const events = require('../src/events.js');

const copper = { name: 'Copper Mountain', lat: 39.502, lon: -106.151 };
const el = (name, website) => ({ type: 'way', id: 1, tags: { name, website } });

test('the query looks for named ski areas around the resort', () => {
  const q = events.buildQuery(copper);
  assert.ok(q.includes('winter_sports') && q.includes('around:8000,39.5020,-106.1510') && q.includes('out tags'));
});

test('the website comes from the ski area whose name matches', () => {
  const found = events.pickWebsite([el('Frisco Nordic Center', 'frisconordic.example'), el('Copper Mountain Resort', 'www.coppercolorado.example/')], copper);
  assert.equal(found.url, 'https://www.coppercolorado.example/');
});

test('no matching name or an unsafe link means no website, not a guess', () => {
  assert.equal(events.pickWebsite([el('Frisco Nordic Center', 'frisconordic.example')], copper), null);
  assert.equal(events.pickWebsite([el('Copper Mountain', 'javascript:alert(1)')], copper), null);
  assert.equal(events.pickWebsite([el('Copper Mountain', '')], copper), null);
  assert.equal(events.pickWebsite([], copper), null);
  assert.equal(events.pickWebsite([el('Ski Area', 'generic.example')], { name: 'Ski Cooper' }), null);
});

test('the search link names the resort and state', () => {
  assert.equal(events.searchUrl(copper, 'Colorado'), 'https://www.google.com/search?q=Copper%20Mountain%20Colorado%20ski%20resort%20events%20calendar');
});
