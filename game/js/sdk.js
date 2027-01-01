// CrazyGames SDK wrapper. The game runs identically when the SDK is missing.
const URL_ = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
let sdk = null, playing = false;
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const load = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = URL_; s.onload = ok; s.onerror = no; document.head.append(s); });
const safe = fn => { if (!sdk) return; try { return fn(sdk); } catch (e) { console.warn('SDK call failed:', e && e.message || e); } };

export async function initSdk() {
  const q = new URLSearchParams(location.search), h = location.hostname;
  if (q.has('nosdk') || h.endsWith('.github.io')) return; // the SDK only works on CrazyGames
  const onCrazy = /(^|\.)crazygames\./.test(h) || h === 'localhost' || h === '127.0.0.1' || q.has('useLocalSdk');
  try {
    await wait((async () => { await load(); await window.CrazyGames.SDK.init(); })(), onCrazy ? 8000 : 3000);
    const s = window.CrazyGames.SDK;
    if (s.environment === 'crazygames' || s.environment === 'local') sdk = s;
  } catch { sdk = null; }
  safe(s => s.game.loadingStart());
}
export const loadingStop = () => safe(s => s.game.loadingStop());
export function gameplay(on) { if (on === playing) return; playing = on; safe(s => on ? s.game.gameplayStart() : s.game.gameplayStop()); }
export const happytime = () => safe(s => s.game.happytime());
export function onMuteSetting(cb) { safe(s => { cb(!!s.game.settings.muteAudio); s.game.addSettingsChangeListener(v => cb(!!v.muteAudio)); }); }

const KEY = 'whaley-rich-save';
const local = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, v); return true; } catch { return false; } }, del() { try { localStorage.removeItem(KEY); } catch { /* storage blocked */ } } };
/** Every save we can find; the caller keeps the newest. */
export const readSaves = () => [safe(s => s.data.getItem(KEY)), local.get()].filter(Boolean);
export function writeSave(v) {
  // Once the cloud copy is written the browser copy is removed, so accounts never mix.
  if (sdk) { try { sdk.data.setItem(KEY, v); local.del(); return true; } catch { /* data module off: use browser storage */ } }
  return local.set(v);
}
export function clearSave() { safe(s => s.data.removeItem(KEY)); local.del(); }
