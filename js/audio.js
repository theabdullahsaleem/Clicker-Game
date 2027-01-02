// All sound is synthesised, so there is nothing to download.
let ctx, master, sfxBus, musicBus, timer, next = 0, step = 0, sfxOn = true, musicOn = true, forced = false, ad = false, noiseBuf;
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = ctx.createGain(); master.connect(comp);
    sfxBus = ctx.createGain(); musicBus = ctx.createGain(); sfxBus.connect(master); musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply(); timer = setInterval(schedule, 90);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function apply() { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(forced || ad || document.hidden ? 0 : .8, t, .03); sfxBus.gain.setTargetAtTime(sfxOn ? .9 : 0, t, .03); musicBus.gain.setTargetAtTime(musicOn ? .3 : 0, t, .1); }
export function setAudio(o) { if ('sfx' in o) sfxOn = o.sfx; if ('music' in o) musicOn = o.music; if ('forced' in o) forced = o.forced; if ('ad' in o) ad = o.ad; apply(); }
export const isForcedMute = () => forced;
document.addEventListener('visibilitychange', apply);

function tone(bus, f, t, dur, vol, type = 'sine', to) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02);
}
function marimba(bus, m, t, vol) { tone(bus, hz(m), t, .45, vol); tone(bus, hz(m) * 3.98, t, .09, vol * .35); }
function noise(t, dur, vol, from, to) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(sfxBus); s.start(t); s.stop(t + dur); }

const PENTA = [72, 74, 76, 79, 81, 84]; let last = 0;
const FX = {
  tickle(t) { if (t - last < .035) return; last = t; const f = hz(PENTA[Math.random() * 6 | 0]); tone(sfxBus, f * .6, t, .1, .3, 'sine', f * 1.25); },
  buy(t) { marimba(sfxBus, 72, t, .32); marimba(sfxBus, 79, t + .07, .32); },
  upgrade(t) { [72, 76, 79, 84].forEach((m, i) => marimba(sfxBus, m, t + i * .06, .3)); },
  no(t) { tone(sfxBus, 190, t, .14, .22, 'triangle', 130); },
  tab(t) { tone(sfxBus, 620, t, .05, .14, 'sine', 780); },
  goal(t) { [67, 72, 76, 79, 84].forEach((m, i) => marimba(sfxBus, m, t + i * .08, .3)); tone(sfxBus, hz(91), t + .4, .5, .1); },
  crit(t) { [76, 81, 84, 88].forEach((m, i) => tone(sfxBus, hz(m), t + i * .045, .2, .2, 'triangle')); },
  hit(t) { tone(sfxBus, 170, t, .13, .4, 'triangle', 70); noise(t, .1, .25, 900, 300); },
  warn(t) { [57, 57, 64].forEach((m, i) => tone(sfxBus, hz(m), t + i * .16, .2, .2, 'sawtooth')); },
  win(t) { [67, 72, 76, 79, 76, 84].forEach((m, i) => marimba(sfxBus, m, t + i * .09, .32)); noise(t, .7, .3, 1200, 200); },
  power(t) { noise(t, .6, .25, 400, 3000); [72, 79, 84].forEach((m, i) => marimba(sfxBus, m, t + i * .06, .3)); },
  song(t) { song(t); song(t + .7); song(t + 1.4); },
  fish(t) { [84, 88, 91, 96].forEach((m, i) => tone(sfxBus, hz(m), t + i * .05, .35, .17, 'triangle')); },
  splash(t) { noise(t, 1.1, .5, 300, 2600); [60, 67, 72, 76, 79].forEach((m, i) => marimba(sfxBus, m, t + i * .07, .28)); song(t); },
  dive(t) { noise(t, 2.2, .55, 1800, 160); song(t + .1); song(t + 1.5); },
};
function song(t) { const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 6; vg.gain.value = 9; v.connect(vg).connect(o.frequency); o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(620, t + .35); o.frequency.exponentialRampToValueAtTime(330, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .12); g.gain.linearRampToValueAtTime(0, t + .95); o.connect(g).connect(sfxBus); o.start(t); v.start(t); o.stop(t + 1); v.stop(t + 1); }
export function play(name) { if (!ctx || ctx.state !== 'running' || !sfxOn || forced || ad || document.hidden) return; FX[name](ctx.currentTime); }

// A gentle island tune: 16 bars, chosen from a few phrases so it does not grate.
const CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55], [40, 43, 47], [41, 45, 48], [43, 47, 50]];
const MEL = [[76, 0, 79, 0, 76, 74, 72, 0], [72, 0, 76, 0, 74, 0, 69, 0], [69, 72, 0, 77, 0, 76, 72, 0], [74, 0, 71, 0, 74, 79, 0, 0], [79, 0, 84, 0, 79, 76, 0, 72], [76, 0, 71, 0, 67, 0, 71, 0], [72, 0, 69, 72, 77, 0, 76, 0], [74, 0, 79, 0, 74, 0, 0, 0]];
function schedule() {
  if (!ctx || ctx.state !== 'running' || document.hidden) return;
  if (next < ctx.currentTime) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .3) {
    if (musicOn && !forced) {
      const bar = Math.floor(step / 8), i = step % 8, ch = CH[bar % 8], rest = bar % 24 >= 16;
      if (i % 4 === 0) tone(musicBus, hz(ch[0] - 0), next, .7, .42, 'triangle');
      if (i % 2 === 1) for (const m of ch.slice(1)) marimba(musicBus, m + 12, next, .15);
      const m = MEL[bar % 8][i]; if (m && !rest) marimba(musicBus, m, next, .32); if (rest && i % 3 === 0) marimba(musicBus, ch[(step >> 1) % 3] + 24, next, .16);
    }
    step++; next += .235;
  }
}
