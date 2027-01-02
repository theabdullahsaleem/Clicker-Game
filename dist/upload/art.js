// Everything is drawn by code as if with a felt pen: flat paint first, then an ink line that
// wobbles, changes thickness and does not quite line up with the paint.
export const INK = '#2b2a33', PAPER = '#fbf3df';
const TAU = Math.PI * 2, sin = Math.sin;
/** The same drawing exists in a few slightly different versions. Flipping between them makes the lines feel alive. */
let take = 0; export const setTake = n => { take = n; }; export const getTake = () => take;
const rnd = i => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const wob = (seed, u) => { const i = Math.floor(u), f = u - i, q = f * f * (3 - 2 * f), a = rnd(i + seed), b = rnd(i + 1 + seed); return (a + (b - a) * q) * 2 - 1; };
const hash = d => { let h = 7; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) % 9973; return h; };

/** Turns "M..C..L..Z" into lists of points. */
const flat = new Map();
function flatten(d) {
  let out = flat.get(d); if (out) return out; out = []; let cur = null, x = 0, y = 0;
  for (const [, cmd, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) || []).map(Number);
    if (cmd === 'Z') { if (cur) { cur.closed = true; line(cur, cur[0][0], cur[0][1]); } continue; }
    if (cmd === 'M') { out.push(cur = [[x = n[0], y = n[1]]]); continue; }
    for (let i = 0; i < n.length; i += cmd === 'C' ? 6 : 2) {
      if (cmd === 'L') { line(cur, n[i], n[i + 1]); [x, y] = [n[i], n[i + 1]]; continue; }
      const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6), len = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2), k = Math.max(4, Math.min(40, Math.ceil(len / 3.5)));
      for (let j = 1; j <= k; j++) { const t = j / k, q = 1 - t; cur.push([q * q * q * x + 3 * q * q * t * x1 + 3 * q * t * t * x2 + t * t * t * x3, q * q * q * y + 3 * q * q * t * y1 + 3 * q * t * t * y2 + t * t * t * y3]); }
      [x, y] = [x3, y3];
    }
  }
  for (const s of out) { s.len = 0; for (let i = 1; i < s.length; i++) s.len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); }
  flat.set(d, out); return out;
}
function line(cur, x1, y1) { const [x, y] = cur[cur.length - 1], k = Math.max(1, Math.min(30, Math.ceil(Math.hypot(x1 - x, y1 - y) / 4))); for (let j = 1; j <= k; j++) cur.push([x + (x1 - x) * j / k, y + (y1 - y) * j / k]); }
/** Shakes the points a little, as a hand would. */
function shake(pts, seed, bend) {
  const amp = Math.max(.22, Math.min(1.7, pts.len * .0042)), every = Math.max(5, Math.min(34, pts.len / 11)); let s = 0;
  const out = pts.map(([x, y], i) => { if (i) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); return [x + wob(seed, s / every) * amp, y + wob(seed + 50, s / every) * amp + (bend ? bend(x) : 0)]; });
  out.len = pts.len; out.closed = pts.closed; return out;
}
const shaken = new Map();
function hand(d, bend) {
  if (bend) { const h = hash(d) + take * 977; return flatten(d).map((p, i) => shake(p, h + i * 13, bend)); }
  const key = take + d; let v = shaken.get(key); if (!v) { const h = hash(d) + take * 977; if (shaken.size > 900) shaken.clear(); shaken.set(key, v = flatten(d).map((p, i) => shake(p, h + i * 13))); } return v;
}
const trail = (c, pts) => { for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); };
function paint(c, subs, fill, o = 0) { c.fillStyle = fill; c.beginPath(); for (const p of subs) trail(c, p); if (o) c.translate(o, o); c.fill(); if (o) c.translate(-o, -o); }
/** An ink line whose thickness follows the pressure of the pen. */
function pen(c, pts, lw, ink, seed) {
  c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round';
  if (lw < 1.3 || ink.length > 7) { c.lineWidth = lw; c.beginPath(); trail(c, pts); c.stroke(); return; }
  for (let i = 0; i < pts.length - 1; i += 4) { c.lineWidth = lw * (.86 + .34 * wob(seed + 99, i * .07)); c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); for (let j = i + 1; j <= Math.min(i + 4, pts.length - 1); j++) c.lineTo(pts[j][0], pts[j][1]); c.stroke(); }
}
/** Paint and outline an SVG path. */
export function S(c, d, fill, lw = 3, ink = INK, bend) {
  const subs = hand(d, bend), h = hash(d);
  if (fill) paint(c, subs, fill, lw ? Math.min(1.6, subs[0].len * .006) : 0);
  if (lw) subs.forEach((p, i) => pen(c, p, lw * .86, ink, h + i * 7));
}
export function E(c, x, y, rx, ry, fill, lw = 3, rot = 0, ink = INK) {
  if (!lw && rx < 9) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); return; }
  const n = Math.max(12, Math.min(44, Math.round(rx + ry))), a0 = rnd(rx * 7 + ry) * 6, co = Math.cos(rot), si = sin(rot), pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + i / n * TAU, u = Math.cos(a) * rx, v = sin(a) * ry; pts.push([x + u * co - v * si, y + u * si + v * co]); }
  pts.len = (rx + ry) * 3.1; const seed = Math.round(rx * 31 + ry * 17 + take * 977), p = shake(pts, seed);
  if (fill) paint(c, [p], fill, lw ? Math.min(1.4, pts.len * .008) : 0);
  if (lw) pen(c, p, lw * .86, ink, seed);
}
export function at(c, x, y, rot, sx, sy, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); }
function eye(c, x, y, r, blink) { if (blink) { c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y + r * .3); c.lineWidth = Math.max(1.6, r * .6); c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); } else E(c, x, y, r * .85, r, INK, 0); }

