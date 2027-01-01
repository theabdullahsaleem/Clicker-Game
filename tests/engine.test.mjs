import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../game/js/engine.js'; import * as D from '../game/js/data.js'; import { fmt, fmtTime } from '../game/js/format.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= Math.abs(b) * e + 1e-9, `${a} vs ${b}`);
const rich = (v = 1e9) => { const s = G.newState(); G.earn(s, v); return s; };

test('number formatting', () => {
  for (const [n, t] of [[0, '0'], [0.3, '0.3'], [1, '1'], [9.99, '9.9'], [999, '999'], [1000, '1.00K'], [12345, '12.3K'], [999999, '999K'], [1e6, '1.00M'], [1e9, '1.00B'], [1e15, '1.00Qa'], [1e36, '1.00e36'], [NaN, '0'], [Infinity, '0']]) assert.equal(fmt(n), t);
  assert.equal(fmtTime(59), '59s'); assert.equal(fmtTime(61), '1m 1s'); assert.equal(fmtTime(7260), '2h 1m');
});
test('content ids are unique and ordered', () => {
  for (const l of [D.WORKERS, D.UPGRADES, D.PERKS, D.AWARDS, D.SEAS, D.HATS]) assert.equal(new Set(l.map(x => x.id)).size, l.length);
  assert.ok(D.HATS.at(-1).need <= D.AWARDS.length);
  for (let i = 1; i < D.WORKERS.length; i++) assert.ok(D.WORKERS[i].base > D.WORKERS[i - 1].base && D.WORKERS[i].pps > D.WORKERS[i - 1].pps);
});
test('buying workers', () => {
  const s = rich(12); assert.ok(G.buyWorker(s, 'crab')); assert.equal(s.pearls, 0); assert.ok(!G.buyWorker(s, 'crab')); assert.equal(s.workers.crab, 1);
  assert.ok(!G.buyWorker(rich(), 'crab', 0));
  for (const v of [0, 11, 12, 500, 1e7, 1e20]) { const q = rich(v), n = G.maxAffordable(q, 'crab'); assert.ok(n === 0 || G.workerCost(q, 'crab', n) <= v); assert.ok(G.workerCost(q, 'crab', n + 1) > v); }
});
test('milestones double output', () => { const s = G.newState(); near(G.workerEach(s, 'gull', 10), 2 * G.workerEach(s, 'gull', 9)); });
test('upgrades apply once', () => {
  const s = rich(); s.workers.crab = 5; const before = G.basePps(s); assert.ok(G.buyUpgrade(s, 'crab0')); near(G.basePps(s), before * 2); assert.ok(!G.buyUpgrade(s, 'crab0')); assert.ok(!G.buyUpgrade(s, 'castle0'));
});
test('income does not depend on frame rate', () => {
  const run = (dt) => { const s = G.newState(); s.workers.gull = 7; s.buffs.rush = 3.3; for (let i = 0; i < Math.round(12 / dt); i++) G.tick(s, dt); return s.pearls; };
  near(run(1 / 30), run(1 / 165), 1e-6); near(run(1 / 60), run(12), 1e-6);
});
test('giggle meter triggers splash', () => { const s = G.newState(); let n = 0; while (!G.click(s).splash) n++; assert.ok(n > 40 && n < 90); assert.ok(s.buffs.splash); assert.equal(s.stats.splashes, 1); });
test('golden fish rewards', () => { for (const [r, t] of [[.1, 'pearls'], [.5, 'rush'], [.9, 'fingers']]) assert.equal(G.catchFish(G.newState(), r).type, t); });
test('offline earnings are capped and halved', () => { const s = G.newState(); s.workers.gull = 1; near(G.offlineGain(s, 100).value, G.basePps(s) * 50); assert.equal(G.offlineGain(s, 1e9).time, 7200); assert.equal(G.offlineGain(s, -5).value, 0); });
test('deep dive resets the run and keeps permanent progress', () => {
  const s = rich(1e12); s.workers.crab = 50; s.awards.c1 = 1; const gain = G.starsFor(s.run); assert.ok(gain > 5); assert.equal(G.dive(s), gain);
  assert.equal(s.pearls, 0); assert.deepEqual(s.workers, {}); assert.equal(s.stars, gain); assert.equal(s.sea, 'sunset'); assert.ok(s.awards.c1); assert.equal(G.dive(s), 0);
  s.perks.start = 2; G.earn(s, 1e12); G.dive(s); assert.equal(s.workers.crab, 20);
});
test('starfish thresholds agree with the formula', () => { for (let n = 6; n < 400; n += 7) { assert.ok(G.starsFor(G.runForStars(n) * 1.0001) >= n); assert.ok(G.starsFor(G.runForStars(n) * .999) < n); } });
test('perks cost stars and stop at their maximum', () => { const s = G.newState(); s.stars = 1e6; let n = 0; while (G.buyPerk(s, 'meter')) n++; assert.equal(n, 4); s.stars = 0; assert.ok(!G.buyPerk(s, 'auto')); });
test('daily gift: once a day with a streak', () => {
  const s = G.newState(), d1 = new Date(2027, 0, 31, 23), d2 = new Date(2027, 1, 1, 0, 5), d4 = new Date(2027, 1, 4);
  assert.equal(G.openGift(s, d1), null); s.stats.clicks = 30; assert.equal(G.openGift(s, d1).streak, 1); assert.equal(G.openGift(s, d1), null); assert.equal(G.openGift(s, d2).streak, 2); assert.equal(G.openGift(s, d4).streak, 1);
});
test('goals are claimable in order', () => { const s = G.newState(); assert.equal(G.claimGoal(s), 0); s.stats.clicks = 10; assert.ok(G.claimGoal(s) > 0); assert.equal(s.goal, 1); s.goal = D.GOALS.length; assert.equal(G.goalReady(s), false); });
test('every goal and award can be completed', () => {
  const s = G.newState(); for (const w of D.WORKERS) s.workers[w.id] = 60; s.dives = 20; s.earned = 1e20; s.bond.lvl = 20; for (const t of D.TREASURES) s.treasures[t.id] = 1; for (const k in s.stats) s.stats[k] = 1e6;
  for (const g of D.GOALS) assert.ok(g.get(s) >= g.n, g.text); G.checkAwards(s); assert.equal(G.awardCount(s), D.AWARDS.length);
});
test('saves round-trip and broken saves never crash', () => {
  const s = rich(1e7); s.workers.crab = 12; s.upgrades.click0 = 1; s.perks.auto = 2; s.dives = 1; s.sea = 'sunset'; s.music = false; assert.deepEqual(G.parseSave(JSON.stringify(s)), s);
  for (const b of ['', 'x', 'null', '[]', '5']) assert.equal(G.parseSave(b), null);
  const q = G.parseSave('{"pearls":"9","workers":{"crab":-4,"gull":1e99,"hack":5},"perks":{"auto":99},"sea":"night","hat":"crown","goal":999,"stats":null,"gift":7}');
  assert.equal(q.pearls, 0); assert.equal(q.workers.crab, undefined); assert.equal(q.workers.gull, 5000); assert.equal(q.perks.auto, 5); assert.equal(q.sea, 'tropic'); assert.equal(q.hat, 'none'); assert.equal(q.goal, D.GOALS.length);
});
test('very long play stays finite', () => { const s = G.newState(); for (const w of D.WORKERS) s.workers[w.id] = 5000; s.starsTotal = 1e9; G.tick(s, 1e9); assert.ok(Number.isFinite(s.pearls)); });
test('daily quests: three a day, claim once, starfish for all', () => {
  const s = G.newState(), d = new Date(2027, 0, 5); s.stats.clicks = 999; assert.ok(G.rollQuests(s, d)); assert.ok(!G.rollQuests(s, d)); assert.equal(new Set(s.quests.ids).size, 3);
  for (const id of s.quests.ids) { assert.equal(G.questHave(s, id), 0, 'old progress does not count'); assert.equal(G.claimQuest(s, id), null); }
  for (const k in s.stats) s.stats[k] += 1000; const got = s.quests.ids.map(id => G.claimQuest(s, id)); assert.deepEqual(got.map(x => x.stars), [0, 0, D.QUEST_STARS]); assert.equal(G.claimQuest(s, s.quests.ids[0]), null);
  assert.deepEqual(G.parseSave(JSON.stringify(s)).quests, s.quests); assert.ok(G.rollQuests(s, new Date(2027, 0, 6)));
  const seen = new Set(); for (let i = 0; i < 60; i++) { const q = G.newState(); q.bond.lvl = 3; q.workers.gull = 1; G.rollQuests(q, new Date(2027, 0, i)); assert.equal(new Set(q.quests.ids).size, 3); q.quests.ids.forEach(x => seen.add(x)); } assert.equal(seen.size, D.QUESTS.length);
});
test('ads stay off for Basic Launch', () => assert.equal(D.ADS_ENABLED, false));
test('friendship: levels up, unlocks powers, survives a dive', () => {
  const s = rich(1e9); assert.equal(G.usePower(s, 'party'), null, 'locked at level 1'); for (let i = 0; i < D.bondNeed(1) - 1; i++) assert.ok(!G.click(s, false, .9).level); assert.ok(G.click(s, false, .9).level); assert.equal(s.bond.lvl, 2);
  const before = s.pearls; assert.ok(G.usePower(s, 'party')); assert.equal(G.usePower(s, 'party'), null, 'recharging'); G.tick(s, 1); assert.ok(s.pearls > before); G.tick(s, 80); assert.ok(G.usePower(s, 'party'));
  s.bond.lvl = 7; s.workers.gull = 10; const pps = G.pps(s); G.usePower(s, 'song'); near(G.pps(s), pps * 3); assert.ok(G.usePower(s, 'rain').value >= pps * 60 * .99); s.run = 1e9; G.dive(s); assert.equal(s.bond.lvl, 7);
  for (const p of D.POWERS) assert.ok(p.cool > p.time);
});
test('lucky tickles pay eight times more', () => { const s = G.newState(); near(G.click(s, false, .01).value, 8 * G.click(s, false, .5).value); });
test('pirates and treasures', () => {
  const s = G.newState(); const m = G.globalMult(s); for (let i = 0; i < 12; i++) assert.ok(G.beatPirate(s, 0).treasure); assert.equal(G.beatPirate(s, 0).treasure, null); assert.equal(Object.keys(s.treasures).length, 12); near(G.treasureBonus(s), 12 * .03 + .45); assert.ok(G.globalMult(s) > m);
  const q = G.newState(); q.stats.time = 500; let n = 0; for (let i = 0; i < 1000; i++) if (G.tick(q, 1).pirate) n++; assert.equal(n, 0, 'no pirates before the first gull'); q.workers.gull = 1; for (let i = 0; i < 1000; i++) if (G.tick(q, 1).pirate) n++; assert.ok(n >= 3);
  assert.deepEqual(G.parseSave(JSON.stringify(s)), s);
});
test('saves from the first version still load', () => { const o = JSON.parse(JSON.stringify(G.newState())); for (const k of ['bond', 'cool', 'treasures', 'pirateIn', 'quests']) delete o[k]; o.workers = { crab: 9 }; const s = G.parseSave(JSON.stringify(o)); assert.equal(s.workers.crab, 9); assert.equal(s.bond.lvl, 1); assert.equal(s.pirateIn, 150); G.click(s); G.tick(s, 1); });
