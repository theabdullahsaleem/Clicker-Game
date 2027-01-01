// Pure game rules: no DOM, no audio. Runs in the browser and in Node tests.
import {
  WORKERS, UPGRADES, PERKS, GOALS, AWARDS, SEAS, HATS, QUESTS, QUEST_STARS, POWERS, TREASURES, TREASURE_BONUS, SET_BONUS, BOND_EARN, bondNeed, MILESTONES, COST_GROWTH,
  STAR_BONUS, STAR_BASE, STAR_POW, AWARD_BONUS,
} from './data.js';

export const SAVE_VERSION = 1;
const byId = list => Object.fromEntries(list.map(x => [x.id, x]));
export const WORKER = byId(WORKERS), UPGRADE = byId(UPGRADES), PERK = byId(PERKS);
const MAX = 1e300;

export function newState() {
  return {
    v: SAVE_VERSION, t: Date.now(),
    pearls: 0, run: 0, earned: 0,
    workers: {}, upgrades: {}, perks: {}, awards: {},
    bond: { lvl: 1, xp: 0 }, cool: {}, treasures: {}, pirateIn: 150,
    stars: 0, starsTotal: 0, dives: 0, goal: 0,
    meter: 0, buffs: {}, fishIn: 45,
    gift: { day: '', streak: 0 },
    quests: { day: '', ids: [], base: {}, done: {} },
    sea: 'tropic', hat: 'none',
    sound: true, music: true,
    stats: { clicks: 0, splashes: 0, fish: 0, upgrades: 0, hired: 0, perks: 0, powers: 0, pirates: 0, gifts: 0, time: 0, best: 0 },
  };
}

const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : d);
/** Turn any saved blob into a valid state. Never throws; returns null if unusable. */
export function parseSave(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = newState();
  const obj = o => (o && typeof o === 'object' ? o : {});
  for (const k of ['t', 'pearls', 'run', 'earned', 'stars', 'starsTotal', 'dives', 'goal', 'fishIn', 'pirateIn']) s[k] = num(raw[k], s[k]);
  s.meter = Math.min(0.99, num(raw.meter));
  s.goal = Math.min(GOALS.length, Math.floor(s.goal));
  for (const w of WORKERS) { const n = Math.floor(num(obj(raw.workers)[w.id])); if (n) s.workers[w.id] = Math.min(n, 5000); }
  for (const u of UPGRADES) if (obj(raw.upgrades)[u.id]) s.upgrades[u.id] = 1;
  for (const p of PERKS) { const n = Math.floor(num(obj(raw.perks)[p.id])); if (n) s.perks[p.id] = Math.min(n, p.max); }
  for (const a of AWARDS) if (obj(raw.awards)[a.id]) s.awards[a.id] = 1;
  for (const k in s.stats) s.stats[k] = num(obj(raw.stats)[k]);
  const bo = obj(raw.bond); s.bond = { lvl: Math.min(200, Math.max(1, Math.floor(num(bo.lvl, 1)))), xp: num(bo.xp) };
  for (const p of POWERS) { const v = num(obj(raw.cool)[p.id]); if (v) s.cool[p.id] = Math.min(v, p.cool); }
  for (const t of TREASURES) if (obj(raw.treasures)[t.id]) s.treasures[t.id] = 1;
  const g = obj(raw.gift);
  s.gift = { day: typeof g.day === 'string' ? g.day : '', streak: num(g.streak) };
  const q = obj(raw.quests), ids = Array.isArray(q.ids) ? q.ids.filter(id => QUESTS.some(x => x.id === id)) : [];
  if (typeof q.day === 'string' && ids.length === 3) { s.quests = { day: q.day, ids, base: {}, done: {} }; for (const id of ids) { s.quests.base[id] = num(obj(q.base)[id]); if (obj(q.done)[id]) s.quests.done[id] = 1; } }
  if (SEAS.some(x => x.id === raw.sea && s.dives >= x.dives)) s.sea = raw.sea;
  if (HATS.some(x => x.id === raw.hat && awardCount(s) >= x.need)) s.hat = raw.hat;
  s.sound = raw.sound !== false; s.music = raw.music !== false;
  return s;
}

export const perk = (s, id) => s.perks[id] || 0;
export const awardCount = s => Object.keys(s.awards).length;
export const milestonesHit = n => MILESTONES.filter(m => n >= m).length;
export const nextMilestone = n => MILESTONES.find(m => m > n) || 0;

