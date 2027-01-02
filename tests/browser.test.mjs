// Plays the real game in headless Edge/Chrome with real mouse and touch input.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import { launch } from '../tools/browser.mjs'; import { serve } from '../tools/serve.mjs';
let b, srv, url; const sleep = ms => new Promise(r => setTimeout(r, ms));
before(async () => { [srv, b] = await Promise.all([serve(), launch()]); url = `http://localhost:${srv.address().port}/?nosdk`; });
after(async () => { await b?.close(); srv?.closeAllConnections(); srv?.close(); });
const open = async (o, q = '') => { const p = await b.page(o); await p.goto(url + q); await p.until('!!window.__game'); return p; };
const mouse = async (p, x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await p.cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
const centre = (p, sel) => p.js(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
const FULL = `Object.assign(__game.s,{pearls:5e12,run:9e12,earned:9e12,dives:6,stars:900,starsTotal:900,bond:{lvl:12,xp:9},cool:{rain:170},workers:{crab:130,gull:125,palm:120,penguin:114,tug:113,mill:118,lighthouse:114,sub:109,balloon:109,castle:111}});__game.G.checkAwards(__game.s);`;

test('first minute: tickle, earn, hire, claim, save and reload', async () => {
  const p = await open({ width: 907, height: 510 }); await p.until(`!document.getElementById('hint').hidden`);
  for (let i = 0; i < 14; i++) await mouse(p, 300, 280);
  assert.equal(await p.js('__game.s.stats.clicks'), 14); await p.until(`document.getElementById('goal').classList.contains('ready')`);
  await mouse(p, ...await centre(p, '#goal')); assert.equal(await p.js('__game.s.goal'), 1); await p.until(`document.querySelector('.card.can')`);
  await mouse(p, ...await centre(p, '.card.can')); assert.equal(await p.js('__game.s.workers.crab'), 1);
  for (const type of ['keyDown', 'keyUp']) await p.cmd('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
  assert.equal(await p.js('__game.s.stats.clicks'), 15, 'Space tickles and does not re-press the last button'); assert.equal(await p.js('__game.s.workers.crab'), 1);
  await p.js('__game.save();delete window.__game'); await p.goto(url + '&r=1'); await p.until(`window.__game&&location.search.includes('r=1')`); assert.equal(await p.js('__game.s.workers.crab'), 1);
  assert.deepEqual(p.errors, []); await p.close();
});
test('touch play in portrait', async () => {
  const p = await open({ width: 390, height: 760, dpr: 2, mobile: true });
  for (let i = 0; i < 5; i++) { await p.cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 220 }] }); await p.cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  assert.equal(await p.js('__game.s.stats.clicks'), 5);
  // Hide gives the whale the whole screen, and any tab brings the list back.
  const h = () => p.js(`document.getElementById('stage').clientHeight`), open0 = await h(); await p.js(`document.getElementById('fold').click()`); await p.until(`document.getElementById('stage').clientHeight>${open0 + 200}&&__game.scene.h===document.getElementById('stage').clientHeight`);
  await p.js(`document.querySelectorAll('.tab')[1].click()`); await p.until(`document.getElementById('stage').clientHeight===${open0}`); assert.equal(await p.js('__game.ui.tab'), 'up'); assert.deepEqual(p.errors, []); await p.close();
});
test('holding keeps tickling, offline income, gift, dive and erase', async () => {
  const p = await open({ width: 1077, height: 606 });
  await p.cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: 300, y: 300, button: 'left', clickCount: 1 }); await p.until('__game.s.stats.clicks>=4'); await p.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 300, y: 300, button: 'left', clickCount: 1 });
  const n = await p.js('__game.s.stats.clicks'); await sleep(500); assert.equal(await p.js('__game.s.stats.clicks'), n);
  await p.js(`__game.s.stats.clicks=40;__game.ui.update();document.getElementById('btn-gift').click()`); assert.match(await p.js(`document.getElementById('sheet').textContent`), /Daily gift/); assert.equal(await p.js(`/Watch ad/.test(document.getElementById('sheet').textContent)`), false, 'no ad buttons while ads are off');
  await p.js(`document.querySelector('#sheet .big').click()`); assert.match(await p.js(`document.getElementById('sheet').textContent`), /Daily quests/);
  await p.js(`for(const k of ['clicks','splashes','fish','hired','upgrades'])__game.s.stats[k]+=1000;document.querySelector('#sheet .go').click();document.getElementById('btn-gift').click();for(let i=0;i<3;i++)document.querySelector('.quest button').click()`); assert.equal(await p.js('__game.s.stars'), 2); await p.js(`document.querySelector('#sheet .go').click()`);
  await p.js(`__game.s.run=1e10;__game.ui.open('dive');document.querySelector('.divebox .big').click()`); assert.match(await p.js(`document.getElementById('sheet').textContent`), /Peach Sunset/); await p.js(`document.querySelector('#sheet .go').click()`); await p.until('__game.s.dives===1'); assert.equal(await p.js('__game.s.sea'), 'sunset');
  // Pretend the last visit was an hour ago.
  await p.js(`__game.s.workers.crab=20;__game.save();(()=>{const k='whaley-rich-save',o=JSON.parse(localStorage[k]);o.t-=36e5;localStorage[k]=JSON.stringify(o);Storage.prototype.setItem=()=>{};})();delete window.__game`);
  await p.goto(url + '&r=2'); await p.until(`window.__game&&location.search.includes('r=2')`); assert.match(await p.js(`document.getElementById('sheet').textContent`), /Welcome back.*1h 0m/s);
  await p.js(`document.querySelector('#sheet .go').click();document.getElementById('btn-settings').click();document.querySelector('#sheet .plain').click();delete window.__game;document.querySelector('#sheet .warn').click()`);
  await p.until('window.__game'); assert.equal(await p.js('__game.s.dives'), 0); assert.deepEqual(p.errors, []); await p.close();
});
test('blocked storage and damaged saves still start', async () => {
  const p = await open({ width: 907, height: 510 }, '&capture'); await p.js(`localStorage['whaley-rich-save']='{broken';delete window.__game`); 
  await p.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `Storage.prototype.setItem=()=>{throw new Error('full')}` }); await p.goto(url + '&r=3&capture'); await p.until(`window.__game&&location.search.includes('r=3')`); await p.js('__game.save()'); assert.deepEqual(p.errors, []); await p.close();
});
const SIZES = [[907, 510], [1216, 684], [1077, 606], [821, 462], [1366, 768], [1920, 1080], [1536, 864], [1280, 720], [800, 450], [1080, 607], [844, 390], [390, 760], [360, 640], [768, 1024]];
test('layout: readable text and nothing cut off at every CrazyGames size', async () => {
  const check = async (p, [width, height]) => {
    const at = `${width}x${height}`; await p.cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await p.until(`innerWidth===${width}&&__game.scene.w===document.getElementById('stage').clientWidth`);
    for (const tab of ['crew', 'up', 'dive', 'album']) {
      const bad = await p.js(`(()=>{${FULL}__game.s.buffs={splash:5,rush:9};__game.ui.open('${tab}');__game.step(.11);const out=[];
        for(const e of document.querySelectorAll('#app *')){const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)continue;
          if(parseFloat(getComputedStyle(e).fontSize)<11.9)out.push('small: '+e.textContent);if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')out.push('overflow: '+e.textContent);if(r.right>innerWidth+1||r.left<-1)out.push('off screen: '+e.textContent)}
        const l=document.getElementById('list');if(l.scrollWidth>l.clientWidth)out.push('list scrolls sideways');const a=document.getElementById('hud').getBoundingClientRect(),c=document.getElementById('meter').getBoundingClientRect();if(a.bottom>c.top)out.push('hud overlaps meter');
        const pr=document.getElementById('count').getBoundingClientRect();for(const id of ['btn-settings','btn-gift','btn-bond','powers']){const g=document.getElementById(id).getBoundingClientRect();if(g.width&&g.left<pr.right&&g.right>pr.left&&g.top<pr.bottom)out.push(id+' overlaps count')}const sd=document.getElementById('side').getBoundingClientRect(),cr=document.getElementById('corner').getBoundingClientRect(),mt=document.getElementById('meter').getBoundingClientRect();if(sd.bottom>mt.top||cr.bottom>mt.top)out.push('side buttons reach the meter');return out})()`);
      assert.deepEqual(bad, [], `${at} ${tab}`);
    }
  };
  const p = await open({ width: 907, height: 510 }, '&capture'); for (const size of SIZES) await check(p, size);
  assert.deepEqual(p.errors, []); await p.close();
});
test('with the real SDK in local mode: saving and ads when switched on', async t => {
  const p = await b.page({ width: 907, height: 510 }), root = url.replace('?nosdk', ''); await p.goto(root + '?ads'); await p.until('!!window.__game', 20000);
  if (!await p.js('!!(window.CrazyGames&&CrazyGames.SDK.environment==="local")')) { await p.close(); return t.skip('the CrazyGames SDK could not be downloaded'); }
  // Record what the game does with each ad outcome.
  await p.js(`CrazyGames.SDK.ad.requestAd=(type,cb)=>{window.__ad=type;window.__cb=cb};__game.s.workers={gull:20};__game.s.stats.clicks=50;document.getElementById('btn-gift').click()`);
  const before = await p.js('__game.s.pearls'); await p.js(`[...document.querySelectorAll('#sheet .big')].at(-1).click()`); assert.equal(await p.js('__ad'), 'rewarded'); assert.equal(await p.js(`document.getElementById('ad-wait').hidden`), false);
  await p.js('__cb.adStarted()'); await sleep(300); assert.equal(await p.js('__game.s.pearls'), before, 'paused during the ad'); await p.js('__cb.adFinished()'); await p.until(`document.getElementById('ad-wait').hidden`); assert.ok(await p.js('__game.s.pearls') > before * 1.5, 'reward paid');
  await p.js(`__game.s.gift.day='';document.getElementById('btn-gift').click()`); const mid = await p.js('__game.s.pearls'); await p.js(`[...document.querySelectorAll('#sheet .big')].at(-1).click();__cb.adError({code:'adsDisabled'})`); await p.until(`document.getElementById('modal').hidden`); assert.ok(await p.js('__game.s.pearls') < mid * 1.5, 'no reward on error');
  await p.js(`__game.s.gift.day='';document.getElementById('btn-gift').click()`); assert.equal(await p.js(`/Watch ad/.test(document.getElementById('sheet').textContent)`), false, 'button disappears when ads are disabled');
  await p.js(`__game.save()`); assert.ok(await p.js(`!!CrazyGames.SDK.data.getItem('whaley-rich-save')&&!localStorage['whaley-rich-save']`), 'saved through the data module only'); await p.close();
});
test('a guest logging in never overwrites the account save', async t => {
  const p = await b.page({ width: 907, height: 510 });
  await p.goto(url.replace('?nosdk', '')); await p.until('!!window.__game', 20000);
  if (!await p.js('!!(window.CrazyGames&&CrazyGames.SDK.environment==="local")')) { await p.close(); return t.skip('the CrazyGames SDK could not be downloaded'); }
  assert.equal(await p.js('typeof CrazyGames.SDK.user.addAuthListener'), 'function');
  await p.js(`window.__old=1;CrazyGames.SDK.data.setItem('whaley-rich-save',JSON.stringify({...__game.s,dives:3,t:Date.now()}));__game.loggedIn();__game.s.stats.clicks=7;__game.save()`);
  assert.equal(await p.js(`JSON.parse(CrazyGames.SDK.data.getItem('whaley-rich-save')).dives`), 3);
  await p.until('window.__game&&!window.__old', 20000); assert.equal(await p.js('__game.s.dives'), 3, 'account progress is loaded after the refresh'); await p.close();
});
test('pirates can be tapped away and powers can be used', async () => {
  const p = await open({ width: 907, height: 510 }); await p.js(`Object.assign(__game.s,{workers:{gull:5},bond:{lvl:7,xp:0}});__game.scene.startPirate(5,30);__game.scene.ship.d=-1`); await p.until('__game.scene.ship.t>1.8');
  for (let i = 0; i < 5; i++) { const [x, y] = await p.js('(()=>{const s=__game.scene,q=s.shipPos();return [q[0]*s.k+s.x0,(q[1]-40)*s.k+s.y0]})()'); await mouse(p, x, y); }
  assert.equal(await p.js('__game.s.stats.pirates'), 1); assert.equal(await p.js('Object.keys(__game.s.treasures).length'), 1); await p.until('!__game.scene.ship');
  await p.until(`document.querySelectorAll('.power.ready').length===3`); for (const i of [1, 2, 3]) await mouse(p, ...await centre(p, `.power:nth-child(${i})`)); assert.equal(await p.js('__game.s.stats.powers'), 3);
  await p.js(`document.getElementById('btn-bond').click()`); assert.match(await p.js(`document.getElementById('sheet').textContent`), /Friendship level 7/); assert.deepEqual(p.errors, []); await p.close();
});
test('pirates and golden fish wait while a menu is open', async () => {
  const p = await open({ width: 907, height: 510 }); await p.js(`__game.scene.startPirate(5,30);__game.scene.spawnFish()`); await p.until('__game.scene.ship.t>.2');
  await p.js(`document.getElementById('btn-settings').click()`); const at = () => p.js('[__game.scene.ship.t,__game.scene.fish.t].join()'); await new Promise(r => setTimeout(r, 150));
  const a = await at(); await new Promise(r => setTimeout(r, 500)); assert.equal(await at(), a); assert.deepEqual(p.errors, []); await p.close();
});
