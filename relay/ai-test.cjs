const assert = require('assert');
global.window = { CONFIG: { relay: 'https://x.test' } };
const run = async (script, budget) => {
  let calls = 0;
  global.fetch = async () => { calls++; return script[Math.min(calls - 1, script.length - 1)](); };
  delete require.cache[require.resolve(require('path').join(__dirname, '..', 'ai.js'))];
  require(require('path').join(__dirname, '..', 'ai.js'));
  return [await window.AI.ask({}, budget), calls];
};
(async () => {
  const ok = () => ({ ok: true, status: 200, json: async () => ({ text: 'hi' }) });
  const bad = (s) => () => ({ ok: false, status: s });
  assert.deepStrictEqual(await run([ok], 25000), [{ text: 'hi' }, 1]);
  assert.deepStrictEqual(await run([bad(503), ok], 25000), [{ text: 'hi' }, 2]);
  assert.deepStrictEqual(await run([bad(403)], 25000), [null, 1]);
  const [r, n] = await run([bad(503)], 25000);
  assert.strictEqual(r, null); assert.strictEqual(n, 4);
  console.log('ai ok');
})();
