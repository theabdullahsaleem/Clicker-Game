// Builds and refreshes the HTML interface around the stage.
import * as D from './data.js';
import * as G from './engine.js';
import { fmt, fmtTime } from './format.js';
import { icon, HAT_ART, whale } from './art.js';

export const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } };
const cls = (e, c, on) => { if (e['_' + c] !== on) { e['_' + c] = on; e.classList.toggle(c, on); } };
const DPR = () => Math.min(3, Math.max(2, window.devicePixelRatio || 1));

export function paint(cv, size, fn) { const r = DPR(); cv.width = cv.height = size * r; cv.style.width = cv.style.height = size + 'px'; const c = cv.getContext('2d'); c.scale(r, r); fn(c); return cv; }
export const iconCanvas = (name, size) => paint(document.createElement('canvas'), size, c => icon(c, name, size));
export const paintStatic = () => document.querySelectorAll('canvas[data-icon]').forEach(cv => paint(cv, +cv.dataset.size, c => icon(c, cv.dataset.icon, +cv.dataset.size)));

const TABS = [['crew', 'Crew', 'crab'], ['up', 'Upgrades', 'upgrade'], ['dive', 'Dive', 'star'], ['album', 'Album', 'trophy']];

export class UI {
  constructor(s, act) { this.s = s; this.act = act; this.tab = 'crew'; this.buy = 1; this.tabs = {}; this.refs = {}; this.buildTabs(); this.open('crew'); }
  setState(s) { this.s = s; this.open(this.tab); }

  buildTabs() {
    for (const [id, name, ic] of TABS) {
      const b = el('button', 'tab'); b.setAttribute('role', 'tab'); b.append(iconCanvas(ic, 30), name); const dot = el('span', 'dot'); dot.hidden = true; b.append(dot);
      b.onclick = () => { this.act.sound('tab'); if (this.folded) this.fold(false); this.open(id); }; $('tabs').append(b); this.tabs[id] = { b, dot };
    }
    // On phones the list can be folded away to give the whale the whole screen.
    const f = this.foldBtn = el('button', 'tab'); f.id = 'fold'; f.onclick = () => { this.act.sound('tab'); this.fold(!this.folded); }; $('tabs').append(f); this.fold(false);
  }
  fold(on) { this.folded = on; $('app').classList.toggle('folded', on); this.foldBtn.textContent = ''; this.foldBtn.append(iconCanvas(on ? 'showList' : 'hideList', 30), on ? 'Show' : 'Hide'); }
  open(id) {
    const same = this.tab === id, y = $('list').scrollTop; this.tab = id; this.refs = {};
    for (const k in this.tabs) this.tabs[k].b.setAttribute('aria-selected', k === id);
    const box = $('list'); box.textContent = ''; this[id](box); box.scrollTop = same ? y : 0; this.update();
  }
  card({ ic, nm, ds, extra = '' }) {
    const b = el('button', 'card ' + extra); const i = el('div', 'ic'); const big = innerWidth >= 1200 ? 58 : innerWidth >= 700 && innerHeight > innerWidth ? 62 : 50; i.append(iconCanvas(ic, big));
    const mid = el('div'), n = el('div', 'nm', nm), d = el('div', 'ds', ds), price = el('div', 'price'); mid.append(n, d); b.append(i, mid, price); return { b, n, d, price };
  }

