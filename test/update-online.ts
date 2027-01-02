// A real update from the internet: installs an older version, waits until it finds the new one on GitHub and clicks "Restart".
// node test/update-online.ts <installer of the older one> <installed OpenBlips.exe> <expected version> <screenshots folder>
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process'; import type { Answer, Target } from './types.ts';
const [oldPath, exe, fresh, where] = process.argv.slice(2) as [string, string, string, string], sleep = (ms: number) => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), log = (...t: unknown[]) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s]`, ...t);
const version = () => { try { return execFileSync('powershell.exe', ['-NoProfile', '-Command', `(Get-Item '${exe}').VersionInfo.ProductVersion`]).toString().trim(); } catch { return 'missing'; } }, works = () => execFileSync('tasklist.exe', ['/FI', 'IMAGENAME eq OpenBlips.exe', '/NH']).toString().includes('OpenBlips.exe');
if (works()) { console.log('OpenBlips is already running. Close it and run the test again.'); process.exit(1); }
fs.mkdirSync(where, { recursive: true }); execFileSync(oldPath, ['/S']); log('installed', version());
spawn(exe, ['--remote-debugging-port=9334'], { stdio: 'ignore', detached: true }).unref();
let target: Target | undefined; for (let i = 0; i < 80 && !target; i++) { await sleep(250); try { target = (await (await fetch('http://127.0.0.1:9334/json')).json() as Target[]).find(x => x.url.includes('window/dist/index.html')); } catch {} }
if (!target) { log('ERROR the window did not open'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const cz = new Map<number, (a: Answer) => void>(); ws.onmessage = e => { const m: Answer = JSON.parse(e.data); cz.get(m.id)?.(m); cz.delete(m.id); };
const cdp = (method: string, params = {}) => new Promise<Answer>(r => { cz.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), js = async (k: string) => (await cdp('Runtime.evaluate', { expression: k, returnByValue: true, awaitPromise: true })).result.result.value;
for (let i = 0; i < 40 && !(await js(`!!document.getElementById('showSettings')`)); i++) await sleep(250); await js(`document.getElementById('showSettings').click()`); await sleep(700); await js(`document.querySelector('#settingsNav [data-section=o]')?.click()`); await sleep(400); log('in settings:', await js(`document.querySelector('#settings').innerText.match(/\\S+ [\\d.]+$/m)?.[0]`));
let exists = false; for (let i = 0; i < 480 && !exists; i++) { await sleep(500); exists = await js(`!!document.getElementById('update')`) as boolean; }
log('message about the new version:', exists, exists ? JSON.stringify(await js(`document.getElementById('update').innerText`)) : ''); if (!exists) process.exit(1);
const o = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }), sleep(4000)]) as Answer | undefined; if (o?.result) fs.writeFileSync(path.join(where, 'message.png'), Buffer.from(o.result.data, 'base64'));
js(`document.querySelector('#update button').click()`).catch(() => {});
const ok = () => version().startsWith(fresh); for (let i = 0; i < 90 && !ok(); i++) await sleep(1000); await sleep(6000);
log('after the update:', version(), 'started again:', works(), ok() && works() ? 'END OK' : 'ERROR'); process.exit(ok() && works() ? 0 : 1);
