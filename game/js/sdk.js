// CrazyGames SDK wrapper. The game runs identically when the SDK is missing.
import { ADS_ENABLED } from './data.js';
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

/** The CrazyGames name of a logged-in player, or '' for guests. */
export async function username() {
  try { const u = sdk && sdk.user.isUserAccountAvailable && await wait(sdk.user.getUser(), 2000); return u && /^[\w.]{1,30}$/.test(u.username) ? u.username : ''; } catch { return ''; }
}
/** Runs when a guest logs in while playing. */
export const onLogin = cb => safe(s => s.user.addAuthListener(cb));

let adsOff = false;
export const adsReady = () => !!sdk && !adsOff && (ADS_ENABLED || (sdk.environment === 'local' && new URLSearchParams(location.search).has('ads')));
/** Shows an ad. Resolves true only when it was watched to the end. */
export function showAd(type, onStart) {
  return new Promise(ok => {
    if (!adsReady()) return ok(false);
    let begun = false; const guard = setTimeout(() => { if (!begun) ok(false); }, 15000), end = v => { clearTimeout(guard); ok(v); };
    try { sdk.ad.requestAd(type, { adStarted: () => { begun = true; onStart(); }, adFinished: () => end(true), adError: e => { if (e && e.code === 'adsDisabled') adsOff = true; end(false); } }); } catch { end(false); }
  });
}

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
