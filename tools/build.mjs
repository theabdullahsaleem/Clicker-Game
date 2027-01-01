// Packs game/ into dist/whaley-rich.zip (index.html at the root) and checks the CrazyGames limits.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), src = path.join(root, 'game');
const files = readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.')).map(f => path.join(f.parentPath, f.name)).sort();
const parts = [], central = []; let off = 0, raw = 0;
for (const f of files) {
  const name = Buffer.from(path.relative(src, f).split(path.sep).join('/')), data = readFileSync(f), z = zlib.deflateRawSync(data, { level: 9 }); raw += data.length;
  const h = Buffer.alloc(26); h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(0x21, 8); h.writeUInt32LE(zlib.crc32(data), 10); h.writeUInt32LE(z.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(name.length, 22);
  parts.push(Buffer.from('PK\x03\x04', 'latin1'), h, name, z);
  const c = Buffer.alloc(14); c.writeUInt32LE(off, 10); central.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, c, name); off += 30 + name.length + z.length;
}
const dir = Buffer.concat(central), end = Buffer.alloc(22); end.write('PK\x05\x06', 0, 'latin1'); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(off, 16);
mkdirSync(path.join(root, 'dist'), { recursive: true }); const zip = Buffer.concat([...parts, dir, end]); writeFileSync(path.join(root, 'dist', 'whaley-rich.zip'), zip);
const text = files.filter(f => /\.(html|css|js)$/.test(f)).map(f => readFileSync(f, 'utf8')).join('\n'), bad = [];
if (raw > 20e6) bad.push('over 20 MB'); if (files.length > 1500) bad.push('over 1500 files'); if (/requestFullscreen/.test(text)) bad.push('custom fullscreen is not allowed'); if (/(src|href)="\//.test(text)) bad.push('absolute path'); if (/<a\s/.test(text)) bad.push('link out of the game');
console.log(`dist/whaley-rich.zip  ${(zip.length / 1024).toFixed(0)} KB, ${files.length} files`); if (bad.length) { console.error('Problems: ' + bad.join(', ')); process.exit(1); } console.log('CrazyGames checks passed');
