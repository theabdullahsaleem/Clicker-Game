// The animated stage: sky, sea, whale, tiny town, particles.
import { whale, WORKER_ART, HOUSES, HOLE, pirate, LOOPS, backY, pearl, goldfish, icon, E, S, INK, PAPER, at, setTake, getTake } from './art.js';
import { fmt } from './format.js';

/** Flat paint for each sea. band = the lighter strip of sky above the horizon. */
const SKY = {
  tropic: { sky: '#bcdcd3', band: '#dce8cf', sea: '#4b98a0', deep: '#3a8390', sun: '#efb73e', hill: '#8fb9a0', cloud: '#fbf3df' },
  sunset: { sky: '#eda86f', band: '#f5c983', sea: '#a8627a', deep: '#8d4f6c', sun: '#dd5f45', hill: '#c97c66', cloud: '#fbe3c0' },
  arctic: { sky: '#cbdcdd', band: '#e9ece0', sea: '#6b9fac', deep: '#568b9b', sun: '#f5d68a', hill: '#f4f1e2', cloud: '#fbf6ea' },
  candy:  { sky: '#f0c3b4', band: '#f7dcc0', sea: '#86b5ac', deep: '#6fa197', sun: '#fbf3df', hill: '#d99aa0', cloud: '#fdf0e2' },
  night:  { sky: '#2e3050', band: '#434267', sea: '#2f5068', deep: '#254257', sun: '#f5e3b0', hill: '#3b3c5c', cloud: '#5d5b80' },
};
const R = Math.random, { sin, cos, PI, min, max, floor, abs } = Math;
const LAUGH = ['ha', 'hee', 'heh', 'hoo', 'pfft', 'hihi'];
const pseudo = i => { const x = sin(i * 127.1) * 43758.5453; return x - floor(x); };

