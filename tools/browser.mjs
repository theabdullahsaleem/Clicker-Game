// Minimal headless Edge/Chrome driver over the DevTools protocol. No dependencies.
import { spawn } from 'node:child_process'; import { existsSync, mkdtempSync, rmSync } from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const PATHS = [process.env.BROWSER_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export async function launch() {
  const exe = PATHS.find(p => p && existsSync(p)); if (!exe) throw new Error('Set BROWSER_PATH to a Chrome or Edge executable');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'whaley-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = await new Promise((ok, no) => { let b = ''; proc.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.on('exit', () => no(new Error('browser exited'))); setTimeout(() => no(new Error('browser start timeout')), 20000).unref(); });
  const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
  let id = 0; const wait = new Map(), subs = new Map();
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else subs.get(m.sessionId)?.(m.method, m.params); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); sock.send(JSON.stringify({ id, method, params, sessionId })); });
  return {
    async page({ width, height, dpr = 1, mobile = false }) {
      const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const cmd = (m, p) => send(m, p, sessionId), errors = [];
      subs.set(sessionId, (m, p) => { if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text); if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push('console: ' + p.args.map(a => a.value ?? a.description).join(' ')); if (m === 'Network.loadingFailed' && !p.canceled) errors.push('network: ' + p.errorText); });
      await Promise.all([cmd('Page.enable'), cmd('Runtime.enable'), cmd('Network.enable'), cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile }), cmd('Emulation.setTouchEmulationEnabled', { enabled: mobile })]);
      const js = async x => { const r = await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
      return { cmd, js, errors, async until(x, ms = 15000) { const t = Date.now(); while (!(await js(x).catch(() => 0))) { if (Date.now() - t > ms) throw new Error('timeout waiting for ' + x); await new Promise(r => setTimeout(r, 50)); } }, goto: url => cmd('Page.navigate', { url }), shot: async (o = {}) => Buffer.from((await cmd('Page.captureScreenshot', { format: 'png', ...o })).data, 'base64'), close: () => send('Target.closeTarget', { targetId }) };
    },
    async close() { const gone = new Promise(r => proc.once('exit', r)); send('Browser.close').catch(() => {}); const late = setTimeout(() => proc.kill(), 4000); await Promise.race([gone, new Promise(r => setTimeout(r, 5000))]); clearTimeout(late); sock.close(); proc.stderr.destroy(); proc.unref(); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temp folder, the OS will clean it */ } },
  };
}
