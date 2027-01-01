// The animated stage: sky, sea, whale, tiny town, particles.
import { whale, WORKER_ART, HOUSES, HOLE, pirate, LOOPS, backY, pearl, goldfish, icon, E, INK, at } from './art.js';
import { fmt } from './format.js';

const SKY = {
  tropic: { sky: ['#4fc3ff', '#c9f2ff'], sea: ['#2bb5e8', '#0f6fc2'], sun: '#fff6c4', hill: '#8fdcf0', cloud: '#ffffff' },
  sunset: { sky: ['#ff8a7a', '#ffdf9e'], sea: ['#e0708f', '#6a3fa0'], sun: '#fff0b8', hill: '#f2a08e', cloud: '#ffe9dc' },
  arctic: { sky: ['#7fb8ea', '#e6f7ff'], sea: ['#58b8d8', '#1f6a9c'], sun: '#ffffff', hill: '#d4ecf8', cloud: '#ffffff' },
  candy:  { sky: ['#b79bff', '#ffd3ec'], sea: ['#7fd8e8', '#5a8be0'], sun: '#fff3d6', hill: '#eab6e8', cloud: '#fff2fb' },
  night:  { sky: ['#1b1d52', '#5a4fa8'], sea: ['#33439c', '#161a4e'], sun: '#fdf6d0', hill: '#453f92', cloud: '#7f77cf' },
};
const R = Math.random, { sin, cos, PI, min, max, floor, abs } = Math;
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
    let cv = this.cache.get(key);
    if (!cv) {
      const q = this.k * this.dpr; cv = document.createElement('canvas'); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q);
      const g = cv.getContext('2d'); g.scale(cv.width / w, cv.height / h); g.translate(-x, -y); draw(g); this.cache.set(key, cv);
    }
    c.drawImage(cv, x, y, w, h);
  }
  /** Like part(), but only the piece to the right of `cut`. */
  front(c, key, box, draw, cut) {
    const [x, y, w, h] = box; if (!this.cache.has(key)) this.part(this.scratch ||= document.createElement('canvas').getContext('2d'), key, box, g => draw(g));
    const cv = this.cache.get(key), sx = Math.round((cut - x) * cv.width / w), wx = x + sx * w / cv.width; c.drawImage(cv, sx, 0, cv.width - sx, cv.height, wx, y, x + w - wx, h);
  }
  worker(c, id, t) {
    const L = LOOPS[id];
    if (!L) return WORKER_ART[id](c, t, (key, box, draw) => this.part(c, key, box, draw));
    const f = floor((t % L[0]) / L[0] * L[1]); this.part(c, id + f, L[2], g => WORKER_ART[id](g, (f + .5) / L[1] * L[0]));
  }
  pearl(c, x, y, r, gold) { c.drawImage(this.pearlArt(!!gold), x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3); }
  pearlArt(gold) { const key = 'pearl' + gold; if (!this.cache.has(key)) { const cv = document.createElement('canvas'), q = Math.ceil(23 * this.k * this.dpr); cv.width = cv.height = q; const g = cv.getContext('2d'); g.scale(q / 23, q / 23); pearl(g, 11.5, 11.5, 10, gold); this.cache.set(key, cv); } return this.cache.get(key); }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    const free = h - this.pad.top - this.pad.bottom;
    this.k = min(w / 680, free / 400, 1.7); this.cache.clear();
    this.x0 = w / 2 + 40 * this.k; this.y0 = this.pad.top + free * .5 + 62 * this.k;
  }
  toWorld(x, y) { return [(x - this.x0) / this.k, (y - this.y0) / this.k]; }

  /** React to a tickle at screen position. */
  poke(x, y, value, big, auto, crit) {
    const [wx, wy] = this.toWorld(x, y); this.idle = 0;
    this.sv = min(this.sv + (auto ? 1.5 : crit ? 9 : 5.5), 10); this.happy = max(this.happy, auto ? .5 : 1);
    if (!auto) this.tv += max(-1, min(1, wx / 240)) * (crit ? 2.2 : 1.1);
    const n = auto ? 1 : crit ? 12 : big ? 6 : 4;
    for (let i = 0; i < n; i++) this.spout(big || crit);
    if (auto) return;
    this.rings.push({ x: wx, y: wy, t: 0, crit, a: (R() - .5) * 1.2 }); if (this.rings.length > 8) this.rings.shift();
    this.text(wx + (R() - .5) * 110, wy - 14 - R() * 34, (crit ? 'GIGGLE! +' : '+') + fmt(value), crit ? '#ff9cc4' : big ? '#ffe28a' : '#ffffff', crit ? 42 : big ? 32 : 26);
    for (let i = 0; i < (crit ? 10 : 3); i++) this.add({ k: 'heart', x: wx, y: wy, vx: (R() - .5) * (crit ? 320 : 130), vy: -60 - R() * (crit ? 200 : 90), g: 120, life: .8, r: 5 + R() * 4 });
  }
  add(p) { if (this.parts.length > 260) this.parts.shift(); p.max = p.life; p.rot = R() * 6; this.parts.push(p); }
  spout(big) {
    const a = (R() - .5) * .9;
    this.add({ k: 'pearl', gold: big && R() < .6, x: HOLE[0], y: HOLE[1] - 4 + this.bob(), vx: sin(a) * 200 - 10, vy: -300 - R() * 160, g: 700, life: 1.5, r: 6 + R() * 4, home: .42 + R() * .25 });
    this.add({ k: 'drop', x: HOLE[0], y: HOLE[1] + this.bob(), vx: sin(a * 1.4) * 170, vy: -250 - R() * 190, g: 760, life: 1.1, r: 3 + R() * 4, sea: 1 });
  }
  text(x, y, s, color, size) { if (this.texts.length > 22) this.texts.shift(); this.texts.push({ x, y, s, color, size, t: 0 }); }
  burst(x, y, n, gold) { for (let i = 0; i < n; i++) { const a = R() * 6.28, v = 90 + R() * 240; this.add({ k: i % 3 ? 'pearl' : 'spark', gold, x, y, vx: cos(a) * v, vy: sin(a) * v - 120, g: 420, life: 1.1, r: 5 + R() * 5 }); } }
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
    if (view.splash && !this.calm) { this.emit = (this.emit || 0) + dt * 26; while (this.emit > 1) { this.emit--; this.spout(true); } }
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
    const hz = y0 + 2 * k;
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, hz + 2);
    if (night) for (let i = 0; i < 70; i++) { c.globalAlpha = .35 + .5 * Math.abs(sin(t * (.5 + pseudo(i)) + i)); c.fillStyle = '#fff'; const s = 1 + pseudo(i + 9) * 1.8; c.beginPath(); c.arc(pseudo(i + 3) * w, pseudo(i + 5) * hz * .9, s, 0, 7); c.fill(); } c.globalAlpha = 1;
    // sun with soft rays
    const sx = w * .16, sy = this.pad.top + 46 * k;
    c.save(); c.translate(sx, sy); c.scale(k, k); c.save(); c.rotate(t * .05);
    this.part(c, 'rays', [-212, -212, 424, 424], g => { const ray = g.createRadialGradient(0, 0, 30, 0, 0, 210); ray.addColorStop(0, P.sun); ray.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = ray; g.globalAlpha = night ? .1 : .3; for (let i = 0; i < 10; i++) { g.rotate(PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -210); g.lineTo(26, -210); g.fill(); } });
    c.restore(); this.part(c, 'sun', [-56, -56, 112, 112], g => { g.globalAlpha = .3; E(g, 0, 0, 54, 54, P.sun, 0); g.globalAlpha = 1; E(g, 0, 0, 38, 38, P.sun, 0); }); c.restore();
    // distant islands
    c.fillStyle = P.hill; for (let i = 0; i < 4; i++) { const hx = w * (pseudo(i + 40) * .3 + i * .28 - .02), r = (60 + pseudo(i + 50) * 80) * k; c.beginPath(); c.ellipse(hx, hz, r * 1.5, r * .62, 0, PI, 0); c.fill(); }
    for (let i = 0; i < 5; i++) { const s = (.6 + pseudo(i) * .7) * k, span = w + 300 * k, cx = ((pseudo(i + 7) * span + t * (5 + pseudo(i) * 7)) % span) - 150 * k, cy = this.pad.top * .5 + pseudo(i + 21) * (hz - this.pad.top) * .55; c.globalAlpha = night ? .45 : .9; c.save(); c.translate(cx, cy); c.scale(s, s); this.part(c, 'cloud', [-64, -48, 128, 70], g => { E(g, 0, 0, 62, 19, P.cloud, 0); E(g, -20, -14, 28, 22, P.cloud, 0); E(g, 18, -19, 32, 27, P.cloud, 0); }); c.restore(); } c.globalAlpha = 1;
    // back sea
    g = c.createLinearGradient(0, hz, 0, h); g.addColorStop(0, P.sea[0]); g.addColorStop(1, P.sea[1]); c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
    this.waves(hz + 10 * k, 5, 60, 'rgba(255,255,255,.28)', .5);

    c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const a = max(0, sin(t * (1 + pseudo(i) * 1.4) + i * 2.4)); c.globalAlpha = a * .55; c.fillRect(pseudo(i + 60) * w - 9 * k, hz + (.06 + pseudo(i + 70) * .8) * (h - hz), (10 + 12 * a) * k, 2.4 * k); } c.globalAlpha = 1;
    c.fillStyle = P.sea[1]; c.globalAlpha = .45; for (let i = 0; i < 9; i++) { const g1 = floor(i / 3), d = g1 % 2 ? -1 : 1, span = w + 240 * k, fx = (((pseudo(g1) * span + d * t * (20 + g1 * 6) * k + (i % 3) * 34 * k) % span) + span) % span - 120 * k, fy = hz + (h - hz) * (.5 + g1 * .16) + sin(t * 1.4 + i) * 5 * k + (i % 3) * 9 * k; c.beginPath(); c.ellipse(fx, fy, 12 * k, 5 * k, 0, 0, 7); c.moveTo(fx - d * 9 * k, fy); c.lineTo(fx - d * 20 * k, fy - 6 * k); c.lineTo(fx - d * 20 * k, fy + 6 * k); c.fill(); } c.globalAlpha = 1;
    c.save(); c.translate(x0, y0); c.scale(k, k);
    if (this.shake > 0) c.translate(sin(t * 70) * this.shake * 9, cos(t * 61) * this.shake * 7);
    const n = view.workers, L = -x0 / k, RR = (w - x0) / k, top = (this.pad.top - y0) / k;
    const pop = id => 1 + sin((this.pops[id] || 0) * PI) * .3;
    const many = (id, cap, step) => { const v = n[id] || 0; return v ? min(cap, 1 + floor((v - 1) / step)) : 0; };
    // sky workers
    for (let i = many('castle', 2, 10) - 1; i >= 0; i--) at(c, i ? RR - 62 : L + 74, top + 96 + i * 66 + sin(t * .7 + i * 2) * 7, 0, .95 * pop('castle'), .95 * pop('castle'), () => this.worker(c, 'castle', t + i));
    for (let i = many('balloon', 3, 8) - 1; i >= 0; i--) { const span = RR - L + 160, bx = L - 80 + ((i * span / 3 + 250 + t * 9) % span); at(c, bx, top + 62 + i * 40 + sin(t * .9 + i * 2) * 9, 0, .85 * pop('balloon'), .85 * pop('balloon'), () => this.worker(c, 'balloon', t + i)); }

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
      for (let i = 0; i < many('crab', 5, 4); i++) { const x = -104 + i * 46 + sin(t * .5 + i * 1.7) * 15; at(c, x, backY(x) + 17 + (i % 3) * 5, 0, .62 * pop('crab'), .62 * pop('crab'), () => this.worker(c, 'crab', t + i)); }
    });
    if (nap) { c.fillStyle = '#fff'; c.strokeStyle = INK; for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; c.globalAlpha = sin(q * PI); c.font = `${18 + q * 22}px "Lilita One"`; c.lineWidth = 5; c.strokeText('Z', 236 + q * 44, -66 - q * 80); c.fillText('Z', 236 + q * 44, -66 - q * 80); } c.globalAlpha = 1; }
    c.restore();

    for (let i = 0; i < many('gull', 6, 4); i++) { const a = t * (.34 + i * .03) + i * 1.9, rx = min(250, RR - 50), x = cos(a) * rx, d = sin(a) > 0 ? -1 : 1; at(c, x, -205 - (i % 3) * 30 + sin(a * 2 + i) * 16, 0, d * .62 * pop('gull'), .62 * pop('gull'), () => this.worker(c, 'gull', t + i * .7)); }
    for (let i = 0; i < many('sub', 2, 8); i++) { const x = (i ? -1 : 1) * 60 + sin(t * .25 + i * 3) * 130; at(c, x, 158 + i * 14 + sin(t + i) * 5, 0, (cos(t * .25 + i * 3) > 0 ? 1 : -1) * .9 * pop('sub'), .9 * pop('sub'), () => this.worker(c, 'sub', t + i)); }
    c.restore();

    // translucent front sea over the belly
    const fy = y0 + 62 * k; c.globalAlpha = .62; this.waves(fy, 7, 90, P.sea[0], 1, true, P.sea[1]); c.globalAlpha = 1; this.waves(fy, 7, 90, 'rgba(255,255,255,.75)', 1);

    c.save(); c.translate(x0, y0); c.scale(k, k);
    for (let i = 0; i < many('penguin', 3, 6); i++) { const px = [L + 52, RR - 60, L + 128][i]; at(c, px, [96, 104, 142][i] + sin(t * 1.5 + i) * 4, sin(t * 1.2 + i) * .03, (i === 1 ? -1 : 1) * .9 * pop('penguin'), .9 * pop('penguin'), () => this.worker(c, 'penguin', t + i)); }
    for (let i = 0; i < many('tug', 3, 6); i++) { const span = RR - L + 140, x = L - 70 + ((i * span / 3 + t * 17) % span); at(c, x, 128 + i * 15 + sin(t * 1.7 + i) * 4, sin(t * 1.4 + i) * .04, .78 * pop('tug'), .78 * pop('tug'), () => this.worker(c, 'tug', t + i)); }
    const sp = this.shipPos(); if (sp) { const p = this.ship, d = p.d; c.save(); c.translate(sp[0], sp[1]); c.save(); c.rotate(sin(p.t * 1.5) * .05 + sin(p.t * 60) * p.hit * .06); c.scale(-d * .95 * (1 + p.hit * .06), .95 * (1 - p.hit * .05)); if (p.won) c.globalAlpha = max(0, 1 - p.gone * .7); pirate(c, t, kit); c.restore();
      if (!p.gone) { const bw = 110, q = p.hp / p.max, left = 1 - p.t / p.time; c.fillStyle = INK; c.beginPath(); c.roundRect(-bw / 2 - 3, -150, bw + 6, 20, 10); c.fill(); c.fillStyle = '#ff4d6d'; if (q > 0) { c.beginPath(); c.roundRect(-bw / 2, -147, max(10, bw * q), 10, 5); c.fill(); } c.fillStyle = '#ffe28a'; c.fillRect(-bw / 2 + 4, -135.5, (bw - 8) * left, 3); const fs = max(24, 15 / k); c.font = `${fs}px "Lilita One"`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = fs * .25; c.strokeStyle = INK; c.strokeText('Pirates! Tap them!', 0, -160); c.fillStyle = '#fff'; c.fillText('Pirates! Tap them!', 0, -160); } c.restore(); }
    // splash where the whale meets the water
    if (this.diveT < 0) { c.fillStyle = 'rgba(255,255,255,.55)'; for (const [bx, s] of [[250, 1], [-196, .8], [-150, .6], [226, .7]]) { const q = 1 + sin(t * 2.2 + bx) * .18; c.beginPath(); c.ellipse(bx, 62 + sin(t * 1.7 + bx) * 3, 26 * s * q, 6 * s * q, 0, 0, 7); c.fill(); } }
    for (const q of this.rings) { const e = q.t / .45; c.globalAlpha = 1 - e; c.strokeStyle = q.crit ? '#ff9cc4' : '#fff'; c.lineWidth = 6 * (1 - e) + 1; c.beginPath(); c.arc(q.x, q.y, (q.crit ? 24 : 12) + e * (q.crit ? 90 : 46), 0, 7); c.stroke(); c.save(); c.translate(q.x + sin(q.t * 40) * 13, q.y); c.rotate(q.a + sin(q.t * 40) * .35); c.scale(.72, .72); this.part(c, 'feather', [-38, -38, 76, 76], g => { g.translate(-38, -38); icon(g, 'hand', 76); }); c.restore(); } c.globalAlpha = 1;
    if (view.party) for (let i = 0; i < 12; i++) { const q = (t * (.5 + pseudo(i) * .4) + pseudo(i + 4)) % 1, px = -230 + pseudo(i + 8) * 470 + sin(t * 2 + i) * 14; c.globalAlpha = (1 - q) * .85; E(c, px, 90 - q * 250, 10 + pseudo(i) * 14, 10 + pseudo(i) * 14, 'rgba(200,240,255,.55)', 2.5, 0, '#fff'); } c.globalAlpha = 1;
    const f = this.fishPos(); if (f) { c.save(); c.translate(f[0], f[1]); c.globalAlpha = .45 + .2 * sin(t * 6); const gl = c.createRadialGradient(0, 0, 6, 0, 0, 62); gl.addColorStop(0, '#fff6b0'); gl.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = gl; c.fillRect(-62, -62, 124, 124); c.globalAlpha = 1; c.scale(this.fish.d * 1.15, 1.15); c.rotate(f[2] * .5); goldfish(c, t); c.restore(); }
    for (const p of this.parts) {
      c.globalAlpha = min(1, p.life / p.max * 2.2);
      if (p.k === 'pearl') this.pearl(c, p.x, p.y, p.r, p.gold);
      else if (p.k === 'drop') E(c, p.x, p.y, p.r, p.r * 1.2, '#c9f1ff', 0);
      else if (p.k === 'spark') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + t * 3); c.fillStyle = '#fff3a8'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? p.r * .35 : p.r * 1.4; c.lineTo(cos(a) * q, sin(a) * q); } c.fill(); c.restore(); }
      else { const r = p.r; c.fillStyle = '#ff6f9c'; c.beginPath(); c.moveTo(p.x, p.y + r); c.bezierCurveTo(p.x - r * 2, p.y - r * .4, p.x - r * .8, p.y - r * 1.7, p.x, p.y - r * .5); c.bezierCurveTo(p.x + r * .8, p.y - r * 1.7, p.x + r * 2, p.y - r * .4, p.x, p.y + r); c.fill(); }
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const x of this.texts) { const s = max(x.size * (x.t < .12 ? .6 + x.t * 4 : 1.08), 14 / k); c.globalAlpha = min(1, (1.1 - x.t) * 3); c.font = `${s}px "Lilita One", sans-serif`; c.lineWidth = s * .24; c.strokeStyle = INK; c.strokeText(x.s, x.x, x.y); c.fillStyle = x.color; c.fillText(x.s, x.x, x.y); }
    c.restore(); c.globalAlpha = 1;
    if (this.flash > 0) { c.fillStyle = `rgba(255,255,255,${this.flash * .5})`; c.fillRect(0, 0, w, h); }
    if (this.diveT >= 0) { const d = this.diveT, a = d < .8 ? 0 : d < 1.3 ? (d - .8) / .5 : max(0, 1 - (d - 1.3) / .6); if (a) { c.globalAlpha = a; c.fillStyle = '#e8fbff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; } }
  }
  waves(y, amp, len, color, speed, fill, deep) {
    const c = this.c, k = this.k, w = this.w;
    c.beginPath(); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, y + sin(x / (len * k) + this.t * speed * 1.4) * amp * k + sin(x / (len * .43 * k) - this.t * speed) * amp * .4 * k);
    if (fill) { c.lineTo(w + 8, this.h); c.lineTo(0, this.h); const g = c.createLinearGradient(0, y, 0, this.h); g.addColorStop(0, color); g.addColorStop(1, deep); c.fillStyle = g; c.fill(); }
    else { c.strokeStyle = color; c.lineWidth = 3.5 * k; c.stroke(); }
  }
}