export function pearl(c, x, y, r, gold) {
  E(c, x, y, r, r, gold ? '#efb73e' : '#fbe9e2', Math.max(1.6, r * .2));
  c.beginPath(); c.arc(x, y, r * .58, 3.5, 4.6); c.lineWidth = Math.max(1.2, r * .17); c.strokeStyle = gold ? '#fbf3df' : '#e39a8f'; c.lineCap = 'round'; c.stroke();
}
export function star(c, x, y, r, fill = '#e58a3c', rot = 0, lw = Math.max(1.5, r * .13)) {
  let d = ''; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + sin(a) * q).toFixed(1); }
  S(c, d + 'Z', fill, lw);
}
function starfish(c, x, y, r) {
  star(c, x, y, r); 
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; E(c, x + Math.cos(a) * r * .58, y + sin(a) * r * .58, r * .07, r * .07, '#f5d68a', 0); }
  eye(c, x - r * .2, y - r * .03, r * .1); eye(c, x + r * .2, y - r * .03, r * .1);
  c.beginPath(); c.arc(x, y + r * .1, r * .13, .2, 2.9); c.lineWidth = r * .07; c.strokeStyle = INK; c.stroke();
}

// Static pieces go through `part(key, box, draw)`, which lets the scene cache them as bitmaps.
const direct = c => (key, box, draw) => draw(c);
/** Workers whose whole body animates: seconds per loop, number of cached frames, bounding box. */
export const LOOPS = { crab: [TAU / 5, 12, [-46, -56, 92, 62]], gull: [TAU / 7, 14, [-46, -58, 94, 92]], penguin: [TAU / 2.2, 18, [-46, -66, 104, 84]], sub: [TAU / 12, 6, [-56, -44, 104, 74]] };
/* ---------- workers: origin is bottom-centre for land, centre for sea and sky ---------- */
export const WORKER_ART = {
  crab(c, t) {
    const k = sin(t * 10) * 2, w = sin(t * 5) * .25;
    for (const d of [-1, 1]) {
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(d * 10, -9); c.lineTo(d * (17 + i * 3), -1 - i * 3 + k * (i % 2 ? 1 : -1) * .5); } c.stroke();
      at(c, d * 17, -18, d * (-.4 + w), d, 1, () => { S(c, 'M0 0C2 -6 4 -8 5 -12C0 -20 4 -28 11 -28L9 -20L17 -25C22 -18 17 -10 9 -9C6 -5 4 0 0 0Z', '#dd5f45', 2.5); });
    }
    E(c, 0, -13, 19, 13, '#dd5f45');
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 6, -24); c.lineTo(d * 7, -31); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); E(c, d * 7, -33, 5, 5, '#fdf8ec', 2.5); E(c, d * 7 + 1, -33, 2.2, 2.6, INK, 0); }
    c.beginPath(); c.arc(0, -13, 5, .2, 2.9); c.lineWidth = 2.5; c.stroke();
  },
  gull(c, t) {
    const f = sin(t * 7);
    at(c, 6, -5, .2, 1, .55 + f * .5, () => S(c, 'M-8 0C-16 -22 -8 -38 6 -44C10 -28 12 -12 8 0Z', '#cfd3cd'));
    S(c, 'M-34 4L-18 -4C-8 -14 12 -16 20 -12C30 -12 34 -4 30 2C22 14 -8 18 -20 8Z', '#fdf8ec');
    S(c, 'M31 -6L43 -1L31 3Z', '#e08f2f', 2.5); eye(c, 23, -5, 2.6);
    pearl(c, 2, 13, 5); S(c, 'M-6 13L10 13L12 26L-8 26Z', '#c98a4b', 2.5);
    at(c, -5, 2, -.25, 1, .55 + f * .5, () => S(c, 'M-11 0C-24 -18 -20 -36 -8 -46C2 -30 11 -14 9 0C4 5 -7 5 -11 0Z', '#e9e6d8'));
  },
  palm(c, t, part = direct(c)) {
    c.save(); c.rotate(sin(t * 1.3) * .035); part('palm', [-48, -110, 110, 116], palmTree); c.restore();
  },
  penguin(c, t) {
    const b = sin(t * 2.2) * .05;
    S(c, 'M-34 0L-26 -9L26 -9L36 0L24 9L-22 9Z', '#f4f4e8'); S(c, 'M-22 9L24 9L36 0L-34 0Z', '#b9d3d2', 0); S(c, 'M-34 0L-26 -9L26 -9L36 0L24 9L-22 9Z', null);
    c.save(); c.translate(-6, -6); c.rotate(b);
    E(c, -7, 0, 8, 4, '#e08f2f', 2.5); E(c, 7, 0, 8, 4, '#e08f2f', 2.5);
    S(c, 'M-17 -4C-20 -30 -14 -48 0 -48C14 -48 20 -30 17 -4C10 2 -10 2 -17 -4Z', '#3d4660');
    S(c, 'M-11 -4C-14 -20 -11 -36 0 -35C11 -36 14 -20 11 -4C6 -1 -6 -1 -11 -4Z', '#fdf8ec', 0);
    eye(c, -4, -34, 2.6, sin(t * 2.2) > .985); eye(c, 7, -34, 2.6, sin(t * 2.2) > .985); S(c, 'M-2 -30L10 -29L3 -24Z', '#e08f2f', 2);
    S(c, 'M-17 -24C-8 -18 10 -18 17 -24L17 -17C8 -12 -8 -12 -17 -17Z', '#dd5f45', 2.5);
    c.beginPath(); c.moveTo(14, -14); c.lineTo(40, -46); c.lineWidth = 4; c.strokeStyle = '#8d5a34'; c.stroke();
    c.beginPath(); c.moveTo(40, -46); c.quadraticCurveTo(46, -20, 45, 6 + sin(t * 4.4) * 2); c.lineWidth = 1.5; c.strokeStyle = '#fdf8ec'; c.stroke();
    c.restore(); E(c, 39, 3 + sin(t * 4.4) * 2, 4, 4, '#dd5f45', 2);
  },
  tug(c, t, part = direct(c)) {
    for (let i = 0; i < 3; i++) { const p = (t * .5 + i / 3) % 1; E(c, -14 - p * 22, -44 - p * 26, 4 + p * 7, 4 + p * 7, `rgba(255,255,255,${.8 * (1 - p)})`, 0); }
    part('tug', [-42, -50, 90, 66], c => {
    S(c, 'M-20 -44L-8 -44L-8 -20L-20 -20Z', '#efb73e'); S(c, 'M-20 -44L-8 -44L-8 -37L-20 -37Z', '#dd5f45');
    S(c, 'M-4 -34L20 -34L22 -14L-4 -14Z', '#fdf8ec'); S(c, 'M-8 -38L24 -38L24 -32L-8 -32Z', '#dd5f45'); E(c, 9, -23, 5.5, 5.5, '#a9d3d2', 2.5);
    S(c, 'M-36 -15L42 -19C40 -2 32 10 22 11L-24 11C-32 8 -36 -2 -36 -15Z', '#3f6f9f'); S(c, 'M-34 -3L38 -5L34 2L-32 3Z', '#fdf8ec', 0);
    pearl(c, -28, -18, 6); eye(c, 26, -6, 3); });
  },
  mill(c, t, part = direct(c)) {
    part('mill', [-22, -66, 44, 70], c => {
    S(c, 'M-16 0L-11 -46L11 -46L16 0Z', '#fbf3df'); S(c, 'M8 0L5 -46L11 -46L16 0Z', '#ead2a4', 0); S(c, 'M-16 0L-11 -46L11 -46L16 0Z', null);
    S(c, 'M-15 -45C-12 -62 12 -62 15 -45Z', '#dd5f45'); S(c, 'M-5 0L-5 -11C-5 -17 5 -17 5 -11L5 0Z', '#8d5a34', 2.5); E(c, 0, -29, 4, 4, '#a9d3d2', 2.5); });
    c.save(); c.translate(0, -48); c.rotate(t * 1.4); part('blades', [-40, -40, 80, 80], c => {
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); S(c, 'M0 0L3 -8L13 -8L10 -34L-1 -34Z', i % 2 ? '#f5d68a' : '#fdf8ec', 2.5); }
    E(c, 0, 0, 4.5, 4.5, '#efb73e', 2.5); }); c.restore();
  },
  lighthouse(c, t, part, big = !!part) {
    if (big) { c.save(); c.translate(0, -73); c.globalAlpha *= .3 + .1 * sin(t * 2); for (const d of [0, Math.PI]) { c.save(); c.rotate(sin(t * .6) * .35 + d); c.fillStyle = '#f9e9b4'; c.beginPath(); c.moveTo(0, -3); c.lineTo(150, -24); c.lineTo(150, 24); c.lineTo(0, 3); c.fill(); c.restore(); } c.restore(); }
    (part || direct(c))('lighthouse', [-20, -95, 40, 99], c => {
    S(c, 'M-15 0L-9 -62L9 -62L15 0Z', '#fdf8ec'); S(c, 'M-13.5 -15L-12 -30L12 -30L13.5 -15Z', '#dd5f45', 0); S(c, 'M-10.5 -45L-9.5 -58L9.5 -58L10.5 -45Z', '#dd5f45', 0); S(c, 'M-15 0L-9 -62L9 -62L15 0Z', null);
    S(c, 'M-13 -66L13 -66L13 -60L-13 -60Z', '#3d4660'); S(c, 'M-8 -80L8 -80L8 -66L-8 -66Z', '#f9e9b4'); S(c, 'M-12 -79C-8 -93 8 -93 12 -79Z', '#dd5f45');
    S(c, 'M-4 0L-4 -8C-4 -13 4 -13 4 -8L4 0Z', '#3d4660', 2); });
  },
  sub(c, t) {
    S(c, 'M4 -18L4 -36L16 -36L16 -31L10 -31L10 -18Z', '#e08f2f', 2.5);
    at(c, -39, 2, 0, 1, sin(t * 12), () => S(c, 'M0 0C-8 -4 -8 -16 0 -16C4 -16 4 -4 0 0C4 4 4 16 0 16C-8 16 -8 4 0 0Z', '#e4e1d4', 2.5));
    S(c, 'M-12 -14L-8 -25L16 -25L20 -14Z', '#efb73e');
    S(c, 'M-38 2C-34 -16 -14 -18 6 -18C28 -18 38 -8 38 3C38 15 26 21 6 21C-14 21 -34 18 -38 2Z', '#efb73e'); S(c, 'M-34 8C-20 15 20 16 36 8C32 18 20 20 6 20C-14 20 -28 17 -34 8Z', '#d98a2b', 0);
    S(c, 'M-38 2C-34 -16 -14 -18 6 -18C28 -18 38 -8 38 3C38 15 26 21 6 21C-14 21 -34 18 -38 2Z', null);
    for (const x of [-14, 4, 22]) { E(c, x, 0, 6.5, 6.5, '#a9d3d2', 2.5); }
  },
  balloon(c, t, part = direct(c)) {
    c.save(); c.rotate(sin(t * .8) * .04); part('balloon', [-36, -54, 72, 98], c => {
    c.beginPath(); c.moveTo(-13, 8); c.lineTo(-8, 27); c.moveTo(13, 8); c.lineTo(8, 27); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    const B = 'M0 -50C22 -50 32 -34 30 -20C28 -6 16 2 12 12L-12 12C-16 2 -28 -6 -30 -20C-32 -34 -22 -50 0 -50Z';
    S(c, B, '#ea8f78', 0); S(c, 'M0 -50C-10 -50 -15 -34 -14 -20C-13 -6 -7 2 -5 12L5 12C7 2 13 -6 14 -20C15 -34 10 -50 0 -50Z', '#fbf3df', 0); S(c, B, null);
    S(c, 'M-10 26L10 26L8 40L-8 40Z', '#c98a4b', 2.5); pearl(c, 0, 25, 5); }); c.restore();
  },
  castle(c, t, part = direct(c)) {
    part('castle', [-60, -92, 120, 120], c => {
    const cloud = 'M-46 14C-58 12 -56 -6 -42 -5C-38 -18 -18 -18 -12 -8C0 -20 22 -18 26 -6C44 -12 58 4 46 14C36 26 -36 26 -46 14Z';
    for (const [x, h, w] of [[-20, 34, 8], [20, 34, 8], [0, 50, 10]]) {
      S(c, `M${x - w} -4L${x - w} ${-h}L${x + w} ${-h}L${x + w} -4Z`, '#f3e6dc'); S(c, `M${x - w - 4} ${-h}L${x} ${-h - 22}L${x + w + 4} ${-h}Z`, '#8a6b91');
      E(c, x, -h + 11, 3, 4.5, '#efb73e', 2);
    }
    S(c, `M0 -72L0 -86`, null); S(c, 'M0 -86L14 -81L0 -76Z', '#efb73e', 2);
    S(c, cloud, '#fdf8ec'); S(c, 'M-44 13C-30 18 30 18 46 12C36 24 -36 24 -44 13Z', '#ddd9cc', 0); S(c, cloud, null); });
  },
};

