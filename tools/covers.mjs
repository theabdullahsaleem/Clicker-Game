// Renders the three store covers into marketing/
import { writeFileSync } from 'node:fs'; import { launch } from './browser.mjs'; import { serve } from './serve.mjs';
const srv = await serve(0, '.'), b = await launch(), p = await b.page({ width: 800, height: 600 });
await p.goto(`http://localhost:${srv.address().port}/tools/cover.html`); await p.until('window.ready');
for (const [n, file] of [['landscape', 'cover-landscape-1920x1080'], ['portrait', 'cover-portrait-800x1200'], ['square', 'cover-square-800x800']]) { await p.js(`render('${n}')`); writeFileSync(new URL(`../marketing/${file}.png`, import.meta.url), Buffer.from((await p.js(`document.getElementById('c').toDataURL('image/png')`)).split(',')[1], 'base64')); }
console.log('covers done', p.errors); await b.close(); srv.close();