export function globalMult(s) {
  let m = (1 + STAR_BONUS * s.starsTotal) * (1 + AWARD_BONUS * awardCount(s)) * (1 + 0.25 * perk(s, 'star'))
    * (1 + BOND_EARN * (s.bond.lvl - 1)) * (1 + treasureBonus(s));
  for (const u of UPGRADES) if (u.kind === 'all' && s.upgrades[u.id]) m *= u.mult;
  return m;
}
export const setDone = (s, set) => TREASURES.every(t => t.set !== set || s.treasures[t.id]);
export const treasureBonus = s => TREASURE_BONUS * Object.keys(s.treasures).length + SET_BONUS * [0, 1, 2].filter(n => setDone(s, n)).length;
/** Output of a single worker of this kind, before temporary buffs. */
export function workerEach(s, id, n = s.workers[id] || 0) {
  let v = WORKER[id].pps * Math.pow(2, milestonesHit(n));
  for (const u of UPGRADES) if (u.worker === id && s.upgrades[u.id]) v *= u.mult;
  return v * globalMult(s);
}
export function basePps(s) {
  let v = 0;
  for (const w of WORKERS) if (s.workers[w.id]) v += workerEach(s, w.id) * s.workers[w.id];
  return v;
}
export const BUFFS = {
  splash: { name: 'Splash Time', pps: 2, click: 4 },
  rush: { name: 'Golden Rush', pps: 5, click: 1 },
  party: { name: 'Bubble Party', pps: 1, click: 1 },
  song: { name: 'Whale Song', pps: 3, click: 1 },
  fingers: { name: 'Magic Feather', pps: 1, click: 8 },
};
const buffMult = (s, key) => Object.keys(s.buffs).reduce((m, b) => m * BUFFS[b][key], 1);
export const pps = s => basePps(s) * buffMult(s, 'pps');
export function clickValue(s) {
  let v = 1, share = 0;
  for (const u of UPGRADES) if (s.upgrades[u.id]) { if (u.kind === 'click') v *= u.mult; else if (u.kind === 'share') share += u.add; }
  return (v * globalMult(s) + basePps(s) * share) * buffMult(s, 'click');
}

const discount = s => 1 - 0.04 * perk(s, 'cheap');
export function workerCost(s, id, n = 1) {
  const own = s.workers[id] || 0, g = COST_GROWTH;
  return Math.ceil(WORKER[id].base * discount(s) * Math.pow(g, own) * (Math.pow(g, n) - 1) / (g - 1));
}
export function maxAffordable(s, id) {
  const own = s.workers[id] || 0, g = COST_GROWTH;
  let n = Math.floor(Math.log(s.pearls * (g - 1) / (WORKER[id].base * discount(s) * Math.pow(g, own)) + 1) / Math.log(g));
  n = Math.max(0, n || 0);
  while (n > 0 && workerCost(s, id, n) > s.pearls) n--;
  return n;
}
export const perkCost = (s, id) => Math.round(PERK[id].cost * Math.pow(PERK[id].grow, perk(s, id)));

export function earn(s, v) {
  if (!(v > 0)) return;
  s.pearls = Math.min(MAX, s.pearls + v); s.run = Math.min(MAX, s.run + v); s.earned = Math.min(MAX, s.earned + v);
}
export function buyWorker(s, id, n = 1) {
  const c = workerCost(s, id, n);
  if (n < 1 || s.pearls < c) return false;
  s.pearls -= c; s.workers[id] = (s.workers[id] || 0) + n; s.stats.hired += n;
  return true;
}
export function upgradeVisible(s, u) {
  if (s.upgrades[u.id]) return false;
  if (u.kind === 'worker') return (s.workers[u.worker] || 0) >= u.need;
  return s.run >= u.cost * 0.4;
}
export function buyUpgrade(s, id) {
  const u = UPGRADE[id];
  if (!u || !upgradeVisible(s, u) || s.pearls < u.cost) return false;
  s.pearls -= u.cost; s.upgrades[id] = 1; s.stats.upgrades++;
  return true;
}
export function buyPerk(s, id) {
  const p = PERK[id], c = perkCost(s, id);
  if (perk(s, id) >= p.max || s.stars < c) return false;
  s.stars -= c; s.perks[id] = perk(s, id) + 1; s.stats.perks++;
  return true;
}

