// Prawdziwa aktualizacja z internetu: instaluje starszą wersję, czeka aż znajdzie nową na GitHubie i klika „Uruchom ponownie”.
// node test/update-online.mjs <instalator starszej> <zainstalowany OpenBlips.exe> <oczekiwana wersja> <folder zrzutów>
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
const [stary, exe, nowa, gdzie] = process.argv.slice(2), spij = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), log = (...t) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s]`, ...t);
const wersja = () => { try { return execFileSync('powershell.exe', ['-NoProfile', '-Command', `(Get-Item '${exe}').VersionInfo.ProductVersion`]).toString().trim(); } catch { return 'brak'; } }, dziala = () => execFileSync('tasklist.exe', ['/FI', 'IMAGENAME eq OpenBlips.exe', '/NH']).toString().includes('OpenBlips.exe');
if (dziala()) { console.log('OpenBlips już działa. Zamknij go i uruchom test jeszcze raz.'); process.exit(1); }
fs.mkdirSync(gdzie, { recursive: true }); execFileSync(stary, ['/S']); log('zainstalowana', wersja());
spawn(exe, ['--remote-debugging-port=9334'], { stdio: 'ignore', detached: true }).unref();
let cel; for (let i = 0; i < 80 && !cel; i++) { await spij(250); try { cel = (await (await fetch('http://127.0.0.1:9334/json')).json()).find(x => x.url.includes('window/dist/index.html')); } catch {} }
if (!cel) { log('BŁĄD okno się nie otworzyło'); process.exit(1); }
const ws = new WebSocket(cel.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const cz = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); cz.get(m.id)?.(m); cz.delete(m.id); };
const cdp = (method, params = {}) => new Promise(r => { cz.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), js = async k => (await cdp('Runtime.evaluate', { expression: k, returnByValue: true, awaitPromise: true })).result.result.value;
for (let i = 0; i < 40 && !(await js(`!!document.getElementById('pokazUstawienia')`)); i++) await spij(250); await js(`document.getElementById('pokazUstawienia').click()`); await spij(700); await js(`document.querySelector('#ustawienia [data-dzial=o]')?.click()`); await spij(400); log('w ustawieniach:', await js(`document.querySelector('#ustawienia').innerText.match(/\\S+ [\\d.]+$/m)?.[0]`));
let jest = false; for (let i = 0; i < 480 && !jest; i++) { await spij(500); jest = await js(`!!document.getElementById('aktualizacja')`); }
log('komunikat o nowej wersji:', jest, jest ? JSON.stringify(await js(`document.getElementById('aktualizacja').innerText`)) : ''); if (!jest) process.exit(1);
const o = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }), spij(4000)]); if (o?.result) fs.writeFileSync(path.join(gdzie, 'komunikat.png'), Buffer.from(o.result.data, 'base64'));
js(`document.querySelector('#aktualizacja button').click()`).catch(() => {});
const ok = () => wersja().startsWith(nowa); for (let i = 0; i < 90 && !ok(); i++) await spij(1000); await spij(6000);
log('po aktualizacji:', wersja(), 'uruchomiona ponownie:', dziala(), ok() && dziala() ? 'KONIEC OK' : 'BŁĄD'); process.exit(ok() && dziala() ? 0 : 1);
