// Tiny static server for local play: npm start
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.mp4': 'video/mp4' };
export function serve(port = 0, dir = 'game') {
  const base = path.join(ROOT, dir);
  const srv = http.createServer(async (q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(base, u.endsWith('/') ? u + 'index.html' : u);
    if (f !== base && !f.startsWith(base + path.sep)) { r.writeHead(403).end(); return; }
    try { const b = await readFile(f); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end('Not found'); }
  });
  return new Promise(ok => srv.listen(port, '127.0.0.1', () => ok(srv)));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const p = Number(process.env.PORT) || 8080; await serve(p); console.log(`Whaley Rich is running at http://localhost:${p}`); }