function palmTree(c) {
    S(c, 'M-7 0C-5 -24 -4 -42 4 -62L12 -60C6 -40 6 -22 8 0Z', '#c88b52');
    c.beginPath(); for (const y of [-12, -25, -38, -50]) { c.moveTo(-5 + (-y) * .12, y); c.lineTo(5 + (-y) * .06, y - 2); } c.lineWidth = 2; c.strokeStyle = '#8d5a34'; c.stroke();
    c.save(); c.translate(8, -62);
    for (const [r, s, f] of [[.25, 1, '#4f8a5b'], [-.35, 1, '#4f8a5b'], [2.85, -1, '#4f8a5b'], [3.5, -1, '#4f8a5b'], [-1.1, 1, '#7aa95c'], [-2.0, -1, '#7aa95c']])
      at(c, 0, 0, r, 1, s, () => S(c, 'M0 0C10 -14 30 -13 42 3C34 1 31 6 28 3C24 7 20 3 17 5C12 6 6 3 0 0Z', f, 2.5));
    pearl(c, -6, 5, 6); pearl(c, 6, 6, 6); pearl(c, 0, 11, 6);
    c.restore();
}

const house = roof => c => { S(c, 'M-15 0L-15 -20L15 -20L15 0Z', '#fbf3df'); S(c, 'M-20 -18L0 -37L20 -18Z', roof); S(c, 'M-4 0L-4 -11C-4 -15 5 -15 5 -11L5 0Z', '#8d5a34', 2.2); E(c, -9, -11, 2.8, 3.2, '#a9d3d2', 1.8); S(c, 'M9 -30L9 -39L14 -39L14 -25', '#c98a4b', 2.2); };
export const HOUSES = [house('#dd5f45'), house('#3f6f9f'), house('#8a6b91')];
export function pirate(c, t, part = direct(c)) {
  part('pirate', [-84, -124, 172, 156], c => {
    S(c, 'M-4 -14L-4 -116M38 -14L38 -92', null, 6, '#7a4a2a'); S(c, 'M-4 -116L22 -109L-4 -101Z', '#dd5f45', 2.5);
    S(c, 'M-38 -98C-20 -92 14 -92 32 -98C38 -74 38 -54 30 -34C10 -42 -18 -42 -38 -34C-28 -56 -28 -78 -38 -98Z', '#3d3a4a'); S(c, 'M40 -82C52 -78 62 -78 70 -82C76 -64 74 -46 68 -32C58 -36 48 -36 38 -32C44 -48 44 -66 40 -82Z', '#57536a');
    E(c, -3, -70, 13, 12, '#fdf8ec', 0); S(c, 'M-10 -61L4 -61L3 -53L-9 -53Z', '#fdf8ec', 0); E(c, -8, -70, 3.4, 4, INK, 0); E(c, 3, -70, 3.4, 4, INK, 0); S(c, 'M-20 -50L14 -42M-20 -42L14 -50', null, 4, '#fdf8ec');
    S(c, 'M-76 -36C-60 -34 -56 -18 -44 -16L50 -16C60 -18 62 -30 78 -32C76 4 58 24 34 26L-32 26C-58 24 -74 0 -76 -36Z', '#a8653a', 4); S(c, 'M-62 -4L66 -4M-50 10L54 10', null, 3, '#7a4a2a');
    for (const x of [-30, 0, 30]) { E(c, x, 2, 7, 7, '#3d3a4a', 2.5); E(c, x, 2, 3.4, 3.4, '#2b2a33', 0); } E(c, -74, -38, 6, 6, '#efb73e', 2.5);
  });
}
/** Twelve collectable treasures, drawn in a 64 unit box. */
export const TREASURE_ART = {
  conch: c => { S(c, 'M-26 12C-28 -12 -6 -28 12 -24C28 -20 30 0 18 10C8 18 -8 14 -8 4C-8 -4 2 -8 8 -2L-4 24C-14 26 -24 22 -26 12Z', '#efb49a'); S(c, 'M-18 8C-16 -6 -2 -16 10 -14', null, 3, '#b9583f'); },
  bottle: c => { at(c, 0, 0, .5, 1, 1, () => { S(c, 'M-6 -28L6 -28L6 -14C14 -10 15 -4 15 2L15 26L-15 26L-15 2C-15 -4 -14 -10 -6 -14Z', '#b9d8c0'); S(c, 'M-8 -2L8 -2L8 18L-8 18Z', '#fbf3df', 2); S(c, 'M-7 -33L7 -33L6 -25L-6 -25Z', '#c98a4b', 2.5); }); },
  compass: c => { E(c, 0, 2, 26, 26, '#efb73e'); E(c, 0, 2, 19, 19, '#fdf8ec', 2.5); at(c, 0, 2, .6, 1, 1, () => { S(c, 'M0 -16L5 0L-5 0Z', '#dd5f45', 2); S(c, 'M0 16L5 0L-5 0Z', '#3f6f9f', 2); }); },
  anchor: c => { S(c, 'M0 -18L0 24M-12 -8L12 -8M-24 6C-22 20 -10 26 0 26C10 26 22 20 24 6', null, 11); S(c, 'M0 -18L0 24M-12 -8L12 -8M-24 6C-22 20 -10 26 0 26C10 26 22 20 24 6', null, 5.5, '#aab4b8'); E(c, 0, -24, 6, 6, null, 8); E(c, 0, -24, 6, 6, null, 3.5, 0, '#aab4b8'); },
  ring: c => { E(c, 0, 10, 17, 17, null, 12); E(c, 0, 10, 17, 17, null, 6, 0, '#efb73e'); S(c, 'M-13 -18L-6 -27L6 -27L13 -18L0 -4Z', '#6fb0bd'); S(c, 'M-5 -18L0 -8L5 -18', null, 2, '#fdf8ec'); },
  goblet: c => { S(c, 'M-18 -26L18 -26C19 -4 10 4 4 6L4 18L14 22L14 28L-14 28L-14 22L-4 18L-4 6C-10 4 -19 -4 -18 -26Z', '#efb73e'); E(c, 0, -10, 5, 6, '#dd5f45', 2.5); },
  coins: c => { for (const [x, y] of [[-10, 20], [12, 20], [0, 10], [-12, 0], [8, -2], [-2, -14]]) E(c, x, y, 15, 7, '#efb73e', 2.5); },
  mask: c => { S(c, 'M-20 -26C-8 -32 8 -32 20 -26C24 0 14 24 0 30C-14 24 -24 0 -20 -26Z', '#7aa95c'); E(c, -8, -6, 5, 6, INK, 0); E(c, 8, -6, 5, 6, INK, 0); S(c, 'M-9 12C-3 18 3 18 9 12M0 -24L0 2', null, 3); },
  trident: c => { const d = 'M0 30L0 -28M-15 -22C-16 -4 -8 0 0 0C8 0 16 -4 15 -22'; S(c, d, null, 11); S(c, d, null, 5.5, '#efb73e'); },
  music: c => { S(c, 'M-24 -4L24 -4L24 24L-24 24Z', '#8a6b91'); S(c, 'M-24 -4L-18 -26L30 -26L24 -4Z', '#b798b8'); S(c, 'M-4 16L-4 4L8 2L8 14', null, 3, '#fdf8ec'); E(c, -7, 16, 3.6, 3, '#fdf8ec', 0); E(c, 5, 14, 3.6, 3, '#fdf8ec', 0); },
  globe: c => { S(c, 'M-18 18L18 18L22 29L-22 29Z', '#8d5a34'); E(c, 0, -4, 24, 24, '#3d4660'); for (const [x, y, r] of [[-8, -12, 5], [9, -2, 4], [-4, 6, 3], [8, -16, 2.5]]) star(c, x, y, r, '#f9e9b4', 0, .4); },
  egg: c => { S(c, 'M0 -30C16 -28 24 -6 22 8C20 22 10 29 0 29C-10 29 -20 22 -22 8C-24 -6 -16 -28 0 -30Z', '#a9d3d2'); S(c, 'M-21 4L-10 -4L0 5L10 -4L21 4', null, 3.5, '#fdf8ec'); E(c, -8, 16, 3, 3, '#ea8f78', 0); E(c, 8, 17, 3, 3, '#ea8f78', 0); E(c, 0, -16, 3.5, 3.5, '#efb73e', 0); },
};
export const ICON_ART = {
  bond: c => { S(c, 'M0 28C-42 2 -30 -30 -10 -26C-4 -25 0 -20 0 -16C0 -20 4 -25 10 -26C30 -30 42 2 0 28Z', '#dd5f45'); },
  party: c => { for (const [x, y, r] of [[-8, 4, 19], [16, -12, 12], [13, 18, 8]]) { E(c, x, y, r, r, '#cfe6e0'); } },
  rain: c => { E(c, -12, -12, 14, 12, '#fdf8ec'); E(c, 11, -14, 16, 14, '#fdf8ec'); E(c, 0, -8, 24, 9, '#fdf8ec', 0); for (const [x, y] of [[-15, 12], [1, 20], [16, 10]]) pearl(c, x, y, 7); },
  song: c => { const d = 'M-10 18L-10 -18L18 -24L18 12'; S(c, d, null, 10); S(c, d, null, 4.5, '#b798b8'); E(c, -17, 19, 9, 7, '#b798b8', 3); E(c, 11, 13, 9, 7, '#b798b8', 3); },
  pirate: c => at(c, 0, 20, 0, .42, .42, () => pirate(c, 0)),
  pearl: c => { pearl(c, 0, 0, 26); },
  star: c => starfish(c, 0, 2, 30),
  hand: c => { at(c, 0, 2, .5, 1, 1, () => { S(c, 'M0 34C-3 12 -4 2 0 -8', null, 5); S(c, 'M0 18C-8 17 -14 12 -16 5L-9 5L-18 -4L-10 -5L-17 -16C-12 -28 -4 -35 4 -40C14 -32 18 -22 18 -12L10 -7L18 -3C17 4 14 10 10 13L5 9C5 13 3 17 0 18Z', '#ea8f78'); S(c, 'M0 18C-1 0 0 -16 3 -28', null, 3, '#9c3f30'); }); },
  splash: c => { S(c, 'M0 -32C12 -14 22 -4 22 10C22 24 12 32 0 32C-12 32 -22 24 -22 10C-22 -4 -12 -14 0 -32Z', '#6fb0bd'); },
  goldfish: c => goldfish(c, 0),
  gift: c => {
    S(c, 'M-24 -4L24 -4L21 28L-21 28Z', '#dd5f45'); S(c, 'M-28 -14L28 -14L28 -2L-28 -2Z', '#ea8f78'); S(c, 'M-6 -14L6 -14L6 28L-6 28Z', '#efb73e', 2.5);
    S(c, 'M0 -14C-10 -32 -28 -28 -22 -17C-18 -12 -8 -13 0 -14C8 -13 18 -12 22 -17C28 -28 10 -32 0 -14Z', '#efb73e');
  },
  trophy: c => { S(c, 'M-18 -22C-34 -22 -30 2 -12 4M18 -22C34 -22 30 2 12 4', null, 5); S(c, 'M-19 -28L19 -28C20 -4 12 8 4 10L4 20L14 22L14 30L-14 30L-14 22L-4 20L-4 10C-12 8 -20 -4 -19 -28Z', '#efb73e'); },
  gear: c => { S(c, 'M20 -5L31 -5L31 5L20 5L18 11L25 18L18 25L11 18L5 20L5 31L-5 31L-5 20L-11 18L-18 25L-25 18L-18 11L-20 5L-31 5L-31 -5L-20 -5L-18 -11L-25 -18L-18 -25L-11 -18L-5 -20L-5 -31L5 -31L5 -20L11 -18L18 -25L25 -18L18 -11Z', '#aab4b8', 4); E(c, 0, 0, 9, 9, '#fbf3df', 4); },
  soundOn: c => { S(c, 'M-24 -9L-12 -9L2 -22L2 22L-12 9L-24 9Z', '#fdf8ec'); S(c, 'M11 -10C17 -4 17 4 11 10M18 -18C30 -8 30 8 18 18', null, 5, INK); },
  soundOff: c => { S(c, 'M-24 -9L-12 -9L2 -22L2 22L-12 9L-24 9Z', '#fdf8ec'); S(c, 'M11 -9L27 9M27 -9L11 9', null, 5, '#ea8f78'); },
  hideList: c => S(c, 'M-22 -9L0 13L22 -9', null, 9),
  showList: c => S(c, 'M-22 11L0 -11L22 11', null, 9),
  upgrade: c => { S(c, 'M0 -30L26 -2L12 -2L12 28L-12 28L-12 -2L-26 -2Z', '#7aa95c'); },
  video: c => { S(c, 'M-30 -18C-30 -22 -28 -24 -24 -24L8 -24C12 -24 14 -22 14 -18L14 18C14 22 12 24 8 24L-24 24C-28 24 -30 22 -30 18Z', '#fdf8ec'); S(c, 'M14 -6L31 -18L31 18L14 6Z', '#fdf8ec'); S(c, 'M-14 -11L5 0L-14 11Z', '#dd5f45', 2); },
  moon: c => S(c, 'M10 -28C-30 -30 -34 26 8 28C22 28 28 18 28 14C2 18 -8 -12 10 -28Z', '#f5d68a'),
};
export function goldfish(c, t) {
  at(c, -22, 0, sin(t * 10) * .25, 1, 1, () => S(c, 'M4 0C-8 -18 -20 -18 -18 -10C-14 -4 -14 4 -18 10C-20 18 -8 18 4 0Z', '#e08f2f'));
  S(c, 'M-4 -15C0 -30 14 -28 14 -14Z', '#e08f2f'); S(c, 'M-24 0C-14 -22 18 -24 30 0C18 22 -14 20 -24 0Z', '#efb73e'); S(c, 'M-20 4C-8 16 16 16 27 4C16 18 -12 18 -20 4Z', '#d98a2b', 0);
  eye(c, 17, -4, 4); E(c, 13, 5, 4, 2.4, '#dd5f45', 0); S(c, 'M-2 2C-8 8 -12 6 -12 2', null, 2.5);
}
const ICON_FIT = { crab: [1.02, 19], gull: [.85, 9], palm: [.66, 42], penguin: [.84, 22], tug: [.8, 16], mill: [.72, 40], lighthouse: [.72, 46], sub: [.85, 4], balloon: [.75, 6], castle: [.62, 28] };
/** Draw a named icon centred in a size x size box. */
export function icon(c, name, size, t = .2) {
  c.save(); c.translate(size / 2, size / 2); c.scale(size / 76, size / 76);
  if (WORKER_ART[name]) { const [k, y] = ICON_FIT[name]; c.scale(k, k); c.translate(0, y); WORKER_ART[name](c, t); }
  else (ICON_ART[name] || TREASURE_ART[name])(c, t);
  c.restore();
}

