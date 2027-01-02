import * as G from './engine.js';
import { Scene } from './scene.js';
import { UI, $, el, paint, paintStatic, iconCanvas } from './ui.js';
import { icon } from './art.js';
import { fmt, fmtTime } from './format.js';
import { SEAS, QUESTS, QUEST_STARS, POWERS, BOND_EARN, bondNeed } from './data.js';
import * as Audio from './audio.js';
import * as Sdk from './sdk.js';

let s, ui, scene, last = performance.now(), paused = false, uiAcc = 0, saveAcc = 0, autoAcc = 0, resetting = false, player = '';
const view = { sea: 'tropic', hat: 'none', workers: {}, splash: false, sleepy: true };

function save() { if (resetting) return; s.t = Date.now(); Sdk.writeSave(JSON.stringify(s)); }
function load() {
  const all = Sdk.readSaves().map(G.parseSave).filter(Boolean).sort((a, b) => b.t - a.t);
  return all[0] || G.newState();
}
function syncSound() { Audio.setAudio({ sfx: s.sound, music: s.music }); const off = Audio.isForcedMute() || (!s.sound && !s.music); paint($('btn-sound').firstElementChild, 28, c => icon(c, off ? 'soundOff' : 'soundOn', 28)); }

/* ---------- player actions ---------- */
function tickle(x, y) {
  const r = G.click(s); view.sleepy = false;
  scene.poke(x, y, r.value, !!s.buffs.splash || !!s.buffs.fingers, false, r.crit); Audio.play(r.crit ? 'crit' : 'tickle');
  if (r.splash) startSplash(); if (r.level) levelUp();
}
function startSplash() { scene.splashWave(); scene.flash = .6; Audio.play('splash'); }
function levelUp() {
  const p = POWERS.find(x => x.lvl === s.bond.lvl); Audio.play('goal'); scene.burst(150, -60, 20, true);
  ui.toast(p ? p.id : 'bond', `Friendship level ${s.bond.lvl}!`, p ? `New power: ${p.name}` : `+${Math.round(BOND_EARN * 100)}% earnings`); ui.update();
}
function foundTreasure(t) { if (!t) return; ui.toast(t.id, `Treasure: ${t.name}`, '+3% earnings forever'); if (ui.tab === 'album') ui.open('album'); }
function hitPirate(p) {
  const q = scene.ship; q.hp--; q.hit = 1; Audio.play('hit'); scene.burst(p[0], p[1] - 40, 3, true); if (q.hp > 0) return;
  q.gone = .01; q.won = true; const r = G.beatPirate(s); Audio.play('win'); scene.burst(p[0], p[1] - 40, 34, true); scene.text(p[0], p[1] - 90, '+' + fmt(r.value), '#efb73e', 42);
  ui.toast('pirate', 'Pirates chased off!', `+${fmt(r.value)} pearls`); foundTreasure(r.treasure); if (r.level) levelUp(); save(); ui.update();
}
function bondInfo() {
  ui.modal((m, close) => {
    m.append(el('h2', '', `Friendship level ${s.bond.lvl}`), iconCanvas('bond', 60), el('p', '', `${fmt(s.bond.xp)} / ${fmt(bondNeed(s.bond.lvl))} tickles to the next level<br>Bonus: <b>+${Math.round(BOND_EARN * 100 * (s.bond.lvl - 1))}% earnings</b>, kept after every dive`));
    for (const p of POWERS) { const r = el('div', 'power-row' + (G.powerOpen(s, p) ? '' : ' no')); r.append(iconCanvas(p.id, 44), el('div', '', `<b>${p.name}${G.powerOpen(s, p) ? '' : ` (level ${p.lvl})`}</b>${p.desc}`)); m.append(r); }
    const ok = el('button', 'big go', 'Keep playing'); ok.onclick = close; m.append(ok);
  });
}
const act = {
  power(id) { const r = G.usePower(s, id); if (!r) return Audio.play('no'); Audio.play(id === 'song' ? 'song' : 'power'); scene.idle = 0; scene.happy = 1; if (id === 'rain') { scene.rain(); scene.text(0, -170, '+' + fmt(r.value), '#efb73e', 42); } ui.update(); },
  sound: n => Audio.play(n),
  hire(id, n) { const before = G.milestonesHit(s.workers[id] || 0); if (!G.buyWorker(s, id, n)) return Audio.play('no'); scene.popWorker(id); Audio.play('buy'); if (G.milestonesHit(s.workers[id]) > before) { Audio.play('upgrade'); ui.toast(id, `${G.WORKER[id].name} x${s.workers[id]}`, 'Earnings doubled!'); } ui.update(); },
  upgrade(id) { if (!G.buyUpgrade(s, id)) return Audio.play('no'); Audio.play('upgrade'); scene.burst(0, -150, 14, true); ui.update(); },
  perk(id) { if (!G.buyPerk(s, id)) return Audio.play('no'); Audio.play('upgrade'); ui.update(); },
  style(k, v) { s[k] = v; Audio.play('tab'); save(); ui.open('album'); },
  pause(on) { paused = on; Sdk.gameplay(!on); },
  askDive() {
    const n = G.starsFor(s.run), next = SEAS.find(q => q.dives === s.dives + 1);
    ui.modal((m, close) => {
      m.append(el('h2', '', 'Take a Deep Dive?'), iconCanvas('star', 84), el('div', 'prize', `+${fmt(n)} starfish`), el('p', '', `Permanent +${fmt(n * 5)}% earnings${next ? `, and you will discover <b>${next.name}</b>` : ''}. Your pearls, crew and upgrades start over.`));
      const go = el('button', 'big go', 'Dive!'), no = el('button', 'big', 'Not yet'); m.append(go, no); no.onclick = close;
      go.onclick = () => { close(); scene.startDive(); Audio.play('dive'); setTimeout(() => { G.dive(s); foundTreasure(G.findTreasure(s)); scene.ship = null; scene.parts = []; awards(); save(); ui.open('dive'); ui.toast('star', `+${fmt(n)} starfish`, next ? `Welcome to ${next.name}!` : 'A fresh journey begins'); Sdk.happytime(); setTimeout(() => { if (Sdk.adsReady() && s.stats.time > 300 && !paused) ad('midgame'); }, 2200); }, 1150); go.onclick = null; };
    });
  },
};
function awards() { for (const a of G.checkAwards(s)) { ui.toast('trophy', a.name, 'Award: +2% earnings'); Audio.play('goal'); } }
function claim() { const v = G.claimGoal(s); if (!v) return; Audio.play('goal'); scene.burst(0, -60, 16, true); scene.text(0, -170, '+' + fmt(v), '#efb73e', 40); ui.update(); }
function catchFish(p) {
  const r = G.catchFish(s); if (Math.random() < .12) foundTreasure(G.findTreasure(s)); scene.fish = null; scene.burst(p[0], p[1], 22, true); Audio.play('fish');
  scene.text(p[0], p[1] - 30, r.type === 'pearls' ? '+' + fmt(r.value) : r.type === 'rush' ? 'Golden Rush! x5' : 'Magic Feather! x8', '#efb73e', 36); ui.update();
}
/** Plays an ad with the game paused, covered and muted. */
async function ad(type) {
  const was = paused; act.pause(true); $('ad-wait').hidden = false;
  const seen = await Sdk.showAd(type, () => Audio.setAudio({ ad: true }));
  Audio.setAudio({ ad: false }); $('ad-wait').hidden = true; act.pause(was); last = performance.now();
  return seen;
}
/** Optional "watch an ad to double it" button, the same size as the normal one. Hidden whenever ads are off. */
function doubleButton(m, value, close) {
  if (!Sdk.adsReady()) return;
  const b = el('button', 'big'); b.append(iconCanvas('video', 26), `Watch ad for +${fmt(value)}`); m.append(b);
  b.onclick = async () => { const ok = await ad('rewarded'); close(); if (ok) { G.earn(s, value); save(); Audio.play('goal'); scene.burst(0, -100, 24, true); ui.toast('pearl', `+${fmt(value)} pearls`, 'Reward doubled!'); } else ui.toast('pearl', 'No ad right now', 'Please try again later'); };
}
function gift() {
  const g = G.openGift(s); if (!g) return; Audio.play('goal'); save();
  ui.modal((m, close) => {
    const d = el('div', 'days'); for (let i = 1; i <= 7; i++) d.append(el('span', i < Math.min(g.streak, 7) ? 'past' : i === Math.min(g.streak, 7) ? 'on' : '', 'Day ' + i));
    m.append(el('h2', '', 'Daily gift'), iconCanvas('gift', 72), el('div', 'prize', `+${fmt(g.value)} pearls`), d, el('p', '', g.streak < 7 ? 'Come back tomorrow for a bigger one!' : 'Full streak! Biggest gift every day.'));
    const b = el('button', 'big go', 'Thanks!'); b.onclick = today; m.append(b); doubleButton(m, g.value, close);
  });
  ui.update();
}
/** Gift first if there is one, then the daily quests. */
function today() {
  if (G.giftReady(s)) return gift();
  ui.modal((m, close) => {
    const t = new Date(), left = (new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1) - t) / 1000, all = s.quests.ids.every(id => s.quests.done[id]);
    m.append(el('h2', '', 'Daily quests'), el('p', '', all ? 'All done! See you tomorrow.' : `Finish all three for <b>+${QUEST_STARS} starfish</b>`));
    for (const id of s.quests.ids) {
      const q = QUESTS.find(x => x.id === id), have = G.questHave(s, id), done = s.quests.done[id], r = el('div', 'quest' + (done ? ' done' : '')), bar = el('div', 'bar', '<i></i><span></span>');
      bar.firstChild.style.transform = `scaleX(${have / q.n})`; bar.lastChild.textContent = `${have} / ${q.n}`; r.append(iconCanvas(q.icon, 36), el('span', '', q.text));
      if (G.questReady(s, id)) { const b = el('button', '', 'Collect'); b.onclick = () => { const v = G.claimQuest(s, id); if (!v) return; Audio.play('goal'); save(); ui.toast(v.stars ? 'star' : 'pearl', `+${fmt(v.value)} pearls`, v.stars ? `and +${v.stars} starfish!` : 'Quest complete'); ui.update(); today(); }; r.append(b); } else r.append(el('b', '', done ? 'Done' : '+' + fmt(G.questReward(s))));
      r.append(bar); m.append(r);
    }
    const ok = el('button', 'big go', 'Keep playing'); ok.onclick = close; m.append(ok, el('p', 'note', `New gift and quests in ${fmtTime(left)}`));
  });
}
function welcomeBack(seconds) {
  const g = G.offlineGain(s, seconds); if (seconds < 120 || g.value < 1) return;
  G.earn(s, g.value); save();
  ui.modal((m, close) => { m.append(el('h2', '', player ? `Welcome back, ${player}!` : 'Welcome back!'), iconCanvas('moon', 80), el('p', '', `Your crew worked for ${fmtTime(g.time)} and collected`), el('div', 'prize', `+${fmt(g.value)} pearls`)); const b = el('button', 'big go', 'Collect'); b.onclick = () => { Audio.play('goal'); close(); }; m.append(b); doubleButton(m, g.value, close); });
}
function settings() {
  ui.modal((m, close) => {
    m.append(el('h2', '', 'Settings'));
    for (const [k, label] of [['sound', 'Sound effects'], ['music', 'Music']]) { const b = el('button', 'switch' + (s[k] ? ' on' : ''), `${label}<i>${s[k] ? 'On' : 'Off'}</i>`); b.onclick = () => { s[k] = !s[k]; syncSound(); b.classList.toggle('on', s[k]); b.lastChild.textContent = s[k] ? 'On' : 'Off'; Audio.play('tab'); }; m.append(b); }
    if (Audio.isForcedMute()) m.append(el('p', 'note', 'Audio is muted by the site settings.'));
    m.append(el('p', 'note', 'Tip: you can hold the whale, or press Space, to tickle.'));
    const ok = el('button', 'big go', 'Keep playing'), reset = el('button', 'plain', 'Erase all progress'); ok.onclick = () => { save(); close(); }; m.append(ok, reset);
    reset.onclick = () => { m.textContent = ''; m.append(el('h2', '', 'Erase everything?'), el('p', '', 'This deletes your whale town, starfish and awards. It cannot be undone.')); const no = el('button', 'big go', 'Keep my whale'), yes = el('button', 'big warn', 'Erase'); no.onclick = close; yes.onclick = () => { resetting = true; Sdk.clearSave(); location.reload(); }; m.append(no, yes); };
  });
}

