// 用假的 Gemini 回應測中繼站，不需要金鑰
import assert from 'node:assert';
import worker from './worker.mjs';

const env = { ALLOWED_ORIGIN: 'https://a.example', GEMINI_API_KEY: 'test-key', GEMINI_MODEL: 'test-model' };
let sent;
const answer = (text) => {
  globalThis.fetch = async (url, init) => {
    sent = { url, init };
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
  };
};
const call = (body, origin = env.ALLOWED_ORIGIN) =>
  worker.fetch(new Request('https://relay.example', { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) }), env);

answer('你好呀');
assert.deepStrictEqual(await (await call({ kind: 'chat', text: '嗨', context: {} })).json(), { text: '你好呀' });
assert.match(sent.url, /test-model:generateContent$/);
assert.strictEqual(sent.init.headers['x-goog-api-key'], 'test-key');

assert.strictEqual((await call({ kind: 'chat', text: '嗨' }, 'https://evil.example')).status, 403);
assert.strictEqual((await call({ kind: 'other' })).status, 400);
assert.strictEqual((await call({ kind: 'chat', text: 'x'.repeat(9000) })).status, 413);

const trip = { intro: 'a', moment: 'b', question: 'c', postcard: 'd' };
answer(JSON.stringify(trip));
assert.deepStrictEqual(await (await call({ kind: 'trip', place: '日月潭', mood: '開心' })).json(), trip);
answer('不是 JSON');
assert.strictEqual((await call({ kind: 'trip' })).status, 502);
// 第一個模型忙碌時，改用第二個
const urls = [];
globalThis.fetch = async (url) => {
  urls.push(url);
  return url.includes('busy-model')
    ? new Response('{}', { status: 503 })
    : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '備用成功' }] } }] }));
};
env.GEMINI_MODEL = 'busy-model, good-model';
assert.deepStrictEqual(await (await call({ kind: 'chat', text: '嗨' })).json(), { text: '備用成功' });
assert.strictEqual(urls.length, 2);
globalThis.fetch = async () => new Response('{}', { status: 403 });
assert.strictEqual((await call({ kind: 'chat', text: '嗨' })).status, 502);
// 搜尋功能被拒絕時，退回不搜尋
const bodies = [];
globalThis.fetch = async (url, init) => {
  bodies.push(JSON.parse(init.body));
  return bodies.length === 1 ? new Response('{}', { status: 429 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '沒搜尋也能答' }] } }] }));
};
env.GEMINI_MODEL = 'm';
assert.deepStrictEqual(await (await call({ kind: 'chat', text: '嗨' })).json(), { text: '沒搜尋也能答' });
assert.ok(bodies[0].tools && !bodies[1].tools);
console.log('中繼站測試通過');
