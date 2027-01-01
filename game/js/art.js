// Hand-drawn vector art. Everything is a path, so it stays sharp at any size.
export const INK = '#1c2b52';
const cache = new Map();
const path = d => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
/** Fill and outline an SVG path. */
export function S(c, d, fill, lw = 3, ink = INK) {
  const p = path(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
}
export function E(c, x, y, rx, ry, fill, lw = 3, rot = 0, ink = INK) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = ink; c.stroke(); }
}
export function at(c, x, y, rot, sx, sy, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); }
function eye(c, x, y, r, blink) {
  if (blink) { c.beginPath(); c.arc(x, y - r * .3, r, .3, 2.84); c.lineWidth = Math.max(2, r * .45); c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); return; }
  E(c, x, y, r, r * 1.15, INK, 0); E(c, x + r * .3, y - r * .4, r * .38, r * .38, '#fff', 0);
}
const sin = Math.sin, TAU = Math.PI * 2;

export function pearl(c, x, y, r, gold) {
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  if (gold) { g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd34d'); g.addColorStop(1, '#f39a1e'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#ffe3ef'); g.addColorStop(1, '#f59ac0'); }
  E(c, x, y, r, r, g, Math.max(1.5, r * .16));
  E(c, x - r * .35, y - r * .38, r * .24, r * .16, 'rgba(255,255,255,.95)', 0, -.6);
}
export function star(c, x, y, r, fill = '#ff9a3d', rot = 0, lw = Math.max(1.5, r * .13)) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .55 : r; c.lineTo(x + Math.cos(a) * q, y + sin(a) * q); }
  c.closePath(); c.lineJoin = 'round'; c.lineWidth = lw * 3; c.strokeStyle = INK; c.stroke();
  c.strokeStyle = c.fillStyle = fill; c.lineWidth = lw; c.fill(); c.stroke();
}
function starfish(c, x, y, r) {
  star(c, x, y, r); 
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; E(c, x + Math.cos(a) * r * .58, y + sin(a) * r * .58, r * .07, r * .07, '#ffd9a0', 0); }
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
      at(c, d * 17, -18, d * (-.4 + w), d, 1, () => { S(c, 'M0 0C2 -6 4 -8 5 -12C0 -20 4 -28 11 -28L9 -20L17 -25C22 -18 17 -10 9 -9C6 -5 4 0 0 0Z', '#ff6b57', 2.5); });
    }
    E(c, 0, -13, 19, 13, '#ff6b57'); E(c, -4, -18, 9, 4, 'rgba(255,255,255,.3)', 0);
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 6, -24); c.lineTo(d * 7, -31); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); E(c, d * 7, -33, 5, 5, '#fff', 2.5); E(c, d * 7 + 1, -33, 2.2, 2.6, INK, 0); }
    c.beginPath(); c.arc(0, -13, 5, .2, 2.9); c.lineWidth = 2.5; c.stroke();
  },
  gull(c, t) {
    const f = sin(t * 7);
    at(c, 6, -5, .2, 1, .55 + f * .5, () => S(c, 'M-8 0C-16 -22 -8 -38 6 -44C10 -28 12 -12 8 0Z', '#c6d5e8'));
    S(c, 'M-34 4L-18 -4C-8 -14 12 -16 20 -12C30 -12 34 -4 30 2C22 14 -8 18 -20 8Z', '#fff');
    S(c, 'M31 -6L43 -1L31 3Z', '#ffb02e', 2.5); eye(c, 23, -5, 2.6);
    pearl(c, 2, 13, 5); S(c, 'M-6 13L10 13L12 26L-8 26Z', '#c98a4b', 2.5);
    at(c, -5, 2, -.25, 1, .55 + f * .5, () => S(c, 'M-11 0C-24 -18 -20 -36 -8 -46C2 -30 11 -14 9 0C4 5 -7 5 -11 0Z', '#e6eef8'));
  },
  palm(c, t, part = direct(c)) {
    c.save(); c.rotate(sin(t * 1.3) * .035); part('palm', [-48, -110, 110, 116], palmTree); c.restore();
  },
  penguin(c, t) {
    const b = sin(t * 2.2) * .05;
    S(c, 'M-34 0L-26 -9L26 -9L36 0L24 9L-22 9Z', '#e9f8ff'); S(c, 'M-22 9L24 9L36 0L-34 0Z', '#b5e0f5', 0); S(c, 'M-34 0L-26 -9L26 -9L36 0L24 9L-22 9Z', null);
    c.save(); c.translate(-6, -6); c.rotate(b);
    E(c, -7, 0, 8, 4, '#ffb02e', 2.5); E(c, 7, 0, 8, 4, '#ffb02e', 2.5);
    S(c, 'M-17 -4C-20 -30 -14 -48 0 -48C14 -48 20 -30 17 -4C10 2 -10 2 -17 -4Z', '#3a4a7a');
    S(c, 'M-11 -4C-14 -20 -11 -36 0 -35C11 -36 14 -20 11 -4C6 -1 -6 -1 -11 -4Z', '#fff', 0);
    eye(c, -4, -34, 2.6, sin(t * 2.2) > .985); eye(c, 7, -34, 2.6, sin(t * 2.2) > .985); S(c, 'M-2 -30L10 -29L3 -24Z', '#ffb02e', 2);
    S(c, 'M-17 -24C-8 -18 10 -18 17 -24L17 -17C8 -12 -8 -12 -17 -17Z', '#ff5d73', 2.5);
    c.beginPath(); c.moveTo(14, -14); c.lineTo(40, -46); c.lineWidth = 4; c.strokeStyle = '#8d5a34'; c.stroke();
    c.beginPath(); c.moveTo(40, -46); c.quadraticCurveTo(46, -20, 45, 6 + sin(t * 4.4) * 2); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
    c.restore(); E(c, 39, 3 + sin(t * 4.4) * 2, 4, 4, '#ff5d73', 2);
  },
  tug(c, t, part = direct(c)) {
    for (let i = 0; i < 3; i++) { const p = (t * .5 + i / 3) % 1; E(c, -14 - p * 22, -44 - p * 26, 4 + p * 7, 4 + p * 7, `rgba(255,255,255,${.8 * (1 - p)})`, 0); }
    part('tug', [-42, -50, 90, 66], c => {
    S(c, 'M-20 -44L-8 -44L-8 -20L-20 -20Z', '#ffcf4a'); S(c, 'M-20 -44L-8 -44L-8 -37L-20 -37Z', '#ff5d73');
    S(c, 'M-4 -34L20 -34L22 -14L-4 -14Z', '#fff'); S(c, 'M-8 -38L24 -38L24 -32L-8 -32Z', '#ff5d73'); E(c, 9, -23, 5.5, 5.5, '#8fe0ff', 2.5);
    S(c, 'M-36 -15L42 -19C40 -2 32 10 22 11L-24 11C-32 8 -36 -2 -36 -15Z', '#2f7ff0'); S(c, 'M-34 -3L38 -5L34 2L-32 3Z', '#fff', 0);
    pearl(c, -28, -18, 6); eye(c, 26, -6, 3); });
  },
  mill(c, t, part = direct(c)) {
    part('mill', [-22, -66, 44, 70], c => {
    S(c, 'M-16 0L-11 -46L11 -46L16 0Z', '#fff4dd'); S(c, 'M8 0L5 -46L11 -46L16 0Z', '#f0d6ae', 0); S(c, 'M-16 0L-11 -46L11 -46L16 0Z', null);
    S(c, 'M-15 -45C-12 -62 12 -62 15 -45Z', '#ff7b54'); S(c, 'M-5 0L-5 -11C-5 -17 5 -17 5 -11L5 0Z', '#8d5a34', 2.5); E(c, 0, -29, 4, 4, '#8fe0ff', 2.5); });
    c.save(); c.translate(0, -48); c.rotate(t * 1.4); part('blades', [-40, -40, 80, 80], c => {
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); S(c, 'M0 0L3 -8L13 -8L10 -34L-1 -34Z', i % 2 ? '#ffe28a' : '#fff', 2.5); }
    E(c, 0, 0, 4.5, 4.5, '#ffcf4a', 2.5); }); c.restore();
  },
  lighthouse(c, t, part, big = !!part) {
    if (big) { c.save(); c.translate(0, -73); c.globalAlpha *= .3 + .1 * sin(t * 2); for (const d of [0, Math.PI]) { c.save(); c.rotate(sin(t * .6) * .35 + d); const g = c.createLinearGradient(0, 0, 150, 0); g.addColorStop(0, '#fff3a8'); g.addColorStop(1, 'rgba(255,243,168,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -3); c.lineTo(150, -24); c.lineTo(150, 24); c.lineTo(0, 3); c.fill(); c.restore(); } c.restore(); }
    (part || direct(c))('lighthouse', [-20, -95, 40, 99], c => {
    S(c, 'M-15 0L-9 -62L9 -62L15 0Z', '#fff'); S(c, 'M-13.5 -15L-12 -30L12 -30L13.5 -15Z', '#ff5d73', 0); S(c, 'M-10.5 -45L-9.5 -58L9.5 -58L10.5 -45Z', '#ff5d73', 0); S(c, 'M-15 0L-9 -62L9 -62L15 0Z', null);
    S(c, 'M-13 -66L13 -66L13 -60L-13 -60Z', '#3a4a7a'); S(c, 'M-8 -80L8 -80L8 -66L-8 -66Z', '#fff3a8'); S(c, 'M-12 -79C-8 -93 8 -93 12 -79Z', '#ff5d73');
    S(c, 'M-4 0L-4 -8C-4 -13 4 -13 4 -8L4 0Z', '#3a4a7a', 2); });
  },
  sub(c, t) {
    S(c, 'M4 -18L4 -36L16 -36L16 -31L10 -31L10 -18Z', '#ffb02e', 2.5);
    at(c, -39, 2, 0, 1, sin(t * 12), () => S(c, 'M0 0C-8 -4 -8 -16 0 -16C4 -16 4 -4 0 0C4 4 4 16 0 16C-8 16 -8 4 0 0Z', '#e8eef7', 2.5));
    S(c, 'M-12 -14L-8 -25L16 -25L20 -14Z', '#ffcf4a');
    S(c, 'M-38 2C-34 -16 -14 -18 6 -18C28 -18 38 -8 38 3C38 15 26 21 6 21C-14 21 -34 18 -38 2Z', '#ffcf4a'); S(c, 'M-34 8C-20 15 20 16 36 8C32 18 20 20 6 20C-14 20 -28 17 -34 8Z', '#f5a623', 0);
    S(c, 'M-38 2C-34 -16 -14 -18 6 -18C28 -18 38 -8 38 3C38 15 26 21 6 21C-14 21 -34 18 -38 2Z', null);
    for (const x of [-14, 4, 22]) { E(c, x, 0, 6.5, 6.5, '#8fe0ff', 2.5); E(c, x - 2, -2, 2, 2, '#fff', 0); }
  },
  balloon(c, t, part = direct(c)) {
    c.save(); c.rotate(sin(t * .8) * .04); part('balloon', [-36, -54, 72, 98], c => {
    c.beginPath(); c.moveTo(-13, 8); c.lineTo(-8, 27); c.moveTo(13, 8); c.lineTo(8, 27); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    const B = 'M0 -50C22 -50 32 -34 30 -20C28 -6 16 2 12 12L-12 12C-16 2 -28 -6 -30 -20C-32 -34 -22 -50 0 -50Z';
    S(c, B, '#ff7bac', 0); S(c, 'M0 -50C-10 -50 -15 -34 -14 -20C-13 -6 -7 2 -5 12L5 12C7 2 13 -6 14 -20C15 -34 10 -50 0 -50Z', '#fff3c9', 0); S(c, B, null);
    E(c, -18, -32, 4, 8, 'rgba(255,255,255,.55)', 0, .4);
    S(c, 'M-10 26L10 26L8 40L-8 40Z', '#c98a4b', 2.5); pearl(c, 0, 25, 5); }); c.restore();
  },
  castle(c, t, part = direct(c)) {
    part('castle', [-60, -92, 120, 120], c => {
    const cloud = 'M-46 14C-58 12 -56 -6 -42 -5C-38 -18 -18 -18 -12 -8C0 -20 22 -18 26 -6C44 -12 58 4 46 14C36 26 -36 26 -46 14Z';
    for (const [x, h, w] of [[-20, 34, 8], [20, 34, 8], [0, 50, 10]]) {
      S(c, `M${x - w} -4L${x - w} ${-h}L${x + w} ${-h}L${x + w} -4Z`, '#f3e6ff'); S(c, `M${x - w - 4} ${-h}L${x} ${-h - 22}L${x + w + 4} ${-h}Z`, '#9b6bff');
      E(c, x, -h + 11, 3, 4.5, '#ffcf4a', 2);
    }
    S(c, `M0 -72L0 -86`, null); S(c, 'M0 -86L14 -81L0 -76Z', '#ffcf4a', 2);
    S(c, cloud, '#fff'); S(c, 'M-44 13C-30 18 30 18 46 12C36 24 -36 24 -44 13Z', '#d9e6fb', 0); S(c, cloud, null); });
  },
};

function palmTree(c) {
    S(c, 'M-7 0C-5 -24 -4 -42 4 -62L12 -60C6 -40 6 -22 8 0Z', '#c88b52');
    c.beginPath(); for (const y of [-12, -25, -38, -50]) { c.moveTo(-5 + (-y) * .12, y); c.lineTo(5 + (-y) * .06, y - 2); } c.lineWidth = 2; c.strokeStyle = '#8d5a34'; c.stroke();
    c.save(); c.translate(8, -62);
    for (const [r, s, f] of [[.25, 1, '#2fa866'], [-.35, 1, '#2fa866'], [2.85, -1, '#2fa866'], [3.5, -1, '#2fa866'], [-1.1, 1, '#47c97d'], [-2.0, -1, '#47c97d']])
      at(c, 0, 0, r, 1, s, () => S(c, 'M0 0C10 -14 30 -13 42 3C34 1 31 6 28 3C24 7 20 3 17 5C12 6 6 3 0 0Z', f, 2.5));
    pearl(c, -6, 5, 6); pearl(c, 6, 6, 6); pearl(c, 0, 11, 6);
    c.restore();
}

export const ICON_ART = {
  pearl: c => { pearl(c, 0, 0, 26); },
  star: c => starfish(c, 0, 2, 30),
  hand: c => { at(c, 0, 2, .5, 1, 1, () => { S(c, 'M0 34C-3 12 -4 2 0 -8', null, 5); S(c, 'M0 18C-8 17 -14 12 -16 5L-9 5L-18 -4L-10 -5L-17 -16C-12 -28 -4 -35 4 -40C14 -32 18 -22 18 -12L10 -7L18 -3C17 4 14 10 10 13L5 9C5 13 3 17 0 18Z', '#ff8fb8'); S(c, 'M0 18C-1 0 0 -16 3 -28', null, 3, '#c9457c'); }); },
  splash: c => { S(c, 'M0 -32C12 -14 22 -4 22 10C22 24 12 32 0 32C-12 32 -22 24 -22 10C-22 -4 -12 -14 0 -32Z', '#4cc8ff'); E(c, -9, 12, 4, 8, 'rgba(255,255,255,.7)', 0, .3); },
  goldfish: c => goldfish(c, 0),
  gift: c => {
    S(c, 'M-24 -4L24 -4L21 28L-21 28Z', '#ff5d73'); S(c, 'M-28 -14L28 -14L28 -2L-28 -2Z', '#ff8192'); S(c, 'M-6 -14L6 -14L6 28L-6 28Z', '#ffcf4a', 2.5);
    S(c, 'M0 -14C-10 -32 -28 -28 -22 -17C-18 -12 -8 -13 0 -14C8 -13 18 -12 22 -17C28 -28 10 -32 0 -14Z', '#ffcf4a');
  },
  trophy: c => { S(c, 'M-18 -22C-34 -22 -30 2 -12 4M18 -22C34 -22 30 2 12 4', null, 5); S(c, 'M-19 -28L19 -28C20 -4 12 8 4 10L4 20L14 22L14 30L-14 30L-14 22L-4 20L-4 10C-12 8 -20 -4 -19 -28Z', '#ffcf4a'); E(c, -9, -16, 3, 8, 'rgba(255,255,255,.7)', 0); },
  gear: c => { c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i - .5) * TAU / 16, r = (i >> 1) % 2 ? 20 : 29; c.lineTo(Math.cos(a) * r, sin(a) * r); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); E(c, 0, 0, 9, 9, '#3f78c9'); },
  soundOn: c => { S(c, 'M-24 -9L-12 -9L2 -22L2 22L-12 9L-24 9Z', '#fff'); S(c, 'M11 -10C17 -4 17 4 11 10M18 -18C30 -8 30 8 18 18', null, 5, '#fff'); },
  soundOff: c => { S(c, 'M-24 -9L-12 -9L2 -22L2 22L-12 9L-24 9Z', '#fff'); S(c, 'M11 -9L27 9M27 -9L11 9', null, 5, '#ff8192'); },
  upgrade: c => { S(c, 'M0 -30L26 -2L12 -2L12 28L-12 28L-12 -2L-26 -2Z', '#58d68d'); E(c, -5, -8, 3, 8, 'rgba(255,255,255,.5)', 0, .5); },
  video: c => { S(c, 'M-30 -18C-30 -22 -28 -24 -24 -24L8 -24C12 -24 14 -22 14 -18L14 18C14 22 12 24 8 24L-24 24C-28 24 -30 22 -30 18Z', '#fff'); S(c, 'M14 -6L31 -18L31 18L14 6Z', '#fff'); S(c, 'M-14 -11L5 0L-14 11Z', '#ff5d73', 2); },
  moon: c => S(c, 'M10 -28C-30 -30 -34 26 8 28C22 28 28 18 28 14C2 18 -8 -12 10 -28Z', '#ffe28a'),
};
export function goldfish(c, t) {
  at(c, -22, 0, sin(t * 10) * .25, 1, 1, () => S(c, 'M4 0C-8 -18 -20 -18 -18 -10C-14 -4 -14 4 -18 10C-20 18 -8 18 4 0Z', '#ffb02e'));
  S(c, 'M-4 -15C0 -30 14 -28 14 -14Z', '#ffb02e'); S(c, 'M-24 0C-14 -22 18 -24 30 0C18 22 -14 20 -24 0Z', '#ffd84d'); S(c, 'M-20 4C-8 16 16 16 27 4C16 18 -12 18 -20 4Z', '#f5a623', 0);
  eye(c, 17, -4, 4); E(c, 13, 5, 4, 2.4, '#ff9a8a', 0); S(c, 'M-2 2C-8 8 -12 6 -12 2', null, 2.5);
}
const ICON_FIT = { crab: [1.25, 20], gull: [.85, 9], palm: [.75, 42], penguin: [.95, 22], tug: [.8, 16], mill: [.72, 40], lighthouse: [.72, 46], sub: [.85, 4], balloon: [.75, 6], castle: [.62, 28] };
/** Draw a named icon centred in a size x size box. */
export function icon(c, name, size, t = .2) {
  c.save(); c.translate(size / 2, size / 2); c.scale(size / 76, size / 76);
  if (WORKER_ART[name]) { const [k, y] = ICON_FIT[name]; c.scale(k, k); c.translate(0, y); WORKER_ART[name](c, t); }
  else ICON_ART[name](c, t);
  c.restore();
}

