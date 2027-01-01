// Simulates a reasonable player and prints when each milestone is reached.
import * as E from '../game/js/engine.js';
import { WORKERS, UPGRADES, PERKS, GOALS } from '../game/js/data.js';
import { fmt, fmtTime } from '../game/js/format.js';

const DT = 1;
function play(minutes, cps, log) {
  const s = E.newState(); let t = 0, acc = 0; const seen = {}; let gap = 0, worst = 0, runStart = 0, lastGain = 0;
  const note = (k, m) => { if (!seen[k]) { seen[k] = 1; log(`  ${fmtTime(t).padStart(8)}  ${m}`); } };
  for (; t < minutes * 60; t += DT) {
    const burst = t % 60 < 35; // people do not click non-stop
    acc += burst ? cps * DT : 0;
    while (acc >= 1) { E.click(s); acc--; }
    const ev = E.tick(s, DT); if (ev.fish && Math.random() < 0.6) { E.catchFish(s); if (Math.random() < .12) E.findTreasure(s); }
    if (ev.pirate && Math.random() < 0.7) E.beatPirate(s);
    if (burst) for (const id of ['party', 'rain', 'song']) if (E.usePower(s, id)) note(id, `first use of ${id} (friendship ${s.bond.lvl})`);
    while (E.goalReady(s)) { note('g' + s.goal, `goal ${s.goal + 1}: ${GOALS[s.goal].text}`); E.claimGoal(s); }
    E.checkAwards(s);
    gap += DT;
    let bought = true;
    while (bought) {
      bought = false;
      for (const u of UPGRADES) if (E.buyUpgrade(s, u.id)) { bought = true; gap = 0; }
      let best = null, bv = Infinity; const p = E.basePps(s);
      for (const w of WORKERS) {
        const c = E.workerCost(s, w.id);
        if (c > s.run * 2 + 50) continue;
        const n = s.workers[w.id] || 0, d = E.workerEach(s, w.id, n + 1) * (n + 1) - E.workerEach(s, w.id, n) * n;
        const wait = Math.max(0, c - s.pearls) / (p + 1);
        const score = c / d + wait; if (score < bv) { bv = score; best = w.id; }
      }
      if (best && E.buyWorker(s, best)) { note(best, `first ${best}  (${fmt(E.pps(s))}/s)`); bought = true; worst = Math.max(worst, gap); gap = 0; }
    }
    const gain = E.starsFor(s.run); if (gain) note('ready', 'first Deep Dive available');
    if (gain >= Math.max(10, s.starsTotal * 0.8) && t - runStart > 600) {
      E.dive(s); note('d' + s.dives, `DIVE ${s.dives}: +${gain} starfish (total ${s.starsTotal}) after ${fmtTime(t - runStart)}`); runStart = t;
      let b = true; while (b) { b = false; for (const pk of [...PERKS].sort((a, z) => E.perkCost(s, a.id) - E.perkCost(s, z.id))) if (E.buyPerk(s, pk.id)) { b = true; break; } }
    }
  }
  log(`  end: ${fmt(s.earned)} earned, ${s.dives} dives, goal ${s.goal}/${GOALS.length}, awards ${E.awardCount(s)}, friendship ${s.bond.lvl}, treasures ${Object.keys(s.treasures).length}, longest wait between buys ${fmtTime(worst)}`);
  return s;
}
// usage: node tools/balance.mjs [clicks per second] [minutes]
const cps = Number(process.argv[2]) || 4, minutes = Number(process.argv[3]) || 180;
console.log(`${cps} clicks/s for ${minutes} minutes`);
play(minutes, cps, console.log);