/* ---------- the whale ---------- */
/** [skin, darker brush marks, belly] */
export const WHALE = { tropic: ['#4d7fa8', '#41709a', '#f6ead0'], sunset: ['#6a6a9a', '#5b5b8b', '#f8e3cc'], arctic: ['#5f95a6', '#528796', '#f4f1e2'], candy: ['#d98291', '#cb7082', '#fbeddc'], night: ['#56558a', '#4a497b', '#e6dcc8'] };
const PATCH = { tropic: ['#efd08c', '#86ad62', '#5d8a50'], sunset: ['#eebd80', '#a9a85a', '#80823f'], arctic: ['#cfdcd8', '#fbf6ea', '#b9ccc9'], candy: ['#f5dfb0', '#9cc7a2', '#6da081'], night: ['#a795b0', '#5f9486', '#42756b'] };
const BODY = 'M-240 -74C-222 -44 -200 -46 -172 -72C-130 -109 -60 -127 30 -129C130 -131 204 -121 238 -80C262 -50 264 -16 257 8C250 62 214 108 120 117C20 125 -90 117 -150 76C-198 43 -240 -4 -262 -60Z';
const BELLY = 'M259 2C222 32 168 46 112 37C40 52 -60 50 -130 28C-170 14 -206 -6 -240 -40C-214 20 -180 56 -150 76C-90 117 20 125 120 117C214 108 250 62 259 2Z';
const FLUKES = 'M6 10C-4 2 -10 -2 -18 -2C-52 6 -84 -8 -94 -44C-60 -58 -26 -46 -10 -24C-10 -56 12 -84 50 -88C64 -54 48 -18 20 -4C14 0 12 4 6 10Z';
const FLIPPER = 'M34 -16C22 10 -12 48 -60 62C-76 66 -84 54 -75 42C-56 18 -44 -10 -16 -26C4 -36 40 -34 34 -16Z';
const GROOVES = 'M246 48C196 78 110 84 20 74M232 74C186 98 110 102 40 95M196 97C160 109 100 112 64 109';
/** Height of the whale's back at x, used to stand things on it. */
export const backY = x => -134 + Math.pow((x - 40) / 180, 2) * 40;
/** Where pearls come out. */
export const HOLE = [146, -123];
/** How far the tail is pushed up or down at x. The front of the whale stays still. */
const tailBend = (x, t, happy) => { const q = Math.max(0, (-165 - x) / 85); return q * q * (sin(t * 1.9 + q * .9) * 13 + happy * sin(t * 15 - q) * 8); };
const TAIL_CUT = -150;
/** Long dry brush marks along the body. */
const BRUSH = Array.from({ length: 34 }, (_, i) => { const x = -215 + rnd(i) * 400, y = -112 + rnd(i + 40) * 128, l = 26 + rnd(i + 80) * 74; return `M${x.toFixed(0)} ${y.toFixed(0)}C${(x + l * .3).toFixed(0)} ${(y - 5).toFixed(0)} ${(x + l * .7).toFixed(0)} ${(y - 4).toFixed(0)} ${(x + l).toFixed(0)} ${(y + 2).toFixed(0)}`; });
const stroke = (c, w, fn, color = INK) => { c.beginPath(); fn(); c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.stroke(); };

