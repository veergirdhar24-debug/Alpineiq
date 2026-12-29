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
  assert.match(user.content, /Cruiser \(blue\).*lift to reach it: not known/);
  const withLift = buildMessages(clean(Object.assign({}, good, { runs: [Object.assign({}, good.runs[0], { lift: 'Super Bee' })] })))[1];
  assert.match(withLift.content, /lift to reach it: Super Bee/);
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
  const info = await worker.fetch(new Request('https://example.test/'), env);
  assert.equal(info.status, 200);
  assert.equal((await info.json()).aiAttached, true);
  assert.equal((await worker.fetch(new Request('https://example.test/', { method: 'PUT' }), env)).status, 405);
  assert.equal((await worker.fetch(post('not json'), env)).status, 400);
  assert.equal((await worker.fetch(post({ resort: 'X' }), env)).status, 400);
  assert.equal((await worker.fetch(post('x'.repeat(9000)), env)).status, 413);
  const failed = await worker.fetch(post(good), env);
  assert.equal(failed.status, 503);
  assert.match((await failed.json()).detail, /gemma.*quota.*llama.*quota/);
  assert.match((await (await worker.fetch(post(good), {})).json()).detail, /no AI binding/);
  assert.equal((await worker.fetch(new Request('https://example.test/', { method: 'OPTIONS' }), env)).status, 204);
});

const hotelReq = { mode: 'hotel', resort: 'Testville', state: 'Colorado', wish: 'close to lifts with a pool, under $200',
  hotels: [{ name: 'Far Inn', type: 'motel', baseMiles: 2.4, busMiles: null, features: [], stars: null, website: false },
    { name: 'Base Lodge', type: 'hotel', baseMiles: 0.2, busMiles: 0.05, features: ['pool', 'jacuzzi with champagne'], stars: 4, website: true }] };

test('hotel requests keep the wish and only known features', async () => {
  const { cleanHotel, buildHotelMessages } = await load();
  const f = cleanHotel(hotelReq);
  assert.equal(f.hotels.length, 2);
  assert.deepEqual(f.hotels[1].features, ['pool']);
  assert.equal(f.wish, 'close to lifts with a pool, under $200');
  const [system, user] = buildHotelMessages(f);
  assert.match(system.content, /never state or guess/);
  assert.match(user.content, /2\. Base Lodge \| hotel \| 0\.2 miles/);
  assert.match(user.content, /1\. Far Inn .* stop: not known .* none recorded/);
  assert.equal(cleanHotel(Object.assign({}, hotelReq, { wish: '' })), null);
  assert.equal(cleanHotel(Object.assign({}, hotelReq, { hotels: [] })), null);
});

test('the pick is read from the first line and checked against the list', async () => {
  const { readPick } = await load();
  assert.deepEqual(readPick('PICK: 2\nBase Lodge is closest.', 2), { pick: 1, text: 'Base Lodge is closest.' });
  assert.deepEqual(readPick('PICK: 9\nMade up.', 2), { pick: null, text: 'Made up.' });
  assert.deepEqual(readPick('I like Base Lodge.', 2), { pick: null, text: 'I like Base Lodge.' });
});

test('the worker answers a hotel request with a pick and a reason', async () => {
  const worker = (await load()).default;
  let seen;
  const res = await worker.fetch(post(hotelReq), { AI: { run: async (m, input) => { seen = input; return { response: 'PICK: 2\nBase Lodge has a pool. Price is not known.' }; } } });
  assert.deepEqual(await res.json(), { pick: 1, text: 'Base Lodge has a pool. Price is not known.' });
  assert.equal(seen.max_tokens, 500);
  assert.equal((await worker.fetch(post({ mode: 'hotel', resort: 'X' }), {})).status, 400);
});

test('a second model is used when the first fails or returns nothing', async () => {
  const worker = (await load()).default;
  const used = [];
  const env = { AI: { run: async (model) => { used.push(model); if (used.length === 1) throw new Error('model not found'); if (used.length === 2) return { response: '' }; return { response: 'Third time lucky.' }; } } };
  assert.equal((await (await worker.fetch(post(good), env)).json()).text, 'Third time lucky.');
  assert.equal(used.length, 3);
});

test('text is found in every reply shape', async () => {
  const { readText } = await load();
  assert.equal(readText({ response: ' a ' }), 'a');
  assert.equal(readText({ choices: [{ message: { content: 'b' } }] }), 'b');
  assert.equal(readText({ choices: [{ message: { content: [{ type: 'text', text: 'c' }] } }] }), 'c');
  assert.equal(readText({ result: { response: 'd' } }), 'd');
  assert.equal(readText({ output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: 'e' }] }] }), 'e');
  assert.equal(readText({ usage: {} }), '');
});