export class Scene {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false });
    this.t = 0; this.squash = 0; this.sv = 0; this.happy = 0; this.shake = 0; this.blinkIn = 2; this.blink = 0;
    this.parts = []; this.texts = []; this.fish = null; this.diveT = -1; this.flash = 0; this.pops = {}; this.popLog = [];
    this.calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tilt = 0; this.tv = 0; this.look = [0, 0]; this.ptr = null; this.idle = 0; this.wow = 0; this.ship = null; this.rings = []; this.pulse = 0;
    this.pad = { top: 90, bottom: 70 }; this.cache = new Map(); this.cacheSea = '';
  }
  /** Draw a static piece from a cached bitmap, rendering it on first use. box is [x, y, w, h] in world units. */
  part(c, key, [x, y, w, h], draw) {
    if (!key.startsWith('=')) key += '~' + getTake();
    let cv = this.cache.get(key);
    if (!cv) {
      const q = this.k * this.dpr; cv = document.createElement('canvas'); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q);
      const g = cv.getContext('2d'); g.scale(cv.width / w, cv.height / h); g.translate(-x, -y); draw(g); this.cache.set(key, cv);
    }
    c.drawImage(cv, x, y, w, h);
  }
  /** Like part(), but only the piece to the right of `cut`. */
  front(c, key, box, draw, cut) {
    const [x, y, w, h] = box; key += '~' + getTake(); if (!this.cache.has(key)) this.part(this.scratch ||= document.createElement('canvas').getContext('2d'), key.split('~')[0], box, g => draw(g));
    const cv = this.cache.get(key), sx = Math.round((cut - x) * cv.width / w), wx = x + sx * w / cv.width; c.drawImage(cv, sx, 0, cv.width - sx, cv.height, wx, y, x + w - wx, h);
  }
  worker(c, id, t) {
    const L = LOOPS[id];
    if (!L) return WORKER_ART[id](c, t, (key, box, draw) => this.part(c, key, box, draw));
    const f = floor((t % L[0]) / L[0] * L[1]); this.part(c, '=' + id + f, L[2], g => { const now = getTake(); setTake(f % 3); WORKER_ART[id](g, (f + .5) / L[1] * L[0]); setTake(now); });
  }
  pearl(c, x, y, r, gold) { c.drawImage(this.pearlArt(!!gold), x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3); }
  pearlArt(gold) { const key = 'pearl' + gold; if (!this.cache.has(key)) { const cv = document.createElement('canvas'), q = Math.ceil(23 * this.k * this.dpr); cv.width = cv.height = q; const g = cv.getContext('2d'); g.scale(q / 23, q / 23); pearl(g, 11.5, 11.5, 10, gold); this.cache.set(key, cv); } return this.cache.get(key); }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    const free = h - this.pad.top - this.pad.bottom;
    this.k = min(w / 655, free / 400, 1.7); this.cache.clear();
    this.x0 = w / 2 + 40 * this.k; this.y0 = this.pad.top + free * .5 + 62 * this.k;
  }
  toWorld(x, y) { return [(x - this.x0) / this.k, (y - this.y0) / this.k]; }

  /** React to a tickle at screen position. */
  poke(x, y, value, big, auto, crit) {
    const [wx, wy] = this.toWorld(x, y); this.idle = 0;
    this.sv = min(this.sv + (auto ? 1.5 : crit ? 9 : 5.5), 10); this.happy = max(this.happy, auto ? .5 : 1);
    if (!auto) this.tv += max(-1, min(1, wx / 240)) * (crit ? 2.2 : 1.1);
    const n = auto ? 1 : crit ? 9 : big ? 3 : 3;
    for (let i = 0; i < n; i++) this.spout(big || crit);
    if (auto) return;
    this.rings.push({ x: wx, y: wy, t: 0, crit, a: (R() - .5) * 1.2 }); if (this.rings.length > 8) this.rings.shift();
    this.col = ((this.col || 0) + 1) % 3; this.text(wx + (this.col - 1) * 84 + (R() - .5) * 20, wy - 14 - R() * 34, '+' + fmt(value), crit || big ? '#efb73e' : PAPER, crit ? 44 : big ? 32 : 27);
    if (crit) this.text(196, -150, 'HA HA HA!', '#ea8f78', 46); else if (R() < .22) this.text(232 + R() * 30, -62 - R() * 40, LAUGH[floor(R() * LAUGH.length)], PAPER, 24);
  }
  add(p) { if (this.parts.length > 260) this.parts.shift(); p.max = p.life; p.rot = R() * 6; this.parts.push(p); }
  spout(big) {
    const a = (R() - .5) * .9;
    this.add({ k: 'pearl', gold: big && R() < .6, x: HOLE[0], y: HOLE[1] - 4 + this.bob(), vx: sin(a) * 200 - 10, vy: -300 - R() * 160, g: 700, life: 1.5, r: 6 + R() * 4, home: .42 + R() * .25 });
    this.add({ k: 'drop', x: HOLE[0], y: HOLE[1] + this.bob(), vx: sin(a * 1.4) * 170, vy: -250 - R() * 190, g: 760, life: 1.1, r: 3 + R() * 4, sea: 1 });
  }
  text(x, y, s, color, size) { if (this.texts.length > 6) this.texts.shift(); this.texts.push({ x, y, s, color, size, t: 0 }); }
  burst(x, y, n, gold) { for (let i = 0; i < n; i++) { const a = R() * 6.28, v = 90 + R() * 240; this.add({ k: 'pearl', gold, x, y, vx: cos(a) * v, vy: sin(a) * v - 120, g: 420, life: 1.1, r: 5 + R() * 5 }); } }
  splashWave() { for (let i = 0; i < 46; i++) this.add({ k: 'drop', x: (R() - .5) * 560, y: 50, vx: (R() - .5) * 260, vy: -200 - R() * 330, g: 720, life: 1.3, r: 4 + R() * 7 }); if (!this.calm) this.shake = .5; }
  /** Sky full of pearls for the Pearl Rain power. */
  rain() { const half = this.w / 2 / this.k; for (let i = 0; i < 60; i++) this.add({ k: 'pearl', gold: R() < .4, x: (R() * 2 - 1) * half, y: -330 - R() * 320, vx: 0, vy: 90, g: 420, life: 1.9, r: 7 + R() * 6 }); }
  startPirate(hp, time) { this.ship = { hp, max: hp, time, t: 0, hit: 0, gone: 0, won: false, d: R() < .5 ? 1 : -1 }; this.wow = 2.2; }
  shipPos() { const p = this.ship; if (!p) return null; const half = this.w / 2 / this.k, mid = (this.w / 2 - this.x0) / this.k, inn = min(1, p.t / 1.6), ease = 1 - (1 - inn) ** 3, off = p.gone ? p.gone * p.gone * 1.4 : 1 - ease; return [mid + p.d * (half * .5 + off * half * 1.1) + sin(p.t * .8) * 14, 112 + sin(p.t * 1.9) * 5 + (p.won ? p.gone * 60 : 0)]; }
  hitShip(x, y) { const p = this.shipPos(); if (!p || this.ship.gone || this.ship.t < .5) return null; const [wx, wy] = this.toWorld(x, y); return abs(wx - p[0]) < max(95, 46 / this.k) && wy > p[1] - 150 && wy < p[1] + 50 ? p : null; }
  popWorker(id) { this.pops[id] = 1; }
  startDive() { this.diveT = 0; }
  spawnFish() { const d = R() < .5 ? 1 : -1; this.fish = { t: 0, d, life: 11 }; }
  fishPos() { const f = this.fish; if (!f) return null; const half = this.w / 2 / this.k; const p = f.t / f.life; const hop = Math.abs(sin(f.t * 1.9)); return [f.d * (-half - 40 + p * (half * 2 + 80)) - (this.x0 - this.w / 2) / this.k, 118 - hop * 150, cos(f.t * 1.9) * (sin(f.t * 1.9) > 0 ? -1 : 1)]; }
  hitFish(x, y) { const p = this.fishPos(); if (!p) return null; const [wx, wy] = this.toWorld(x, y); return Math.hypot(wx - p[0], wy - p[1]) < max(52, 34 / this.k) ? p : null; }
  bob() { return sin(this.t * 1.3) * 6; }

  update(dt, view) {
    this.t += dt; dt = min(dt, .05);
    this.tv += (-this.tilt * 260 - this.tv * 9) * dt; this.tilt += this.tv * dt;
    this.wow = max(0, this.wow - dt); this.pulse = max(0, this.pulse - dt * 5); this.idle += dt;
    const aim = this.ptr ? [max(-1, min(1, (this.ptr[0] - this.x0 - 175 * this.k) / (170 * this.k))), max(-1, min(1, (this.ptr[1] - this.y0 + 24 * this.k) / (130 * this.k)))] : [sin(this.t * .5) * .8, sin(this.t * .37) * .5];
    for (const i of [0, 1]) this.look[i] += (aim[i] - this.look[i]) * min(1, dt * 7);
    for (const q of this.rings) q.t += dt; this.rings = this.rings.filter(q => q.t < .45);
    if (this.ship && !view.paused) { const p = this.ship; p.t += dt; p.hit = max(0, p.hit - dt * 6); if (p.gone) { p.gone += dt; if (p.gone > 1.6) this.ship = null; } else if (p.t > p.time) p.gone = .01; }
    this.puff = (this.puff || 3) - dt; if (this.puff < 0) { this.puff = 4 + R() * 3; if (view.sleepy || this.idle > 3) for (let i = 0; i < 5; i++) this.add({ k: 'drop', x: HOLE[0], y: HOLE[1] + this.bob(), vx: (R() - .5) * 60, vy: -120 - R() * 80, g: 380, life: .8, r: 3 + R() * 3 }); }
    this.sv += (-this.squash * 420 - this.sv * 13) * dt; this.squash += this.sv * dt * 2.4; this.squash = max(-1, min(1.4, this.squash));
    this.happy = max(view.splash ? 1 : 0, this.happy - dt * 1.5); this.shake = max(0, this.shake - dt); this.flash = max(0, this.flash - dt * 1.4);
    this.blinkIn -= dt; if (this.blinkIn < 0) { this.blink = .13; this.blinkIn = 2 + R() * 3; } this.blink -= dt;
    if (view.splash && !this.calm) { this.emit = (this.emit || 0) + dt * 13; while (this.emit > 1) { this.emit--; this.spout(true); } }
    for (const k in this.pops) { this.pops[k] -= dt * 2.6; if (this.pops[k] <= 0) delete this.pops[k]; }
    if (this.fish && !view.paused && (this.fish.t += dt) > this.fish.life) this.fish = null;
    const goal = [(this.w / 2 - 60 - this.x0) / this.k, (this.pad.top * .35 - this.y0) / this.k];
    for (const p of this.parts) {
      if (p.home && p.max - p.life > p.home) { const q = min(1, dt * 9); const drag = .9 ** (dt * 60); p.g = 0; p.vx *= drag; p.vy *= drag; p.x += (goal[0] - p.x) * q; p.y += (goal[1] - p.y) * q; if (abs(p.x - goal[0]) + abs(p.y - goal[1]) < 30) { p.life = 0; this.pulse = 1; } }
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.sea && p.y > 78 && p.vy > 0) p.life = min(p.life, .06); }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const x of this.texts) { x.t += dt; x.y -= dt * 75 * (1 - x.t * .6); } this.texts = this.texts.filter(x => x.t < 1.1);
    if (this.diveT >= 0) { this.diveT += dt; if (this.diveT > 2.6) this.diveT = -1; }
  }

  /** view: { sea, hat, workers, splash, sleepy } */
  draw(view) {
    const c = this.c, { w, h, k, t, x0, y0 } = this, P = SKY[view.sea], night = view.sea === 'night';
    if (this.cacheSea !== view.sea) { this.cacheSea = view.sea; this.cache.clear(); }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    setTake(this.calm ? 0 : floor(t * 4.5) % 3);
    const hz = y0 + 2 * k, take = getTake();
    c.fillStyle = P.sky; c.fillRect(0, 0, w, hz + 2); c.fillStyle = P.band; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= w + 30; x += 30) c.lineTo(x, hz - (74 + sin(x / (88 * k)) * 9 + sin(x / (31 * k)) * 4) * k); c.lineTo(w + 30, hz); c.fill();
    if (night) for (let i = 0; i < 34; i++) { if (pseudo(i + take * 7) < .12) continue; const x = pseudo(i + 3) * w, y = pseudo(i + 5) * hz * .8, q = (1.6 + pseudo(i + 9) * 2.6) * max(.8, k); c.strokeStyle = '#f5e3b0'; c.lineWidth = 1.5 * max(.8, k); c.beginPath(); c.moveTo(x - q, y); c.lineTo(x + q, y); c.moveTo(x, y - q); c.lineTo(x, y + q); c.stroke(); }
    // sun with a few pen rays, or the moon
    c.save(); c.translate(w * (w < 520 && innerHeight > innerWidth ? .8 : .17), this.pad.top + 50 * k); c.scale(k, k);
    this.part(c, 'sun', [-72, -72, 144, 144], g => { E(g, 0, 0, 34, 33, P.sun, 3.4); if (night) { E(g, -10, -8, 6, 5, null, 2.4); E(g, 9, 9, 8, 7, null, 2.4); } else for (let i = 0; i < 12; i++) { const a = i * PI / 6 + take * .05, q = i % 2 ? 54 : 61; S(g, `M${(cos(a) * 44).toFixed(1)} ${(sin(a) * 44).toFixed(1)}L${(cos(a) * q).toFixed(1)} ${(sin(a) * q).toFixed(1)}`, null, 3.2); } }); c.restore();
    // distant islands
    c.save(); c.translate(0, hz); c.scale(k, k); for (const [u, s, v] of [[.04, 1.1, 0], [.6, .7, 1], [.93, 1.3, 0]]) at(c, w * u / k, 3, 0, s, s, () => this.part(c, 'isle' + v, [-112, -62, 224, 66], g => S(g, v ? 'M-88 0C-70 -14 -52 -18 -34 -34C-18 -50 8 -48 20 -30C34 -20 62 -18 84 0' : 'M-104 0C-86 -18 -66 -16 -50 -30C-34 -52 0 -60 24 -40C44 -24 70 -26 102 0', P.hill, 3))); c.restore();
    for (let i = 0; i < 4; i++) { const s = (.62 + pseudo(i) * .55) * k, span = w + 300 * k, cx = ((pseudo(i + 7) * span + t * (5 + pseudo(i) * 7)) % span) - 150 * k, cy = this.pad.top * .6 + pseudo(i + 21) * (hz - this.pad.top) * .5; c.save(); c.translate(cx, cy); c.scale(s, s); this.part(c, 'cloud' + i % 2, [-76, -52, 152, 76], g => S(g, i % 2 ? 'M-60 14C-74 8 -66 -12 -48 -8C-44 -30 -14 -32 -6 -16C6 -34 36 -28 36 -8C56 -14 70 6 56 14Z' : 'M-66 14C-72 -2 -54 -10 -42 -4C-38 -36 4 -42 12 -16C24 -28 46 -20 44 -4C60 -8 68 8 62 14Z', P.cloud, 3)); c.restore(); }
    // back sea
    c.fillStyle = P.sea; c.fillRect(0, hz, w, h - hz); this.waves(hz, 2.5, 46, INK, .3, 2.6);
    // pen ticks on the water, redrawn a few times a second
    c.strokeStyle = PAPER; c.lineCap = 'round'; for (let i = 0; i < 22; i++) { const x = ((pseudo(i + 60) * (w + 80) + t * 6 * k) % (w + 80)) - 40, y = hz + (.1 + pseudo(i + 70) * .86) * (h - hz), l = (9 + pseudo(i + 20) * 12) * k, j = pseudo(i + take * 13) * 2 * k; c.globalAlpha = .6; c.lineWidth = 2.2 * k; c.beginPath(); c.moveTo(x - l, y + j); c.quadraticCurveTo(x - l * .5, y - 5 * k, x, y); c.quadraticCurveTo(x + l * .5, y + 5 * k - j, x + l, y - j); c.stroke(); } c.globalAlpha = 1;
    c.save(); c.translate(x0, y0); c.scale(k, k);
    if (this.shake > 0) c.translate(sin(t * 70) * this.shake * 9, cos(t * 61) * this.shake * 7);
    const n = view.workers, L = -x0 / k, RR = (w - x0) / k, top = (this.pad.top - y0) / k;
    const pop = id => 1 + sin((this.pops[id] || 0) * PI) * .3;
    const many = (id, cap, step) => { const v = n[id] || 0; return v ? min(cap, 1 + floor((v - 1) / step)) : 0; };
    // sky workers
    for (let i = many('castle', 1, 10) - 1; i >= 0; i--) at(c, L + max(138, 112 / k), top + 96 + i * 66 + sin(t * .7 + i * 2) * 7, 0, .95 * pop('castle'), .95 * pop('castle'), () => this.worker(c, 'castle', t + i));
    for (let i = many('balloon', 2, 8) - 1; i >= 0; i--) { const span = RR - L + 160, bx = L - 80 + ((i * span / 2 + 250 + t * 9) % span); at(c, bx, top + 62 + i * 40 + sin(t * .9 + i * 2) * 9, 0, .85 * pop('balloon'), .85 * pop('balloon'), () => this.worker(c, 'balloon', t + i)); }

    const kit = (key, box, draw) => this.part(c, key, box, draw);
    // whale, including the dive animation
    let dy = this.bob(), rot = sin(t * .9) * .012;
    if (this.diveT >= 0) { const d = this.diveT; if (d < 1.1) { const q = d / 1.1; dy += -60 * sin(q * PI) + q * q * 420; rot += q * .5; } else { const q = min(1, (d - 1.3) / .9); dy += q < 0 ? 420 : 420 * (1 - q) ** 2 - sin(q * PI) * 50; rot += q < 0 ? 0 : -(1 - q) * .35; } }
    c.save(); c.translate(0, dy); c.rotate(rot);
    const nap = view.sleepy || this.idle > 40;
    whale(c, { part: kit, front: (key, box, draw, cut) => this.front(c, key, box, draw, cut), t, squash: this.squash, tilt: max(-.09, min(.09, this.tilt)), happy: nap ? 0 : this.happy, mood: nap ? 'sleep' : view.splash ? 'party' : this.wow > 0 ? 'wow' : 'calm', blink: this.blink > 0, sea: view.sea, hat: view.hat, look: this.look }, () => {
      const stand = (id, x, s, off = 0) => at(c, x, backY(x) + 6 + off, 0, s * pop(id), s * (2 - pop(id)) ** -1 * 1, () => this.worker(c, id, t + x * .1 + 50));
      [[-112, .88], [26, .72]].slice(0, many('lighthouse', 2, 15)).forEach(([x, s]) => stand('lighthouse', x, s));
      [[-24, .98], [66, .78]].slice(0, many('mill', 2, 10)).forEach(([x, s]) => stand('mill', x, s));
      [[-76, .8], [96, .56], [-128, .46]].slice(0, many('palm', 3, 8)).forEach(([x, s]) => stand('palm', x, s, 3));
      let crew = 0; for (const id in n) crew += n[id]; [[-50, 1], [6, .9], [46, .86], [-98, .74]].forEach(([x, s], i) => { if (crew >= [10, 35, 90, 180][i]) at(c, x, backY(x) + 9, 0, s, s, () => this.part(c, 'house' + i % 3, [-24, -44, 48, 48], HOUSES[i % 3])); });
      for (let i = 0; i < many('crab', 4, 5); i++) { const x = -104 + i * 46 + sin(t * .5 + i * 1.7) * 15; at(c, x, backY(x) + 17 + (i % 3) * 5, 0, .62 * pop('crab'), .62 * pop('crab'), () => this.worker(c, 'crab', t + i)); }
    });
    if (nap) { c.fillStyle = PAPER; c.strokeStyle = INK; for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; c.globalAlpha = sin(q * PI); c.font = `${18 + q * 22}px "Whaley Cut"`; c.lineWidth = 5; c.strokeText('Z', 236 + q * 44, -66 - q * 80); c.fillText('Z', 236 + q * 44, -66 - q * 80); } c.globalAlpha = 1; }
    c.restore();

    for (let i = 0; i < many('gull', 4, 6); i++) { const a = t * (.34 + i * .03) + i * 1.9, rx = min(250, RR - 50), x = cos(a) * rx, d = sin(a) > 0 ? -1 : 1; at(c, x, -205 - (i % 3) * 30 + sin(a * 2 + i) * 16, 0, d * .62 * pop('gull'), .62 * pop('gull'), () => this.worker(c, 'gull', t + i * .7)); }
    for (let i = 0; i < many('sub', 2, 8); i++) { const x = (i ? -1 : 1) * 60 + sin(t * .25 + i * 3) * 130; at(c, x, 158 + i * 14 + sin(t + i) * 5, 0, (cos(t * .25 + i * 3) > 0 ? 1 : -1) * .9 * pop('sub'), .9 * pop('sub'), () => this.worker(c, 'sub', t + i)); }
    c.restore();

    // translucent front sea over the belly
    const fy = y0 + 62 * k; c.globalAlpha = .7; this.waves(fy, 6, 90, P.deep, 1); c.globalAlpha = 1; this.waves(fy, 6, 90, INK, 1, 3); this.waves(fy + 9 * k, 6, 90, PAPER, 1, 3.4);

    c.save(); c.translate(x0, y0); c.scale(k, k);
    for (let i = 0; i < many('penguin', 2, 6); i++) { const px = [L + 52, RR - 60, L + 128][i]; at(c, px, [96, 104, 142][i] + sin(t * 1.5 + i) * 4, sin(t * 1.2 + i) * .03, (i === 1 ? -1 : 1) * .9 * pop('penguin'), .9 * pop('penguin'), () => this.worker(c, 'penguin', t + i)); }
    for (let i = 0; i < many('tug', 2, 6); i++) { const span = RR - L + 140, x = L - 70 + ((i * span / 2 + t * 17) % span); at(c, x, 128 + i * 15 + sin(t * 1.7 + i) * 4, sin(t * 1.4 + i) * .04, .78 * pop('tug'), .78 * pop('tug'), () => this.worker(c, 'tug', t + i)); }
    const sp = this.shipPos(); if (sp) { const p = this.ship, d = p.d; c.save(); c.translate(sp[0], sp[1]); c.save(); c.rotate(sin(p.t * 1.5) * .05 + sin(p.t * 60) * p.hit * .06); c.scale(-d * .95 * (1 + p.hit * .06), .95 * (1 - p.hit * .05)); if (p.won) c.globalAlpha = max(0, 1 - p.gone * .7); pirate(c, t, kit); c.restore();
      if (!p.gone) { const bw = 110, q = p.hp / p.max, left = 1 - p.t / p.time; c.fillStyle = INK; c.beginPath(); c.roundRect(-bw / 2 - 3, -150, bw + 6, 20, 10); c.fill(); c.fillStyle = '#dd5f45'; if (q > 0) { c.beginPath(); c.roundRect(-bw / 2, -147, max(10, bw * q), 10, 5); c.fill(); } c.fillStyle = '#efb73e'; c.fillRect(-bw / 2 + 4, -135.5, (bw - 8) * left, 3); const fs = max(24, 15 / k); c.font = `${fs}px "Whaley Cut"`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = fs * .25; c.strokeStyle = INK; const tx = this.fit(c, 'Pirates! Tap them!', sp[0], 62) - sp[0]; c.strokeText('Pirates! Tap them!', tx, -160); c.fillStyle = PAPER; c.fillText('Pirates! Tap them!', tx, -160); } c.restore(); }
    for (const q of this.rings) { const e = q.t / .45; c.globalAlpha = 1 - e; c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 3.4; c.beginPath(); for (let i = 0, n = q.crit ? 11 : 6; i < n; i++) { const a = q.a + i / n * PI * 2, d = 24 + e * (q.crit ? 60 : 26), l = (q.crit ? 20 : 11) * (1 - e); c.moveTo(q.x + cos(a) * d, q.y + sin(a) * d); c.lineTo(q.x + cos(a) * (d + l), q.y + sin(a) * (d + l)); } c.stroke(); c.save(); c.translate(q.x + sin(q.t * 40) * 13, q.y); c.rotate(q.a + sin(q.t * 40) * .35); c.scale(.72, .72); this.part(c, 'feather', [-38, -38, 76, 76], g => { g.translate(-38, -38); icon(g, 'hand', 76); }); c.restore(); } c.globalAlpha = 1;
    if (view.party) for (let i = 0; i < 8; i++) { const q = (t * (.5 + pseudo(i) * .4) + pseudo(i + 4)) % 1, px = -230 + pseudo(i + 8) * 470 + sin(t * 2 + i) * 14; c.globalAlpha = (1 - q) * .85; E(c, px, 90 - q * 250, 10 + pseudo(i) * 14, 10 + pseudo(i) * 14, 'rgba(253,248,236,.35)', 2.6, 0, PAPER); } c.globalAlpha = 1;
    const f = this.fishPos(); if (f) { c.save(); c.translate(f[0], f[1]); c.scale(this.fish.d * 1.15, 1.15); c.rotate(f[2] * .5); goldfish(c, t); c.restore(); }
    for (const p of this.parts) {
      c.globalAlpha = min(1, p.life / p.max * 2.2);
      if (p.k === 'pearl') this.pearl(c, p.x, p.y, p.r, p.gold);
      else if (p.k === 'drop') { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.ellipse(p.x, p.y, p.r * .85, p.r * 1.15, 0, 0, 7); c.fill(); c.stroke(); }
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const x of this.texts) { const s = max(x.size * (x.t < .12 ? .6 + x.t * 4 : 1.08), 14 / k); c.globalAlpha = min(1, (1.1 - x.t) * 3); c.font = `${s}px "Whaley Cut", sans-serif`; c.lineWidth = s * .2; c.strokeStyle = INK; const tx = this.fit(c, x.s, x.x, 62); c.strokeText(x.s, tx, x.y); c.fillStyle = x.color; c.fillText(x.s, tx, x.y); }
    c.restore(); c.globalAlpha = 1;
    if (this.flash > 0) { c.fillStyle = `rgba(251,243,223,${this.flash * .5})`; c.fillRect(0, 0, w, h); }
    if (this.diveT >= 0) { const d = this.diveT, a = d < .8 ? 0 : d < 1.3 ? (d - .8) / .5 : max(0, 1 - (d - 1.3) / .6); if (a) { c.globalAlpha = a; c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.globalAlpha = 1; } }
  }
  /** Keeps centred text at world x inside the stage, clear of the buttons (side, in screen pixels). */
  fit(c, s, x, side) { const half = c.measureText(s).width / 2, l = (side - this.x0) / this.k + half, r = (this.w - side - this.x0) / this.k - half; return l > r ? (l + r) / 2 : max(l, min(r, x)); }
  /** A wavy edge: filled down to the bottom, or just a pen line when lw is given. */
  waves(y, amp, len, color, speed, lw) {
    const c = this.c, k = this.k, w = this.w;
    c.beginPath(); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, y + sin(x / (len * k) + this.t * speed * 1.4) * amp * k + sin(x / (len * .43 * k) - this.t * speed) * amp * .4 * k);
    if (lw) { c.strokeStyle = color; c.lineWidth = lw * k; c.lineJoin = 'round'; c.stroke(); } else { c.lineTo(w + 8, this.h); c.lineTo(0, this.h); c.fillStyle = color; c.fill(); }
  }
}