/* ---------- input ---------- */
const held = new Map();
function input() {
  const st = $('stage'), pos = e => { const r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  st.addEventListener('pointerdown', e => {
    if (paused || e.button > 0 || e.target.closest('button')) return;
    const [x, y] = pos(e), f = scene.hitFish(x, y); if (f) return catchFish(f); const sh = scene.hitShip(x, y); if (sh) return hitPirate(sh);
    held.set(e.pointerId, [x, y]); autoAcc = -.35; tickle(x, y);
  });
  st.addEventListener('pointermove', e => { scene.ptr = pos(e); if (held.has(e.pointerId)) held.set(e.pointerId, pos(e)); });
  st.addEventListener('pointerleave', () => { scene.ptr = null; });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => held.delete(e.pointerId));
  addEventListener('blur', () => held.clear());
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Audio.unlock, { passive: true });
  // Mouse users keep Space for tickling after they press a button.
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.detail > 0) b.blur(); });
  addEventListener('keydown', e => {
    if (e.code !== 'Space' || (document.activeElement && document.activeElement.tagName === 'BUTTON')) return;
    e.preventDefault(); if (paused || e.repeat) return; tickle(scene.x0 + (Math.random() - .5) * 120 * scene.k, scene.y0 - 20 * scene.k);
  });
  // Keep the wheel from scrolling the page around the game.
  addEventListener('wheel', e => { if (!e.target.closest('#list,#sheet')) e.preventDefault(); }, { passive: false });
  addEventListener('contextmenu', e => e.preventDefault());
  $('goal').onclick = claim; $('btn-gift').onclick = today; $('btn-bond').onclick = bondInfo; $('btn-settings').onclick = () => { Audio.play('tab'); settings(); };
  $('btn-sound').onclick = () => { const on = !(s.sound || s.music); s.sound = s.music = on; syncSound(); Audio.play('tab'); save(); };
}
function resize() {
  const row = $(innerHeight > innerWidth || innerHeight <= 520 ? 'meter-row' : 'side'), pw = $('powers'); if (pw.parentNode !== row) row.append(pw);
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return;
  const hud = $('hud').offsetHeight + 8, bottom = $('bottom').offsetHeight + 14; scene.pad = { top: Math.min(hud, h * .3), bottom: Math.min(bottom, h * .25) };
  scene.resize(w, h, Math.min(maxDpr, window.devicePixelRatio || 1));
  $('hint').style.left = scene.x0 - 40 * scene.k + 'px'; $('hint').style.top = scene.y0 - 70 * scene.k + 'px';
}