/** m: { t, squash, tilt, happy 0..1, mood, blink, sea, hat, look: [x, y], part, front } */
export function whale(c, m, onBack) {
  const part = m.part || direct(c), [skinC, brush, belly] = WHALE[m.sea], t = m.t, happy = m.happy, mood = m.mood || 'calm', breathe = sin(t * 1.3) * .012;
  c.save(); c.rotate(m.tilt || 0); c.scale(1 + m.squash * .06 - breathe * .5, 1 - m.squash * .1 + breathe);
  const skin = (c, bend) => {
    const body = hand(BODY, bend), dy = bend ? bend(-250) : 0, turn = bend ? -Math.atan((bend(-250) - bend(-215)) / 35) : 0;
    at(c, 190, 96, -.9, .62, .62, () => S(c, FLIPPER, brush, 5));
    // One ink outline around tail and body together, then paint on top, so no seam shows where they join.
    const tail = fn => at(c, -250, -64 + dy, -.12 + turn, 1, 1, fn);
    tail(() => S(c, FLUKES, null, 9.5)); pen(c, body[0], 8.2, INK, 5);
    tail(() => { S(c, FLUKES, skinC, 0); S(c, 'M-76 -36C-54 -34 -36 -27 -22 -14M-62 -25C-50 -23 -42 -20 -34 -15M38 -72C34 -52 22 -34 6 -20M42 -50C36 -38 28 -29 20 -23', null, 2.6); });
    paint(c, body, skinC); c.save(); c.beginPath(); trail(c, body[0]); c.clip();
    for (const d of BRUSH) S(c, d, null, 3.4, brush, bend);
    S(c, BELLY, belly, 3.6, INK, bend); S(c, GROOVES, null, 2.6, INK);
    c.restore();
    // a few barnacles and an old scar
    for (const [x, y, r] of [[222, -58, 6.5], [233, -46, 4.6], [215, -45, 4]]) { E(c, x, y, r, r * .86, '#efe3c6', 2.6); E(c, x, y, r * .3, r * .26, INK, 0); }
    S(c, 'M-62 -42L-30 -56M-54 -53L-49 -41M-43 -58L-38 -46', null, 2.8);
  };
  const box = [-352, -164, 626, 344];
  if (m.front) {
    // The tail is redrawn every frame; the rest of the body comes from a cached bitmap.
    c.save(); c.beginPath(); c.rect(-380, -220, 380 + TAIL_CUT + 1, 400); c.clip(); skin(c, x => tailBend(x, t, happy)); c.restore(); m.front('skin', box, skin, TAIL_CUT);
  } else part('skin', box, c => skin(c));
  part('patch', [-150, -148, 272, 78], c => {
    const [sand, grass, dark] = PATCH[m.sea];
    S(c, 'M-142 -84C-120 -112 -70 -128 0 -136C60 -141 100 -137 114 -124C106 -109 82 -116 66 -108C44 -97 22 -112 0 -104C-24 -95 -42 -108 -64 -97C-84 -87 -98 -96 -112 -86C-124 -78 -136 -76 -142 -84Z', sand, 3.4);
    S(c, 'M-130 -95C-104 -117 -60 -130 0 -136C56 -140 92 -137 102 -128C86 -121 68 -126 50 -120C26 -111 6 -124 -16 -117C-40 -109 -56 -119 -78 -109C-96 -101 -112 -96 -130 -95Z', grass, 0);
    S(c, 'M-112 -100L-109 -108L-106 -101M-62 -114L-58 -123L-55 -115M12 -122L15 -131L19 -122M78 -126L82 -134L85 -126M-20 -119L-17 -127L-14 -119', null, 2.4, dark);
  });
  if (onBack) onBack();
  S(c, 'M130 -126C138 -119 152 -117 163 -121', null, 6);
  c.save(); c.translate(44, 64); c.rotate(sin(t * 1.7) * .13 + happy * sin(t * 15) * .3); part('flipper', [-90, -40, 132, 112], c => { S(c, FLIPPER, skinC, 4.6); S(c, 'M-60 50C-52 44 -46 37 -42 30M-46 46C-40 41 -35 35 -31 29M-30 38C-26 34 -22 29 -19 24', null, 2.6); }); c.restore();

  // face: one eye, one long mouth
  const ex = 128, ey = -8, [lx, ly] = m.look || [0, 0], laugh = happy > .3, j = (rnd(take + 3) - .5) * .9;
  c.save(); c.translate(j, -j);
  if (laugh && mood !== 'sleep') {
    const o = 20 + Math.abs(sin(t * 11)) * 26 * happy, mouth = () => { c.beginPath(); c.moveTo(106, 27); c.bezierCurveTo(150, 46, 214, 34, 259, 0); c.bezierCurveTo(262, 12 + o * .5, 226, 38 + o, 176, 40 + o); c.bezierCurveTo(136, 41 + o, 112, 40, 106, 27); c.closePath(); };
    mouth(); c.fillStyle = '#7c2f33'; c.fill(); c.save(); c.clip(); E(c, 186, 50 + o, 42, 20, '#dd5f45', 3);
    c.beginPath(); for (let x = 118; x < 262; x += 9) { const q = (x - 106) / 153, y = 27 + sin(q * Math.PI) * 15 - q * 24; c.moveTo(x, y - 6); c.lineTo(x - 1, y + 9 + sin(x * 3) * 1.5); } c.lineWidth = 6.4; c.lineCap = 'round'; c.strokeStyle = '#fdf8ec'; c.stroke(); c.restore();
    mouth(); c.lineWidth = 4.2; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
    if (mood === 'party') { E(c, ex, ey - 3, 17, 18, '#fdf8ec', 4); E(c, ex + sin(t * 13) * 5, ey - 3 + Math.cos(t * 13) * 5, 4, 4.4, INK, 0); }
    else stroke(c, 5.4, () => { c.moveTo(ex - 12, ey - 9); c.lineTo(ex + 9, ey - 1); c.lineTo(ex - 11, ey + 7); });
    stroke(c, 4, () => { c.moveTo(ex - 15, ey - 27); c.quadraticCurveTo(ex - 2, ey - 37, ex + 12, ey - 30); });
  } else if (mood === 'sleep') {
    stroke(c, 5, () => { c.arc(ex, ey - 4, 12, .25, 2.9); }); stroke(c, 3, () => { c.moveTo(ex - 7, ey + 8); c.lineTo(ex - 10, ey + 14); c.moveTo(ex + 1, ey + 9); c.lineTo(ex + 1, ey + 15); });
    stroke(c, 4.4, () => { c.moveTo(106, 30); c.quadraticCurveTo(103, 34, 106, 38); });
    E(c, 246 + sin(t * 1.3) * 2, 12, 7 + sin(t * 1.3) * 2, 7 + sin(t * 1.3) * 2, 'rgba(253,248,236,.55)', 2.4);
  } else {
    const big = mood === 'wow' ? 1.35 : 1;
    if (m.blink) stroke(c, 5, () => { c.moveTo(ex - 12, ey); c.quadraticCurveTo(ex, ey + 4, ex + 12, ey - 1); });
    else { E(c, ex, ey, 13 * big, 14.5 * big, '#fdf8ec', 3.8); E(c, ex + lx * 5.5 * big, ey + ly * 6 * big, 5.4, 6.4, INK, 0); }
    if (mood === 'wow') { stroke(c, 4.4, () => { c.moveTo(ex - 16, ey - 29); c.lineTo(ex + 8, ey - 35); }); stroke(c, 4.2, () => { c.moveTo(108, 35); for (let i = 1; i < 9; i++) c.lineTo(108 + i * 8, 38 + (i % 2 ? -5 : 5)); }); }
    else { stroke(c, 4, () => { c.moveTo(ex - 13, ey - 23); c.quadraticCurveTo(ex - 1, ey - 29, ex + 11, ey - 24); }); stroke(c, 4.4, () => { c.moveTo(113, 37); c.quadraticCurveTo(103, 33, 101, 24); }); }
  }
  // scribbled cheek
  stroke(c, 2.8, () => { c.moveTo(74, 22); c.lineTo(81, 9); c.lineTo(82, 23); c.lineTo(90, 9); c.lineTo(90, 23); c.lineTo(97, 12); }, '#dd5f45');
  c.restore();
  if (m.hat && m.hat !== 'none') at(c, 194, -110, .4, 1.06, 1.06, () => HAT_ART[m.hat](c));
  c.restore();
}
export const HAT_ART = {
  sailor(c) { S(c, 'M-26 -8C-34 -34 34 -34 26 -8Z', '#fdf8ec', 3.5); S(c, 'M-28 -12L28 -12L26 4L-26 4Z', '#3f6f9f', 3.5); star(c, 0, -4, 7, '#efb73e'); },
  party(c) { S(c, 'M-22 4L2 -56L24 4C12 10 -10 10 -22 4Z', '#8a6b91', 3.5); S(c, 'M-16 -10L16 -18M-9 -28L9 -34', null, 5, '#efb73e'); E(c, 2, -58, 8, 8, '#ea8f78'); },
  flower(c) { S(c, 'M-32 2C-10 12 10 12 32 2', null, 7, '#4f8a5b'); [[-28, 0, '#ea8f78'], [0, 7, '#efb73e'], [28, 0, '#8a6b91'], [-14, 5, '#fdf8ec'], [14, 5, '#dd5f45']].forEach(([x, y, f]) => { for (let i = 0; i < 5; i++) E(c, x + Math.cos(i * TAU / 5) * 6, y - 3 + sin(i * TAU / 5) * 6, 5, 5, f, 2); E(c, x, y - 3, 3.5, 3.5, '#f9e9b4', 1.5); }); },
  pirate(c) { S(c, 'M-44 2C-40 -22 -22 -18 -14 -30C-4 -42 10 -42 18 -30C26 -18 42 -22 46 2C20 -8 -20 -8 -44 2Z', '#3d3a4a', 3.5); E(c, 1, -20, 7, 6.5, '#fdf8ec', 0); E(c, -1.5, -20, 1.8, 2, INK, 0); E(c, 4, -20, 1.8, 2, INK, 0); S(c, 'M-10 -9L12 -13M-10 -13L12 -9', null, 3.5, '#fdf8ec'); },
  crown(c) { S(c, 'M-28 4L-32 -30L-14 -14L0 -38L14 -14L32 -30L28 4C10 10 -10 10 -28 4Z', '#efb73e', 3.5); E(c, 0, -6, 5, 5, '#dd5f45', 2.5); E(c, -16, -5, 3.5, 3.5, '#6fb0bd', 2); E(c, 16, -5, 3.5, 3.5, '#6fb0bd', 2); for (const [x, y] of [[-32, -31], [0, -39], [32, -31]]) pearl(c, x, y, 5); },
};
