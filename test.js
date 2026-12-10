const assert = require('assert');
const G = require('./game.js');

const traits = { nickname: '阿嬤', color: '天空藍', hobby: '種花', comfort: '有人陪著說話' };
const high = G.QUESTIONS.map(([, key]) => (key === 1 ? 4 : 0));
const low = G.QUESTIONS.map(([, key]) => (key === 1 ? 0 : 4));
const mid = Array(20).fill(2);

assert.strictEqual(G.QUESTIONS.length, 20);
for (const f of 'EACNO') assert.strictEqual(G.QUESTIONS.filter((q) => q[0] === f).length, 4);
assert.deepStrictEqual(G.score(high).percent, { E: 100, A: 100, C: 100, N: 100, O: 100 });
assert.deepStrictEqual(G.score(low).percent, { E: 0, A: 0, C: 0, N: 0, O: 0 });
assert.strictEqual(G.score(high).type, 'ENFJ');
assert.strictEqual(G.score(low).type, 'ISTP');
assert.strictEqual(G.score(mid).percent.E, 50);
assert.deepStrictEqual(G.createMonster(mid, traits), G.createMonster(mid, traits), '同樣輸入結果固定');
assert.notStrictEqual(G.createMonster(mid, traits).story, G.createMonster(mid, { ...traits, hobby: '泡茶' }).story);
assert.deepStrictEqual([0, 39, 40, 99, 100].map(G.stageOf), [0, 0, 1, 1, 2]);
assert.strictEqual(new Set(G.dailyTasks('2026/12/8')).size, 3);
assert.deepStrictEqual(G.dailyTasks('2026/12/8'), G.dailyTasks('2026/12/8'));
assert.strictEqual(G.extractMemory('我養了一隻貓喔'), '養了一隻貓喔');

const state = { monster: G.createMonster(mid, traits), traits, memories: ['喜歡蘭花'] };
assert.match(G.cannedReply('我剛剛跌倒了', state, 0), /119/);
assert.match(G.cannedReply('你記得什麼', state, 0), /喜歡蘭花/);
const T = require('./trips.js');
for (const mood of G.MOODS) assert.ok(T.CATEGORIES[T.MOOD_CATEGORY[mood[0]]]);
const names = Object.values(T.CATEGORIES).flatMap(([, places]) => places.map((p) => p[0]));
assert.strictEqual(new Set(names).size, 20);
for (const r of [0, 0.5, 0.99]) assert.strictEqual(T.pickPlace('老街', ['九份老街', '大溪老街', '鹿港老街'], () => r).name, '旗山老街');
assert.ok(Object.values(T.fallbackTrip(T.pickPlace('溫泉'), '阿嬤')).every(Boolean));
assert.ok(G.isDanger('我跌倒了'));
// 同樣的性格也要有不同的特性與故事
const variety = (key) => new Set(Array.from({ length: 60 }, (_, i) => G.createMonster(mid.map((v, j) => (j === 0 ? v : v)), { ...traits, hobby: String(i) })[key]));
for (const key of ['skill', 'weakness', 'habit']) assert.ok(variety(key).size >= 4, `${key} 太少變化`);
assert.ok(variety('story').size >= 55, 'story 太少變化');
const combos = new Set(Array.from({ length: 60 }, (_, i) => { const m = G.createMonster(mid, { ...traits, hobby: String(i) }); return [m.skill, m.weakness, m.habit].join('|'); }));
assert.ok(combos.size >= 20, '特性組合太少');
assert.ok(G.tripReply('我想起外婆', '阿嬤', '七星潭').length > 10);
console.log('全部通過');

{
  const assert = require('assert');
  const G2 = require('./game.js');
  const d = new Date(2026, 11, 10, 9, 5);
  assert.strictEqual(G2.factReply('現在幾點', d), '現在是9點05分喔。');
  assert.strictEqual(G2.factReply('今天星期幾', d), '今天是星期四喔。');
  assert.strictEqual(G2.factReply('今天幾號', d), '今天是12月10日，星期四喔。');
  assert.strictEqual(G2.factReply('我很累', d), null);
  assert.match(G2.factReply('今天有什麼新聞', d), /查不準/);
  assert.ok(G2.WEATHER.test('今天天氣怎麼樣'));
  assert.ok(G2.WEATHER.test('今天會下雨嗎'));
  assert.ok(!G2.WEATHER.test('明明就在下雨'));
  assert.ok(!G2.WEATHER.test('今天天氣很好'));
  console.log('關鍵字回答通過');
}