/** Specks and fibres, like cheap drawing paper. */
function grain() {
  const c = document.createElement('canvas'), n = 220, g = c.getContext('2d'); c.width = c.height = n;
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? `rgba(60,45,20,${Math.random() * .11})` : `rgba(255,250,235,${Math.random() * .16})`; g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 1.4, 1); }
  g.strokeStyle = 'rgba(60,45,20,.07)'; for (let i = 0; i < 26; i++) { const x = Math.random() * n, y = Math.random() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 14 - 7, y + Math.random() * 14 - 7); g.stroke(); }
  $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
}

/* ---------- loop ---------- */
// Slow device? Lower the stage resolution until it runs smoothly.
let maxDpr = 2, slow = 0, frames = 0;
function watchSpeed(dt) {
  if (dt > .25) return; if (dt > .028) slow++; if (++frames < 120) return;
  if (slow > 70 && scene.dpr > .75) { maxDpr = scene.dpr > 1 ? Math.max(1, scene.dpr - .5) : .75; resize(); }
  slow = frames = 0;
}
function advance(dt) {
  const ev = G.tick(s, dt);
  if (ev.fish && !scene.fish) scene.spawnFish(); if (ev.pirate && !scene.ship && !document.hidden) { scene.startPirate(G.PIRATE_TAPS, G.PIRATE_TIME); Audio.play('warn'); } if (ev.splash) startSplash();
}
function step(dt) {
  if (!paused) {
    if (held.size) { autoAcc += dt; while (autoAcc > .2) { autoAcc -= .2; for (const [x, y] of held.values()) tickle(x, y); } }
    advance(dt);
    const helpers = G.perk(s, 'auto') + (s.buffs.party ? 9 : 0); if (helpers && Math.random() < dt * helpers) scene.poke(0, 0, 0, false, true);
  }
  view.sea = s.sea; view.hat = s.hat; view.workers = s.workers; view.splash = !!s.buffs.splash; view.party = !!s.buffs.party; view.paused = paused;
  scene.update(dt, view); scene.draw(view); ui.frame(scene.pulse);
  if ((uiAcc += dt) > .1) { uiAcc = 0; G.rollQuests(s); awards(); ui.update(); $('hint').hidden = s.stats.clicks >= 3 || s.dives > 0; }
  if ((saveAcc += dt) > 10) { saveAcc = 0; save(); }
}
/** Wall-clock step: shared by animation frames and the background timer. */
function pump(now, draw) {
  const dt = (now - last) / 1000; if (dt <= 0) return; last = now;
  if (dt > 120) { welcomeBack(dt); return; } // the computer slept
  if (draw) { if (dt > .25) { if (!paused) advance(dt - .05); step(.05); } else step(dt); } else if (!paused) advance(dt);
}
const loop = now => { requestAnimationFrame(loop); watchSpeed((now - last) / 1000); pump(now, true); };

