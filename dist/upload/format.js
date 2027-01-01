const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) {
  if (!isFinite(n)) return '0';
  if (n < 1000) return n < 10 && n % 1 > 0.04 ? (Math.floor(n * 10 + 1e-6) / 10).toFixed(1) : String(Math.floor(n + 1e-6));
  const e = Math.floor(Math.log10(n) / 3 + 1e-12);
  if (e >= UNITS.length) { const p = Math.floor(Math.log10(n)); return (n / 10 ** p).toFixed(2) + 'e' + p; }
  const v = n / 1000 ** e;
  const d = v < 10 ? 100 : v < 100 ? 10 : 1;
  return (Math.floor(v * d + 1e-6) / d).toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + UNITS[e];
}
export function fmtTime(s) {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`;
}
