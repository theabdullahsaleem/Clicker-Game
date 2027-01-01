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

const house = roof => c => { S(c, 'M-15 0L-15 -20L15 -20L15 0Z', '#fff6e2'); S(c, 'M-20 -18L0 -37L20 -18Z', roof); S(c, 'M-4 0L-4 -11C-4 -15 5 -15 5 -11L5 0Z', '#8d5a34', 2.2); E(c, -9, -11, 2.8, 3.2, '#8fe0ff', 1.8); S(c, 'M9 -30L9 -39L14 -39L14 -25', '#c98a4b', 2.2); };
export const HOUSES = [house('#ff7b54'), house('#5b8cf5'), house('#9b6bff')];
export function pirate(c, t, part = direct(c)) {
  part('pirate', [-84, -124, 172, 156], c => {
    S(c, 'M-4 -14L-4 -116M38 -14L38 -92', null, 6, '#7a4a2a'); S(c, 'M-4 -116L22 -109L-4 -101Z', '#ff4d6d', 2.5);
    S(c, 'M-38 -98C-20 -92 14 -92 32 -98C38 -74 38 -54 30 -34C10 -42 -18 -42 -38 -34C-28 -56 -28 -78 -38 -98Z', '#3a3550'); S(c, 'M40 -82C52 -78 62 -78 70 -82C76 -64 74 -46 68 -32C58 -36 48 -36 38 -32C44 -48 44 -66 40 -82Z', '#4d466b');
    E(c, -3, -70, 13, 12, '#fff', 0); S(c, 'M-10 -61L4 -61L3 -53L-9 -53Z', '#fff', 0); E(c, -8, -70, 3.4, 4, INK, 0); E(c, 3, -70, 3.4, 4, INK, 0); S(c, 'M-20 -50L14 -42M-20 -42L14 -50', null, 4, '#fff');
    S(c, 'M-76 -36C-60 -34 -56 -18 -44 -16L50 -16C60 -18 62 -30 78 -32C76 4 58 24 34 26L-32 26C-58 24 -74 0 -76 -36Z', '#a8653a', 4); S(c, 'M-62 -4L66 -4M-50 10L54 10', null, 3, '#7a4a2a');
    for (const x of [-30, 0, 30]) { E(c, x, 2, 7, 7, '#3a3550', 2.5); E(c, x, 2, 3.4, 3.4, '#11162e', 0); } E(c, -74, -38, 6, 6, '#ffcf4a', 2.5);
  });
}
/** Twelve collectable treasures, drawn in a 64 unit box. */
export const TREASURE_ART = {
  conch: c => { S(c, 'M-26 12C-28 -12 -6 -28 12 -24C28 -20 30 0 18 10C8 18 -8 14 -8 4C-8 -4 2 -8 8 -2L-4 24C-14 26 -24 22 -26 12Z', '#ffb59a'); S(c, 'M-18 8C-16 -6 -2 -16 10 -14', null, 3, '#e2795c'); },
  bottle: c => { at(c, 0, 0, .5, 1, 1, () => { S(c, 'M-6 -28L6 -28L6 -14C14 -10 15 -4 15 2L15 26L-15 26L-15 2C-15 -4 -14 -10 -6 -14Z', '#a9ecd2'); S(c, 'M-8 -2L8 -2L8 18L-8 18Z', '#fff6d6', 2); S(c, 'M-7 -33L7 -33L6 -25L-6 -25Z', '#c98a4b', 2.5); }); },
  compass: c => { E(c, 0, 2, 26, 26, '#ffcf4a'); E(c, 0, 2, 19, 19, '#fff', 2.5); at(c, 0, 2, .6, 1, 1, () => { S(c, 'M0 -16L5 0L-5 0Z', '#ff4d6d', 2); S(c, 'M0 16L5 0L-5 0Z', '#3b8cf5', 2); }); },
  anchor: c => { S(c, 'M0 -18L0 24M-12 -8L12 -8M-24 6C-22 20 -10 26 0 26C10 26 22 20 24 6', null, 11); S(c, 'M0 -18L0 24M-12 -8L12 -8M-24 6C-22 20 -10 26 0 26C10 26 22 20 24 6', null, 5.5, '#b8c6dd'); E(c, 0, -24, 6, 6, null, 8); E(c, 0, -24, 6, 6, null, 3.5, 0, '#b8c6dd'); },
  ring: c => { E(c, 0, 10, 17, 17, null, 12); E(c, 0, 10, 17, 17, null, 6, 0, '#ffcf4a'); S(c, 'M-13 -18L-6 -27L6 -27L13 -18L0 -4Z', '#4cc8ff'); S(c, 'M-5 -18L0 -8L5 -18', null, 2, '#fff'); },
  goblet: c => { S(c, 'M-18 -26L18 -26C19 -4 10 4 4 6L4 18L14 22L14 28L-14 28L-14 22L-4 18L-4 6C-10 4 -19 -4 -18 -26Z', '#ffcf4a'); E(c, 0, -10, 5, 6, '#ff4d6d', 2.5); },
  coins: c => { for (const [x, y] of [[-10, 20], [12, 20], [0, 10], [-12, 0], [8, -2], [-2, -14]]) E(c, x, y, 15, 7, '#ffcf4a', 2.5); },
  mask: c => { S(c, 'M-20 -26C-8 -32 8 -32 20 -26C24 0 14 24 0 30C-14 24 -24 0 -20 -26Z', '#58d6a8'); E(c, -8, -6, 5, 6, INK, 0); E(c, 8, -6, 5, 6, INK, 0); S(c, 'M-9 12C-3 18 3 18 9 12M0 -24L0 2', null, 3); },
  trident: c => { const d = 'M0 30L0 -28M-15 -22C-16 -4 -8 0 0 0C8 0 16 -4 15 -22'; S(c, d, null, 11); S(c, d, null, 5.5, '#ffcf4a'); },
  music: c => { S(c, 'M-24 -4L24 -4L24 24L-24 24Z', '#c76bff'); S(c, 'M-24 -4L-18 -26L30 -26L24 -4Z', '#e0a8ff'); S(c, 'M-4 16L-4 4L8 2L8 14', null, 3, '#fff'); E(c, -7, 16, 3.6, 3, '#fff', 0); E(c, 5, 14, 3.6, 3, '#fff', 0); },
  globe: c => { S(c, 'M-18 18L18 18L22 29L-22 29Z', '#8d5a34'); E(c, 0, -4, 24, 24, '#33439c'); for (const [x, y, r] of [[-8, -12, 5], [9, -2, 4], [-4, 6, 3], [8, -16, 2.5]]) star(c, x, y, r, '#fff3a8', 0, .4); E(c, -11, -15, 4, 7, 'rgba(255,255,255,.5)', 0, .6); },
  egg: c => { S(c, 'M0 -30C16 -28 24 -6 22 8C20 22 10 29 0 29C-10 29 -20 22 -22 8C-24 -6 -16 -28 0 -30Z', '#7fe0ff'); S(c, 'M-21 4L-10 -4L0 5L10 -4L21 4', null, 3.5, '#fff'); E(c, -8, 16, 3, 3, '#ff8fc0', 0); E(c, 8, 17, 3, 3, '#ff8fc0', 0); E(c, 0, -16, 3.5, 3.5, '#ffcf4a', 0); },
};
export const ICON_ART = {
  bond: c => { S(c, 'M0 28C-42 2 -30 -30 -10 -26C-4 -25 0 -20 0 -16C0 -20 4 -25 10 -26C30 -30 42 2 0 28Z', '#ff5d92'); E(c, -13, -12, 4, 7, 'rgba(255,255,255,.6)', 0, .5); },
  party: c => { for (const [x, y, r] of [[-8, 4, 19], [16, -12, 12], [13, 18, 8]]) { E(c, x, y, r, r, '#bdeeff'); E(c, x - r * .35, y - r * .4, r * .25, r * .2, '#fff', 0); } },
  rain: c => { E(c, -12, -12, 14, 12, '#fff'); E(c, 11, -14, 16, 14, '#fff'); E(c, 0, -8, 24, 9, '#fff', 0); for (const [x, y] of [[-15, 12], [1, 20], [16, 10]]) pearl(c, x, y, 7); },
  song: c => { const d = 'M-10 18L-10 -18L18 -24L18 12'; S(c, d, null, 10); S(c, d, null, 4.5, '#c79bff'); E(c, -17, 19, 9, 7, '#c79bff', 3); E(c, 11, 13, 9, 7, '#c79bff', 3); },
  pirate: c => at(c, 0, 20, 0, .42, .42, () => pirate(c, 0)),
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
  else (ICON_ART[name] || TREASURE_ART[name])(c, t);
  c.restore();
}