/* ---------- the whale ---------- */
export const WHALE = {
  tropic: ['#62b8ff', '#2f7fe0', '#dff3ff'], sunset: ['#8fa2ff', '#5b62d6', '#ffe9ee'], arctic: ['#7fd0f5', '#3c8fd0', '#f2fbff'],
  candy: ['#ffa3d1', '#e566ac', '#fff0f8'], night: ['#8b7bf0', '#4d3fb8', '#e3deff'],
};
const PATCH = { tropic: ['#ffe2a0', '#6fd37a', '#48b567'], sunset: ['#ffd29a', '#a9cf5f', '#7fb04a'], arctic: ['#cfe8f5', '#ffffff', '#d5ecfa'], candy: ['#fff0c9', '#9df0d0', '#62d3ae'], night: ['#cdb7ff', '#57c9a8', '#369a8b'] };
const BODY = 'M-236 -22C-214 -14 -196 -42 -176 -66C-140 -106 -60 -122 30 -122C130 -122 222 -96 246 -24C262 26 236 78 176 104C110 130 -40 134 -124 96C-186 68 -226 22 -236 -22Z';
const BELLY = 'M250 8C254 48 226 82 176 104C110 130 -40 134 -124 96C-150 84 -172 68 -190 50C-120 66 -40 74 40 66C130 60 200 40 250 8Z';
/** Height of the whale's back at x, used to stand things on it. */
export const backY = x => -127 + Math.pow(Math.abs(x + 20) / 150, 3) * 26;

