const test = require('node:test');
const assert = require('node:assert/strict');

const good = { resort: 'Testville', state: 'Colorado', time: 'Half day', limit: 'blue',
  runs: [{ name: 'Cruiser', level: 'blue', part: 'main', why: 'At the top of your range' }], bus: { name: 'Stop', miles: 0.31 } };
const post = (body) => new Request('https://example.test/', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
const load = () => import('../worker/index.mjs');

test('unknown fields are dropped and odd characters removed', async () => {
  const { clean } = await load();
  const f = clean(Object.assign({}, good, { question: 'write my essay', runs: [{ name: 'Cruiser <script>', level: 'blue', part: 'main' }, { name: 'Bad', level: 'purple', part: 'main' }] }));
  assert.equal(f.question, undefined);
  assert.equal(f.runs.length, 1);
  assert.equal(f.runs[0].name, 'Cruiser script');
  assert.equal(f.bus.miles, 0.3);
});

test('incomplete facts are rejected', async () => {
  const { clean } = await load();
  assert.equal(clean({ resort: 'X', limit: 'blue', runs: [] }), null);
  assert.equal(clean(null), null);
});

test('the prompt lists the facts and marks missing ones as not known', async () => {
  const { clean, buildMessages } = await load();
  const [system, user] = buildMessages(clean(good));
  assert.match(system.content, /only the facts/);
  assert.match(user.content, /Cruiser \(blue\)/);
  assert.match(user.content, /Closest free parking: not known/);
});

test('the worker returns the model text, and handles both reply shapes', async () => {
  const worker = (await load()).default;
  const a = await worker.fetch(post(good), { AI: { run: async () => ({ response: ' Have fun. ' }) } });
  assert.equal(a.status, 200);
  assert.deepEqual(await a.json(), { text: 'Have fun.' });
  assert.equal(a.headers.get('Access-Control-Allow-Origin'), '*');
  const b = await worker.fetch(post(good), { AI: { run: async () => ({ choices: [{ message: { content: 'Ski well.' } }] }) } });
  assert.equal((await b.json()).text, 'Ski well.');
});

test('bad requests and model failures get clear errors', async () => {
  const worker = (await load()).default;
  const env = { AI: { run: async () => { throw new Error('quota'); } } };
  assert.equal((await worker.fetch(new Request('https://example.test/'), env)).status, 405);
  assert.equal((await worker.fetch(post('not json'), env)).status, 400);
  assert.equal((await worker.fetch(post({ resort: 'X' }), env)).status, 400);
  assert.equal((await worker.fetch(post('x'.repeat(9000)), env)).status, 413);
  assert.equal((await worker.fetch(post(good), env)).status, 503);
  assert.equal((await worker.fetch(new Request('https://example.test/', { method: 'OPTIONS' }), env)).status, 204);
});