/* ---------- the whale ---------- */
export const WHALE = {
  tropic: ['#62b8ff', '#2f7fe0', '#dff3ff'], sunset: ['#8fa2ff', '#5b62d6', '#ffe9ee'], arctic: ['#7fd0f5', '#3c8fd0', '#f2fbff'],
  candy: ['#ffa3d1', '#e566ac', '#fff0f8'], night: ['#8b7bf0', '#4d3fb8', '#e3deff'],
};
const PATCH = { tropic: ['#ffe2a0', '#6fd37a', '#48b567'], sunset: ['#ffd29a', '#a9cf5f', '#7fb04a'], arctic: ['#cfe8f5', '#ffffff', '#d5ecfa'], candy: ['#fff0c9', '#9df0d0', '#62d3ae'], night: ['#cdb7ff', '#57c9a8', '#369a8b'] };
const BODY = 'M-240 -74C-222 -44 -200 -46 -172 -72C-130 -109 -60 -127 30 -129C150 -131 246 -92 253 -8C258 62 214 112 110 119C10 125 -90 117 -150 76C-198 43 -240 -4 -262 -60Z';
const BELLY = 'M262 0C236 36 196 46 150 48C60 54 -60 52 -130 30C-170 18 -206 -2 -236 -34C-214 20 -180 56 -150 76C-90 117 10 125 110 119C214 112 258 62 262 0Z';
const FLUKES = 'M6 10C-4 2 -10 -2 -18 -2C-52 6 -84 -8 -94 -44C-60 -58 -26 -46 -10 -24C-10 -56 12 -84 50 -88C64 -54 48 -18 20 -4C14 0 12 4 6 10Z';
const FLIPPER = 'M34 -16C22 10 -12 48 -60 62C-76 66 -84 54 -75 42C-56 18 -44 -10 -16 -26C4 -36 40 -34 34 -16Z';
/** Height of the whale's back at x, used to stand things on it. */
export const backY = x => -134 + Math.pow((x - 40) / 180, 2) * 40;
/** Where pearls come out. */
export const HOLE = [146, -122];
/** How far the tail is pushed up or down at x. The front of the whale stays still. */
const tailBend = (x, t, happy) => { const q = Math.max(0, (-165 - x) / 85); return q * q * (sin(t * 1.9 + q * .9) * 13 + happy * sin(t * 15 - q) * 8); };
/** Move every point of a path up or down by off(x). Keeps curves smooth, unlike slicing a bitmap. */
const bendPath = (d, off) => new Path2D(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${(+y + off(+x)).toFixed(2)}`));
const TAIL_CUT = -150;

function bigEye(c, x, y, k, lx, ly) {
  E(c, x, y, 14.5 * k, 18.5 * k, '#fff', 3.5);
  c.save(); c.beginPath(); c.ellipse(x, y, 13 * k, 17 * k, 0, 0, 7); c.clip();
  const px = x + lx * 4 * k, py = y + 1 + ly * 5 * k; E(c, px, py, 11 * k, 14.5 * k, '#22305f', 0); E(c, px, py + 6 * k, 8 * k, 7 * k, '#3f66c4', 0);
  E(c, px + 3.6 * k, py - 6 * k, 4.6 * k, 5.4 * k, '#fff', 0); E(c, px - 4 * k, py + 5.5 * k, 2.4 * k, 2.6 * k, 'rgba(255,255,255,.9)', 0); c.restore();
}
const line = (c, w, fn, color = INK) => { c.beginPath(); fn(); c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.stroke(); };

/** m: { t, squash, tilt, happy 0..1, mood, blink, sea, hat, look: [x, y], part, warp } */
export function whale(c, m, onBack) {
  const part = m.part || direct(c), [hi, lo, belly] = WHALE[m.sea], t = m.t, happy = m.happy, laugh = Math.abs(sin(t * 11)) * happy, mood = m.mood || 'calm', breathe = sin(t * 1.3) * .012;
  c.save(); c.rotate(m.tilt || 0); c.scale(1 + m.squash * .06 - breathe * .5, 1 - m.squash * .1 + breathe);
  const skin = (c, off) => {
    const body = off ? bendPath(BODY, off) : path(BODY), under = off ? bendPath(BELLY, off) : path(BELLY), dy = off ? off(-250) : 0, turn = off ? -Math.atan((off(-250) - off(-215)) / 35) : 0;
    const g = c.createLinearGradient(0, -130, 0, 120); g.addColorStop(0, hi); g.addColorStop(.75, lo); g.addColorStop(1, lo);
    // far flipper, flukes, body
    at(c, 196, 92, -.9, .62, .62, () => S(c, FLIPPER, lo, 6));
    // One outline around tail and body together, then the fills on top, so no seam shows at the join.
    const tailG = c.createLinearGradient(0, -66, 0, 184); tailG.addColorStop(0, hi); tailG.addColorStop(.75, lo); tailG.addColorStop(1, lo);
    at(c, -250, -64 + dy, -.12 + turn, 1, 1, () => S(c, FLUKES, null, 8.5));
    c.lineWidth = 8.5; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(body);
    at(c, -250, -64 + dy, -.12 + turn, 1, 1, () => { S(c, FLUKES, tailG, 0); S(c, 'M-76 -38C-54 -36 -34 -28 -20 -14M40 -74C34 -52 20 -32 4 -18', null, 4, 'rgba(255,255,255,.28)'); });
    c.fillStyle = g; c.fill(body); c.save(); c.clip(body);
    // soft light from above
    const top = c.createRadialGradient(90, -150, 10, 90, -150, 230); top.addColorStop(0, 'rgba(255,255,255,.42)'); top.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = top; c.fillRect(-270, -140, 540, 280);
    c.fillStyle = belly; c.fill(under);
    c.globalAlpha = .3; S(c, 'M244 40C190 78 60 86 -96 62M226 66C168 98 50 104 -84 84M196 90C140 112 40 116 -50 104', null, 4, lo); c.globalAlpha = 1;
    const sh = c.createLinearGradient(0, 40, 0, 124); sh.addColorStop(0, 'rgba(20,40,110,0)'); sh.addColorStop(1, 'rgba(20,40,110,.28)'); c.fillStyle = sh; c.fillRect(-270, 30, 540, 100);
    // speckles that get smaller towards the face
    for (const [x, y, r] of [[-176, -38, 7], [-150, -52, 11], [-146, -24, 6], [-118, -44, 7], [-96, -66, 10], [-84, -36, 5], [-54, -58, 6], [-20, -74, 7], [20, -66, 4]]) E(c, x, y, r, r * .78, 'rgba(255,255,255,.26)', 0, -.3);
    c.restore();
    S(c, 'M230 -52C212 -82 190 -96 168 -103', null, 6, 'rgba(255,255,255,.5)');
  };
  const box = [-352, -164, 620, 300];
  if (m.front) {
    // The tail is redrawn every frame; the rest of the body comes from a cached bitmap.
    c.save(); c.beginPath(); c.rect(-380, -220, 380 + TAIL_CUT + 1, 400); c.clip(); skin(c, x => tailBend(x, t, happy)); c.restore(); m.front('skin', box, skin, TAIL_CUT);
  } else part('skin', box, c => skin(c));
  // town patch
  part('patch', [-150, -148, 272, 78], c => {
    const [sand, grass, dark] = PATCH[m.sea];
    S(c, 'M-142 -84C-120 -112 -70 -128 0 -136C60 -141 100 -137 114 -124C106 -109 82 -116 66 -108C44 -97 22 -112 0 -104C-24 -95 -42 -108 -64 -97C-84 -87 -98 -96 -112 -86C-124 -78 -136 -76 -142 -84Z', sand, 3.5);
    S(c, 'M-130 -95C-104 -117 -60 -130 0 -136C56 -140 92 -137 102 -128C86 -121 68 -126 50 -120C26 -111 6 -124 -16 -117C-40 -109 -56 -119 -78 -109C-96 -101 -112 -96 -130 -95Z', grass, 0);
    S(c, 'M-116 -98C-98 -102 -90 -110 -74 -113C-54 -118 -40 -112 -16 -121C6 -128 26 -116 50 -124', null, 2.5, dark);
  });
  if (onBack) onBack();
  E(c, HOLE[0], HOLE[1], 17, 5.5, lo, 3.5, .13);
  // near flipper flaps when laughing
  c.save(); c.translate(66, 58); c.rotate(sin(t * 1.7) * .13 + happy * sin(t * 15) * .3); part('flipper', [-90, -40, 132, 112], c => { const g = c.createLinearGradient(0, -30, -40, 60); g.addColorStop(0, hi); g.addColorStop(1, lo); S(c, FLIPPER, g, 4.5); S(c, 'M10 -18C-8 -8 -26 14 -42 30', null, 4, 'rgba(255,255,255,.3)'); }); c.restore();

  // face
  const ex = 136, fx = 213, ey = -24, [lx, ly] = m.look || [0, 0];
  const closed = up => { for (const [x, k] of [[ex, 1], [fx, .92]]) line(c, 6, () => up ? c.arc(x, ey + 8, 14 * k, Math.PI + .2, TAU - .2) : c.arc(x, ey - 4, 13 * k, .25, 2.9)); };
  if (mood === 'sleep') { closed(false); E(c, 180, 18, 8 + sin(t * 1.3) * 2, 7 + sin(t * 1.3) * 3, '#a83a5c', 4); }
  else if (happy > .3) {
    if (mood === 'party') for (const [x, k] of [[ex, 1], [fx, .92]]) star(c, x, ey, 17 * k, '#ffd84d', sin(t * 6) * .25, 3); else closed(true);
    const o = 12 + laugh * 16; c.save(); c.translate(178, 10); c.rotate(-.05);
    const mouth = () => { c.beginPath(); c.moveTo(-29, -6); c.quadraticCurveTo(0, 2, 29, -7); c.bezierCurveTo(30, o, 16, o + 15, 0, o + 15); c.bezierCurveTo(-17, o + 15, -29, o, -29, -6); c.closePath(); };
    mouth(); c.fillStyle = '#9c2f54'; c.fill(); c.save(); c.clip(); E(c, 2, o + 14, 21, 13, '#ff8fa8', 0); S(c, 'M-20 -10L20 -10L18 3L-18 3Z', '#fff', 0); c.restore(); mouth(); c.lineWidth = 4.5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.restore();
    if (happy > .8) for (const d of [-1, 1]) { const q = (t * 1.6 + (d > 0 ? .5 : 0)) % 1, x = d > 0 ? fx + 22 : ex - 24; c.globalAlpha = 1 - q; E(c, x + d * q * 16, ey - 4 + q * q * 34, 3.5, 5, '#c9f1ff', 2); c.globalAlpha = 1; }
  } else {
    if (m.blink) closed(false); else { bigEye(c, ex, ey, 1, lx, ly); bigEye(c, fx, ey, .92, lx, ly); }
    if (mood === 'wow') { line(c, 4.5, () => { c.moveTo(ex - 13, ey - 31); c.quadraticCurveTo(ex, ey - 39, ex + 11, ey - 33); c.moveTo(fx - 9, ey - 33); c.quadraticCurveTo(fx + 2, ey - 38, fx + 13, ey - 30); }); E(c, 178, 16, 9, 11, '#9c2f54', 4.5); }
    else { line(c, 5, () => { c.moveTo(150, 8); c.quadraticCurveTo(178, 32, 206, 5); }); line(c, 4, () => { c.moveTo(146, 9); c.quadraticCurveTo(149, 4, 154, 5); c.moveTo(202, 2); c.quadraticCurveTo(208, 1, 209, 7); }); }
  }
  E(c, 112, 6, 15, 9, 'rgba(255,105,150,.5)', 0); E(c, 236, 3, 9, 8, 'rgba(255,105,150,.5)', 0);
  if (m.hat && m.hat !== 'none') at(c, 200, -88, .42, 1.02, 1.02, () => HAT_ART[m.hat](c));
  c.restore();
}
export const HAT_ART = {
  sailor(c) { S(c, 'M-26 -8C-34 -34 34 -34 26 -8Z', '#fff', 3.5); S(c, 'M-28 -12L28 -12L26 4L-26 4Z', '#2f7ff0', 3.5); star(c, 0, -4, 7, '#ffcf4a'); },
  party(c) { S(c, 'M-22 4L2 -56L24 4C12 10 -10 10 -22 4Z', '#9b6bff', 3.5); S(c, 'M-16 -10L16 -18M-9 -28L9 -34', null, 5, '#ffcf4a'); E(c, 2, -58, 8, 8, '#ff7bac'); },
  flower(c) { S(c, 'M-32 2C-10 12 10 12 32 2', null, 7, '#2fa866'); [[-28, 0, '#ff7bac'], [0, 7, '#ffcf4a'], [28, 0, '#9b6bff'], [-14, 5, '#fff'], [14, 5, '#ff7b54']].forEach(([x, y, f]) => { for (let i = 0; i < 5; i++) E(c, x + Math.cos(i * TAU / 5) * 6, y - 3 + sin(i * TAU / 5) * 6, 5, 5, f, 2); E(c, x, y - 3, 3.5, 3.5, '#fff3a8', 1.5); }); },
  pirate(c) { S(c, 'M-44 2C-40 -22 -22 -18 -14 -30C-4 -42 10 -42 18 -30C26 -18 42 -22 46 2C20 -8 -20 -8 -44 2Z', '#3a3550', 3.5); E(c, 1, -20, 7, 6.5, '#fff', 0); E(c, -1.5, -20, 1.8, 2, INK, 0); E(c, 4, -20, 1.8, 2, INK, 0); S(c, 'M-10 -9L12 -13M-10 -13L12 -9', null, 3.5, '#fff'); },
  crown(c) { S(c, 'M-28 4L-32 -30L-14 -14L0 -38L14 -14L32 -30L28 4C10 10 -10 10 -28 4Z', '#ffcf4a', 3.5); E(c, 0, -6, 5, 5, '#ff5d73', 2.5); E(c, -16, -5, 3.5, 3.5, '#4cc8ff', 2); E(c, 16, -5, 3.5, 3.5, '#4cc8ff', 2); for (const [x, y] of [[-32, -31], [0, -39], [32, -31]]) pearl(c, x, y, 5); },
};
