// Records the two store preview videos: node tools/video.mjs landscape|portrait [encode]
// Add "encode" to reuse the frames from the last recording.
// The game is stepped frame by frame, so the result is smooth on any computer.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { launch } from './browser.mjs'; import { serve } from './serve.mjs'; import { mp4 } from './mp4.mjs';
const kind = process.argv[2] === 'portrait' ? 'portrait' : 'landscape', FPS = 30;
const V = kind === 'portrait' ? { w: 540, h: 810, dpr: 2 } : { w: 1280, h: 720, dpr: 1.5 }, W = V.w * V.dpr, H = V.h * V.dpr;
const dir = fileURLToPath(new URL(`../.shots/${kind}/`, import.meta.url)); const reuse = process.argv[3] === 'encode'; if (!reuse) rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const srv = await serve(0, '.'), b = await launch(), base = `http://localhost:${srv.address().port}/`;
let n = 0; const keep = buf => writeFileSync(`${dir}${n++}.jpg`, buf);
// 1. opening frame is the static cover
const art = await b.page({ width: W, height: H }); await art.goto(base + 'tools/cover.html'); await art.until('window.ready'); await art.js(`render('${kind}')`);
if (reuse) n = readdirSync(dir).length; else {
const cover = Buffer.from((await art.js(`(()=>{const a=document.getElementById('c'),o=document.createElement('canvas');o.width=${W};o.height=${H};o.getContext('2d').drawImage(a,0,0,${W},${H});return o.toDataURL('image/jpeg',.95)})()`)).split(',')[1], 'base64'); for (let i = 0; i < 24; i++) keep(cover);
// 2. gameplay
const p = await b.page({ width: V.w, height: V.h, dpr: V.dpr }); await p.goto(base + 'game/?nosdk&capture'); await p.until('!!window.__game');
await p.js(`(()=>{const st=document.createElement('style');st.textContent='#toasts,#btn-gift{display:none!important}';document.head.append(st);const g=__game,S=g.s;let i=0;
  const tap=()=>{const c=g.scene;g.tickle(c.x0+(Math.random()-.3)*190*c.k,c.y0+(Math.random()-.7)*50*c.k)};const hire=(id,n)=>{S.pearls=Math.max(S.pearls,g.G.workerCost(S,id,n)*1.3);g.ui.update();const e=g.ui.refs[id];g.ui.act.hire(id,n);e&&e.b.scrollIntoView({block:'nearest'})};
  const sea=(id,hat)=>{S.sea=id;S.hat=hat;g.scene.flash=1};S.meter=.3;S.pearls=8;
  const at={20:()=>hire('crab',1),34:()=>hire('crab',4),50:()=>hire('gull',3),66:()=>hire('palm',4),80:()=>hire('penguin',3),94:()=>{S.meter=.999},
    140:()=>{hire('tug',4);S.upgrades.click0=S.upgrades.click1=S.upgrades.click2=S.upgrades.click3=1},156:()=>hire('mill',3),172:()=>hire('lighthouse',2),188:()=>hire('palm',10),198:()=>{S.buffs={};g.scene.startPirate(9,30);g.scene.ship.d=-1},
    276:()=>{S.buffs={};S.dives=1;sea('sunset','sailor');S.bond.lvl=6;hire('gull',18);hire('crab',20)},292:()=>hire('sub',3),308:()=>hire('balloon',9),318:()=>g.ui.act.power('party'),330:()=>{S.meter=.999},
    352:()=>{S.dives=4;sea('candy','party');hire('castle',1)},366:()=>g.ui.act.power('rain'),392:()=>{S.buffs={};S.dives=6;sea('night','crown');hire('castle',11);hire('mill',20)},404:()=>{S.meter=.999;S.buffs={}}};
  window.__frame=()=>{at[i]&&at[i]();if(i>=236&&i<276&&i%4===0){const q=g.scene.shipPos();if(q&&!g.scene.ship.gone)g.hitPirate(q)}if(i>8&&(i<232||i>276)&&i%(i<100?6:5)===0)tap();g.step(1/30);for(const a of document.getAnimations()){a.pause();a.currentTime=(a._t=(a._t||0)+1000/30)}i++}})()`);
for (let i = 0; i < 462; i++) { await p.js('__frame()'); keep(await p.shot({ format: 'jpeg', quality: 93, optimizeForSpeed: true })); }
console.log(kind, 'frames', n, p.errors); await p.close();
}
// 3. encode
const r = await art.js(`encode('${kind}',${n},${W},${H},${FPS})`), raw = x => Buffer.from(x, 'base64');
const file = mp4({ samples: r.samples.map(x => ({ key: x.key, data: raw(x.data) })), avcC: raw(r.avcC), width: W, height: H, fps: FPS });
writeFileSync(new URL(`../marketing/preview-${kind}-${W}x${H}.mp4`, import.meta.url), file);
// Play it back to prove the file is valid.
console.log(kind, await art.js(`new Promise((ok,no)=>{const v=document.createElement('video');v.muted=true;v.preload='auto';v.onerror=()=>no(new Error(v.error.message));v.onloadeddata=()=>{v.currentTime=10};v.onseeked=()=>ok(v.videoWidth+'x'+v.videoHeight+' '+v.duration.toFixed(1)+'s plays');v.src='../marketing/preview-${kind}-${W}x${H}.mp4'})`), (file.length / 1e6).toFixed(1) + ' MB'); await b.close(); srv.close();