/** A guest logged in: stop saving so the account's own progress is never overwritten, then load it. */
function loggedIn() { resetting = true; setTimeout(() => location.reload(), 1200); }

async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('20px "Whaley Cut"'), document.fonts.load('16px "Whaley Hand"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0;
  await Promise.all([Sdk.initSdk(), fonts]);
  player = await Sdk.username();
  s = load(); G.rollQuests(s); view.sleepy = s.stats.clicks === 0;
  $('app').hidden = false; grain(); paintStatic(); scene = new Scene($('scene'));
  const cur = document.createElement('canvas'); cur.width = cur.height = 44; icon(cur.getContext('2d'), 'hand', 44); $('stage').style.cursor = `url(${cur.toDataURL()}) 20 22, pointer`; ui = new UI(s, act);
  Sdk.onLogin(loggedIn);
  Sdk.onMuteSetting(m => { Audio.setAudio({ forced: m }); syncSound(); }); syncSound(); input(); resize();
  new ResizeObserver(resize).observe($('stage'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); save(); } }); addEventListener('pagehide', save);
  setInterval(() => { if (document.hidden) pump(performance.now(), false); }, 1000);
  Sdk.loadingStop(); Sdk.gameplay(true); // the first frame is already playable
  $('loading').classList.add('off');
  welcomeBack((Date.now() - s.t) / 1000); last = performance.now();
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local) window.__game = { get s() { return s; }, G, scene, ui, step, tickle, view, save, loggedIn, catchFish, hitPirate, setLast: () => { last = performance.now(); } };
  if (!(local && new URLSearchParams(location.search).has('capture'))) requestAnimationFrame(loop);
}
boot();