  crew(box) {
    const seg = el('div', 'seg', '<b>Hire crew</b>');
    for (const v of [1, 10, 'Max']) { const b = el('button', this.buy === v ? 'on' : '', v === 'Max' ? 'Max' : 'x' + v); b.onclick = () => { this.buy = v; this.act.sound('tab'); this.open('crew'); }; seg.append(b); }
    box.append(seg);
    for (const w of D.WORKERS) {
      const r = this.card({ ic: w.id, nm: '', ds: '' }); r.bar = el('div', 'bar', '<i></i><span></span>'); r.b.append(r.bar);
      r.price.innerHTML = '<span></span><small></small>'; r.b.onclick = () => this.act.hire(w.id, this.amount(w.id)); this.refs[w.id] = r; box.append(r.b);
    }
  }
  amount(id) { return this.buy === 'Max' ? Math.max(1, G.maxAffordable(this.s, id)) : this.buy; }
  updateCrew() {
    const s = this.s; let hidden = 0;
    for (const w of D.WORKERS) {
      const r = this.refs[w.id], own = s.workers[w.id] || 0, known = own > 0 || s.run >= w.base * .35 || w.id === 'crab';
      if (!known) hidden++;
      r.b.hidden = hidden > 1; if (r.b.hidden) continue;
      const n = this.amount(w.id), cost = G.workerCost(s, w.id, n), can = known && s.pearls >= cost;
      cls(r.b, 'locked', !known); cls(r.b, 'can', can); cls(r.b, 'guide', can && w.id === 'crab' && own === 0 && !s.dives);
      if (!known) { set(r.n, '???'); set(r.d, 'Keep earning to discover'); } else { const t = w.name + '|' + own; if (r.t !== t) { r.t = t; r.n._v = null; r.n.innerHTML = `${w.name} ${own ? `<span class="own">x${own}</span>` : ''}`; } set(r.d, own ? `${fmt(G.workerEach(s, w.id) * own)} per second` : w.desc); }
      set(r.price.firstChild, fmt(known ? cost : w.base)); set(r.price.lastChild, known ? (own || n > 1 ? `Hire ${n}` : 'Hire') : 'pearls');
      const next = G.nextMilestone(own), prev = [...D.MILESTONES].reverse().find(m => m <= own) || 0; r.bar.hidden = !own || !next;
      if (own && next) { r.bar.firstChild.style.transform = `scaleX(${(own - prev) / (next - prev)})`; set(r.bar.lastChild, `${own} / ${next} for x2 earnings`); }
    }
  }

  up(box) { this.upKey = ''; this.upBox = box; }
  updateUp() {
    const s = this.s, list = D.UPGRADES.filter(u => G.upgradeVisible(s, u)).slice(0, 14), key = list.map(u => u.id).join() + s.stats.upgrades;
    if (key !== this.upKey) {
      this.upKey = key; const box = this.upBox, y = box.scrollTop; box.textContent = ''; this.refs = {};
      box.append(el('div', 'seg', '<b>Upgrades</b>'));
      if (!list.length) box.append(el('p', 'note', 'Nothing here yet. Hire more crew and new upgrades will appear.'));
      for (const u of list) { const r = this.card({ ic: u.icon, nm: u.name, ds: u.desc }); r.price.textContent = fmt(u.cost); r.b.onclick = () => this.act.upgrade(u.id); this.refs[u.id] = r; box.append(r.b); }
      box.scrollTop = y;
    }
    for (const u of list) cls(this.refs[u.id].b, 'can', s.pearls >= u.cost);
  }