/** One tickle. Returns what happened so the view can react. */
export function click(s, auto = false, roll = Math.random()) {
  const crit = !auto && roll < 0.05, v = clickValue(s) * (crit ? 8 : 1);
  earn(s, v);
  const level = auto ? false : addBond(s, 1);
  if (!auto) s.stats.clicks++;
  let splash = false;
  if (!s.buffs.splash) {
    s.meter += (auto ? 0.004 : 0.015) * (1 + 0.25 * perk(s, 'meter'));
    if (s.meter >= 1) { s.meter = 0; s.buffs.splash = splashLength(s); s.stats.splashes++; splash = true; }
  }
  return { value: v, splash, crit, level };
}
export const splashLength = s => 10 + 2 * perk(s, 'splash');

/** Friendship points. Returns true when a level is gained. */
export function addBond(s, xp) {
  let up = false; s.bond.xp += xp;
  while (s.bond.xp >= bondNeed(s.bond.lvl)) { s.bond.xp -= bondNeed(s.bond.lvl); s.bond.lvl++; up = true; }
  return up;
}
export const powerOpen = (s, p) => s.bond.lvl >= p.lvl;
export function usePower(s, id) {
  const p = POWERS.find(x => x.id === id); if (!p || !powerOpen(s, p) || s.cool[id] > 0) return null;
  s.cool[id] = p.cool; s.stats.powers++; let value = 0;
  if (p.time) s.buffs[id] = p.time; else { value = Math.max(50, clickValue(s) * 20, basePps(s) * 60); earn(s, value); }
  return { value };
}
/** Gives a treasure you do not have yet, or null when the collection is complete. */
export function findTreasure(s, roll = Math.random()) {
  const left = TREASURES.filter(t => !s.treasures[t.id]); if (!left.length) return null;
  const set = Math.min(...left.map(t => t.set)), pool = left.filter(t => t.set === set), t = pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))];
  s.treasures[t.id] = 1; return t;
}
export const PIRATE_TAPS = 20, PIRATE_TIME = 22;
export function beatPirate(s, roll = Math.random()) {
  s.stats.pirates++; const value = Math.max(200, clickValue(s) * 30, basePps(s) * 90); earn(s, value);
  return { value, treasure: s.stats.pirates === 1 || roll < 0.4 ? findTreasure(s) : null, level: addBond(s, 30) };
}

let autoAcc = 0;
/** Advance time. Splits the step at buff expiry so long frames stay exact. */
export function tick(s, dt) {
  const ev = { fish: false, splash: false, pirate: false };
  dt = Math.max(0, dt);
  s.stats.time += dt;
  s.fishIn -= dt;
  if (s.fishIn <= 0) { ev.fish = true; s.fishIn = fishDelay(s); }
  if (s.stats.time > 120 && s.workers.gull) { s.pirateIn -= dt; if (s.pirateIn <= 0) { ev.pirate = true; s.pirateIn = 200 + Math.random() * 100; } }
  for (const k in s.cool) { s.cool[k] -= dt; if (s.cool[k] <= 0) delete s.cool[k]; }
  const rate = perk(s, 'auto') + (s.buffs.party ? 12 : 0);
  if (rate) {
    autoAcc += Math.min(dt, 5) * rate;
    while (autoAcc >= 1) { autoAcc--; if (click(s, true).splash) ev.splash = true; }
  }
  let left = dt;
  while (left > 0) {
    let step = left;
    for (const b in s.buffs) step = Math.min(step, s.buffs[b]);
    earn(s, pps(s) * step);
    for (const b in s.buffs) { s.buffs[b] -= step; if (s.buffs[b] <= 1e-6) delete s.buffs[b]; }
    left -= step;
    if (step <= 0) break;
  }
  if (!s.buffs.splash) s.meter = Math.max(0, s.meter - dt * 0.006);
  s.stats.best = Math.max(s.stats.best, basePps(s));
  return ev;
}
export const fishDelay = s => (70 + Math.random() * 60) / (1 + 0.2 * perk(s, 'fish'));