/** m: { t, squash, happy, sleepy, blink, sea, hat, look } */
export function whale(c, m, onBack) {
  const part = m.part || direct(c), [hi, lo, belly] = WHALE[m.sea], t = m.t, wag = sin(t * 2) * .1 + m.happy * sin(t * 14) * .16;
  c.save(); c.scale(1 + m.squash * .07, 1 - m.squash * .11);
  c.save(); c.translate(-222, -24); c.rotate(wag); part('tail', [-96, -102, 136, 130], c => {
  const g0 = c.createLinearGradient(0, -90, 0, 20); g0.addColorStop(0, hi); g0.addColorStop(1, lo);
  S(c, 'M22 22C-10 16 -30 -6 -34 -34C-58 -30 -88 -48 -92 -84C-66 -84 -42 -74 -30 -54C-26 -78 -4 -98 24 -96C26 -66 6 -42 -14 -36C-10 -16 10 -14 34 -22Z', g0, 4); }); c.restore();
  part('body', [-242, -140, 502, 272], c => {
  const g = c.createLinearGradient(0, -125, 0, 110); g.addColorStop(0, hi); g.addColorStop(1, lo);
  S(c, BODY, g, 0);
  c.save(); c.clip(path(BODY)); S(c, BELLY, belly, 0);
  c.globalAlpha = .18; S(c, 'M240 34C180 72 60 92 -60 84M232 56C170 90 60 106 -50 98M216 78C160 104 80 116 -20 112', null, 4, lo); c.globalAlpha = 1;
  E(c, 120, -100, 70, 12, 'rgba(255,255,255,.28)', 0, .1);
  for (const [x, y, r] of [[-120, -30, 9], [-96, -12, 6], [-142, -8, 5], [-70, -38, 5]]) E(c, x, y, r, r * .8, 'rgba(255,255,255,.22)', 0);
  c.restore(); S(c, BODY, null, 4); });
  // fin
  c.save(); c.translate(20, 62); c.rotate(sin(t * 1.6) * .12 + m.happy * sin(t * 16) * .25); part('fin', [-90, -28, 104, 82], c => S(c, 'M-22 -6C-30 24 -62 50 -84 48C-70 22 -54 -2 -24 -18C-8 -24 12 -12 6 2C0 10 -14 8 -22 -6Z', lo, 4)); c.restore();
  // town patch
  part('patch', [-182, -140, 280, 72], c => {
  const [sand, grass, dark] = PATCH[m.sea];
  S(c, 'M-176 -84C-160 -106 -120 -130 -20 -134C50 -134 76 -126 92 -114C86 -100 62 -106 48 -98C26 -88 2 -102 -20 -94C-46 -86 -66 -100 -90 -90C-112 -80 -124 -92 -142 -82C-156 -74 -168 -76 -176 -84Z', sand, 3.5);
  S(c, 'M-162 -96C-130 -120 -90 -131 -20 -134C40 -134 66 -128 78 -120C60 -112 48 -118 30 -112C6 -104 -14 -116 -38 -108C-62 -102 -76 -112 -98 -104C-120 -96 -142 -92 -162 -96Z', grass, 0);
  S(c, 'M-150 -99C-130 -101 -116 -106 -98 -110C-76 -116 -62 -108 -38 -114C-14 -121 6 -110 30 -118', null, 2.5, dark); });
  if (onBack) onBack();
  // blowhole
  E(c, 128, -109, 17, 5, lo, 3, .12); 
  // face
  const lx = m.look || 0;
  if (m.sleepy) {
    for (const x of [150, 218]) { c.beginPath(); c.arc(x, -34, 13, .25, 2.9); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    E(c, 190, 4, 7, 6 + sin(t * 2) * 2, '#a83a5c', 3.5);
  } else if (m.happy > .25) {
    for (const x of [150, 218]) { c.beginPath(); c.arc(x, -26, 14, Math.PI + .25, TAU - .25); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    S(c, 'M158 -6C172 -1 206 -3 219 -10C220 18 206 30 190 30C172 30 160 16 158 -6Z', '#a83a5c', 4); S(c, 'M170 19C178 10 202 8 210 15C206 26 198 29 190 29C182 29 174 26 170 19Z', '#ff8fa8', 0);
  } else {
    for (const x of [150, 218]) {
      if (m.blink) { c.beginPath(); c.arc(x, -38, 12, .25, 2.9); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
      else { E(c, x + lx, -32, 11.5, 15, INK, 0); E(c, x + 4 + lx, -38, 4.6, 5.4, '#fff', 0); E(c, x - 4 + lx, -25, 2.4, 2.6, 'rgba(255,255,255,.8)', 0); }
    }
    c.beginPath(); c.moveTo(160, -2); c.quadraticCurveTo(188, 24, 218, -6); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
  }
  E(c, 128, -8, 14, 8, 'rgba(255,110,150,.5)', 0); E(c, 237, -12, 7, 8, 'rgba(255,110,150,.5)', 0);
  if (m.hat && m.hat !== 'none') at(c, 184, -96, .28, 1, 1, () => HAT_ART[m.hat](c));
  c.restore();
}
export const HAT_ART = {
  sailor(c) { S(c, 'M-26 -8C-34 -34 34 -34 26 -8Z', '#fff', 3.5); S(c, 'M-28 -12L28 -12L26 4L-26 4Z', '#2f7ff0', 3.5); star(c, 0, -4, 7, '#ffcf4a'); },
  party(c) { S(c, 'M-22 4L2 -56L24 4C12 10 -10 10 -22 4Z', '#9b6bff', 3.5); S(c, 'M-16 -10L16 -18M-9 -28L9 -34', null, 5, '#ffcf4a'); E(c, 2, -58, 8, 8, '#ff7bac'); },
  flower(c) { S(c, 'M-32 2C-10 12 10 12 32 2', null, 7, '#2fa866'); [[-28, 0, '#ff7bac'], [0, 7, '#ffcf4a'], [28, 0, '#9b6bff'], [-14, 5, '#fff'], [14, 5, '#ff7b54']].forEach(([x, y, f]) => { for (let i = 0; i < 5; i++) E(c, x + Math.cos(i * TAU / 5) * 6, y - 3 + sin(i * TAU / 5) * 6, 5, 5, f, 2); E(c, x, y - 3, 3.5, 3.5, '#fff3a8', 1.5); }); },
  pirate(c) { S(c, 'M-44 2C-40 -22 -22 -18 -14 -30C-4 -42 10 -42 18 -30C26 -18 42 -22 46 2C20 -8 -20 -8 -44 2Z', '#3a3550', 3.5); E(c, 1, -20, 7, 6.5, '#fff', 0); E(c, -1.5, -20, 1.8, 2, INK, 0); E(c, 4, -20, 1.8, 2, INK, 0); S(c, 'M-10 -9L12 -13M-10 -13L12 -9', null, 3.5, '#fff'); },
  crown(c) { S(c, 'M-28 4L-32 -30L-14 -14L0 -38L14 -14L32 -30L28 4C10 10 -10 10 -28 4Z', '#ffcf4a', 3.5); E(c, 0, -6, 5, 5, '#ff5d73', 2.5); E(c, -16, -5, 3.5, 3.5, '#4cc8ff', 2); E(c, 16, -5, 3.5, 3.5, '#4cc8ff', 2); for (const [x, y] of [[-32, -31], [0, -39], [32, -31]]) pearl(c, x, y, 5); },
};