  dive(box) {
    const s = this.s, b = el('div', 'divebox'); const row = el('div', 'row'); row.append(iconCanvas('star', 40)); this.gain = el('span'); row.append(this.gain);
    this.diveNote = el('div'); this.diveBar = el('div', 'bar', '<i></i><span></span>'); this.diveBtn = el('button', 'big', 'Deep Dive'); this.diveBtn.onclick = () => this.act.askDive();
    b.append(el('div', '', 'Dive now to collect'), row, this.diveBar, this.diveBtn, this.diveNote); box.append(b);
    box.append(el('p', 'note', `Diving starts a new journey: crew, upgrades and pearls reset, but starfish are forever. Every starfish you ever collect gives <b>+5% earnings</b>.`));
    this.starHead = el('h3'); box.append(this.starHead);
    for (const p of D.PERKS) { const r = this.card({ ic: p.icon, nm: p.name, ds: '', extra: 'star' }); r.b.onclick = () => this.act.perk(p.id); this.refs[p.id] = r; box.append(r.b); } void s;
  }
  updateDive() {
    const s = this.s, n = G.starsFor(s.run), lo = n ? G.runForStars(n) : 0, hi = G.runForStars(n ? n + 1 : 5);
    set(this.gain, `+${fmt(n)}`); this.diveBtn.disabled = n < 1;
    this.diveBar.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (s.run - lo) / (hi - lo)))})`; set(this.diveBar.lastChild, n ? `Next starfish at ${fmt(hi)}` : `${fmt(s.run)} / ${fmt(hi)} pearls this journey`);
    set(this.diveNote, s.starsTotal ? `Current bonus: +${fmt(s.starsTotal * 5)}%` : 'Your first dive unlocks a new sea!'); set(this.starHead, `Starfish perks (${fmt(s.stars)} to spend)`);
    for (const p of D.PERKS) {
      const r = this.refs[p.id], l = G.perk(s, p.id), max = l >= p.max, c = G.perkCost(s, p.id);
      cls(r.b, 'maxed', max); cls(r.b, 'can', !max && s.stars >= c); set(r.n, `${p.name} ${l}/${p.max}`); set(r.d, p.desc(max ? l : l + 1)); set(r.price, max ? 'Max' : fmt(c) + (c === 1 ? ' star' : ' stars'));
    }
  }

  album(box) {
    const s = this.s, have = G.awardCount(s);
    const hats = el('div', 'grid');
    for (const h of D.HATS) { const ok = have >= h.need, b = el('button', 'chip' + (s.hat === h.id ? ' on' : '')); b.disabled = !ok; b.append(paint(document.createElement('canvas'), 46, c => { c.translate(23, h.id === 'party' ? 38 : 30); c.scale(.55, .55); if (h.id === 'none') icon2(c, s.sea); else HAT_ART[h.id](c); }), ok ? h.name : `${h.need} awards`); b.onclick = () => this.act.style('hat', h.id); hats.append(b); }
    const found = Object.keys(s.treasures).length, tre = el('div'); tre.append(el('h3', '', `Treasures ${found}/${D.TREASURES.length} (+${Math.round(G.treasureBonus(s) * 100)}% earnings)`), el('p', 'note', 'Found by chasing off pirates, catching golden fish and diving.'));
    D.TREASURE_SETS.forEach((name, i) => { const g = el('div', 'grid four'); for (const q of D.TREASURES.filter(x => x.set === i)) { const ok = s.treasures[q.id], b = el('div', 'chip item' + (ok ? '' : ' no')); b.append(iconCanvas(q.id, 46), ok ? q.name : '???'); g.append(b); } tre.append(el('p', 'note', `<b>${name}</b>: ${G.setDone(s, i) ? 'complete, +15% earnings!' : 'complete the set for +15% earnings'}`), g); });
    box.append(tre, el('h3', '', 'Whale hats'), hats, el('h3', '', 'Seas')); const seas = el('div', 'grid');
    for (const q of D.SEAS) { const ok = s.dives >= q.dives, b = el('button', 'chip' + (s.sea === q.id ? ' on' : '')); b.disabled = !ok; b.append(paint(document.createElement('canvas'), 46, c => { c.translate(21, 25); icon2(c, q.id); }), ok ? q.name : `${q.dives} dive${q.dives > 1 ? 's' : ''}`); b.onclick = () => this.act.style('sea', q.id); seas.append(b); }
    box.append(seas, el('h3', '', `Awards ${have}/${D.AWARDS.length} (+${have * 2}% earnings)`));
    for (const a of D.AWARDS) { const r = el('div', 'award' + (s.awards[a.id] ? '' : ' no')); r.append(iconCanvas('trophy', 32), el('div', '', `<b>${a.name}</b><span class="ds">${a.desc}</span>`)); box.append(r); }
    box.append(el('h3', '', 'Statistics')); const st = s.stats, t = el('div', 'stats');
    for (const [k, v] of [['Pearls earned', fmt(s.earned)], ['Best income', fmt(st.best) + '/s'], ['Tickles', fmt(st.clicks)], ['Splash Times', fmt(st.splashes)], ['Golden fish', fmt(st.fish)], ['Pirates chased off', fmt(st.pirates)], ['Friendship level', String(s.bond.lvl)], ['Deep Dives', fmt(s.dives)], ['Time played', fmtTime(st.time)]]) t.append(el('span', '', k), el('b', '', v));
    box.append(t);
  }

  /** Refresh whatever is on screen. Called about ten times a second. */
  update() {
    const s = this.s;
    if (this.tab === 'crew') this.updateCrew(); else if (this.tab === 'up') this.updateUp(); else if (this.tab === 'dive') this.updateDive();
    const dot = (id, n) => { const d = this.tabs[id].dot; d.hidden = !n; if (n) set(d, String(n)); };
    dot('up', this.tab === 'up' ? 0 : D.UPGRADES.filter(u => s.pearls >= u.cost && G.upgradeVisible(s, u)).length);
    dot('dive', this.tab === 'dive' ? 0 : D.PERKS.filter(p => G.perk(s, p.id) < p.max && s.stars >= G.perkCost(s, p.id)).length || (G.starsFor(s.run) >= Math.max(5, s.starsTotal) ? '!' : 0));
    this.tabs.dive.b.hidden = !(s.dives || s.run >= 2e6);
    this.updatePowers(); set($('rate'), `${fmt(G.pps(s))} per second`);
    const g = G.currentGoal(s), ready = G.goalReady(s); $('goal').hidden = !g;
    if (g) { cls($('goal'), 'ready', ready); const have = Math.min(g.n, g.get(s)); set($('goal-text'), ready ? 'Goal complete! Tap to collect' : g.text + (g.n > 1 ? ` (${fmt(have)}/${fmt(g.n)})` : '')); set($('goal-prize'), '+' + fmt(G.goalReward(s))); $('goal-fill').style.transform = `scaleX(${have / g.n})`; }
    const due = G.giftReady(s) || s.quests.ids.some(id => G.questReady(s, id)); $('btn-gift').hidden = s.stats.clicks < 30; $('gift-dot').hidden = !due; cls($('btn-gift'), 'ready', due);
    const key = Object.keys(s.buffs).map(b => b + Math.ceil(s.buffs[b])).join();
    if (key !== this.buffKey) { const box = $('buffs'); this.buffKey = key; for (const c of [...box.children]) if (!s.buffs[c.dataset.b]) c.remove(); for (const b in s.buffs) { let c = box.querySelector(`[data-b=${b}]`); if (!c) { c = el('span', 'buff'); c.dataset.b = b; box.append(c); } const d = G.BUFFS[b]; c.textContent = d.pps * d.click === 1 || b === 'splash' ? `${d.name}! ${Math.ceil(s.buffs[b])}s` : `${d.name} x${d.pps > 1 ? d.pps : d.click} ${Math.ceil(s.buffs[b])}s`; } }
  }
  buildPowers() {
    this.pw = {}; for (const p of D.POWERS) { const b = el('button', 'round power'); b.setAttribute('aria-label', p.name); b.title = p.name; b.hidden = true; const sp = el('span'); b.append(iconCanvas(p.id, 42), sp); b.onclick = () => this.act.power(p.id); $('powers').append(b); this.pw[p.id] = { b, sp }; }
  }
  updatePowers() {
    const s = this.s; if (!this.pw) this.buildPowers();
    for (const p of D.POWERS) { const r = this.pw[p.id], c = s.cool[p.id] || 0, on = !!s.buffs[p.id]; r.b.hidden = !G.powerOpen(s, p); cls(r.b, 'ready', !c); cls(r.b, 'on', on); set(r.sp, on || !c ? '' : Math.ceil(c) + 's'); }
    $('btn-bond').hidden = s.stats.clicks < 10; set($('bond-lvl'), String(s.bond.lvl)); $('bond-bar').firstChild.style.transform = `scaleX(${Math.min(1, s.bond.xp / D.bondNeed(s.bond.lvl))})`;
  }
  /** Per-frame values that must feel smooth. */
  frame(pulse = 0) {
    if (pulse !== this.lastPulse) { this.lastPulse = pulse; $('count').style.transform = pulse ? `scale(${1 + pulse * .07})` : ''; }
    const s = this.s, hot = !!s.buffs.splash; set($('pearls'), fmt(s.pearls));
    $('meter-fill').style.transform = `scaleX(${hot ? Math.min(1, s.buffs.splash / G.splashLength(s)) : s.meter})`; cls($('meter'), 'hot', hot); set($('meter-text'), hot ? 'SPLASH TIME! Tickle fast!' : 'Giggle meter');
  }
  toast(ic, title, text) { const t = el('div', 'toast'); t.append(iconCanvas(ic, 34), el('div', '', `<b>${title}</b>${text}`)); const box = $('toasts'); while (box.children.length > 2) box.firstChild.remove(); box.append(t); setTimeout(() => t.classList.add('bye'), 3200); setTimeout(() => t.remove(), 3600); }
  modal(build) { const m = $('modal'), sh = $('sheet'); sh.textContent = ''; build(sh, () => this.closeModal()); m.hidden = false; this.act.pause(true); }
  closeModal() { $('modal').hidden = true; this.act.pause(false); }
}
function icon2(c, sea) { c.scale(.088 / (c.getTransform().a < DPR() * .8 ? .55 : 1), .088 / (c.getTransform().d < DPR() * .8 ? .55 : 1)); whale(c, { t: 0, squash: 0, happy: 0, sea, hat: 'none' }); }
export { el };