export function catchFish(s, roll = Math.random()) {
  s.stats.fish++; addBond(s, 10);
  if (roll < 0.45) { const v = Math.max(40, clickValue(s) * 15, basePps(s) * 90); earn(s, v); return { type: 'pearls', value: v }; }
  if (roll < 0.75) { s.buffs.rush = 20; return { type: 'rush', time: 20 }; }
  s.buffs.fingers = 12; return { type: 'fingers', time: 12 };
}

export const offlineHours = s => [2, 4, 8, 12, 24][perk(s, 'offtime')];
export function offlineGain(s, seconds) {
  const t = Math.min(Math.max(0, seconds), offlineHours(s) * 3600);
  return { time: t, value: basePps(s) * t * (0.5 + 0.1 * perk(s, 'offrate')) };
}

export const currentGoal = s => GOALS[s.goal] || null;
export function goalReady(s) { const g = currentGoal(s); return !!g && g.get(s) >= g.n; }
export const goalReward = s => Math.max(10 * Math.pow(1.35, Math.min(s.goal, 20)), basePps(s) * 30);
export function claimGoal(s) {
  if (!goalReady(s)) return 0;
  const v = goalReward(s); earn(s, v); s.goal++;
  return v;
}

export function checkAwards(s) {
  const got = [];
  for (const a of AWARDS) if (!s.awards[a.id] && a.test(s)) { s.awards[a.id] = 1; got.push(a); }
  return got;
}

/** Starfish you would receive for diving right now. */
export const starsFor = run => (run < STAR_BASE ? 0 : Math.floor(5 * Math.pow(run / STAR_BASE, STAR_POW)));
export const runForStars = n => STAR_BASE * Math.pow(Math.max(n, 5) / 5, 1 / STAR_POW);
export function dive(s) {
  const gain = starsFor(s.run);
  if (gain < 1) return 0;
  s.stars += gain; s.starsTotal += gain; s.dives++;
  s.pearls = 0; s.run = 0; s.workers = {}; s.upgrades = {}; s.buffs = {}; s.meter = 0;
  if (perk(s, 'start')) s.workers.crab = perk(s, 'start') * 10;
  const sea = SEAS.find(x => x.dives === s.dives);
  if (sea) s.sea = sea.id;
  return gain;
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const giftReady = (s, now = new Date()) => s.gift.day !== dayKey(now) && s.stats.clicks >= 30;
export function giftPreview(s, now = new Date()) {
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const streak = s.gift.day === dayKey(y) ? s.gift.streak + 1 : 1;
  return { streak, value: Math.max(100, basePps(s) * 300) * Math.min(streak, 7) };
}
export function openGift(s, now = new Date()) {
  if (!giftReady(s, now)) return null;
  const g = giftPreview(s, now);
  s.gift = { day: dayKey(now), streak: g.streak }; s.stats.gifts++;
  earn(s, g.value);
  return g;
}

/** Start a new set of daily quests when the date changes. */
export function rollQuests(s, now = new Date()) {
  const day = dayKey(now); if (s.quests.day === day) return false;
  let seed = now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate();
  const pool = QUESTS.filter(q => (q.id !== 'power' || s.bond.lvl > 1) && (q.id !== 'pirate' || s.workers.gull)), pick = [];
  while (pick.length < 3) { seed = (seed * 1103515245 + 12345) % 2147483648; pick.push(pool.splice(Math.floor(seed / 65536) % pool.length, 1)[0]); }
  s.quests = { day, ids: pick.map(q => q.id), base: Object.fromEntries(pick.map(q => [q.id, s.stats[q.key]])), done: {} };
  return true;
}
const QUEST = byId(QUESTS);
export const questHave = (s, id) => Math.min(QUEST[id].n, Math.max(0, s.stats[QUEST[id].key] - s.quests.base[id]));
export const questReady = (s, id) => !s.quests.done[id] && questHave(s, id) >= QUEST[id].n;
export const questReward = s => Math.max(150, basePps(s) * 120);
/** Collect one quest. Finishing all three also gives starfish. */
export function claimQuest(s, id) {
  if (!s.quests.ids.includes(id) || !questReady(s, id)) return null;
  const value = questReward(s); earn(s, value); s.quests.done[id] = 1;
  const all = s.quests.ids.every(x => s.quests.done[x]), stars = all ? QUEST_STARS : 0; s.stars += stars; s.starsTotal += stars;
  return { value, stars };
}
