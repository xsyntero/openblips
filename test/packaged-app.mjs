// Steruje spakowaną aplikacją z zewnątrz: node test/packaged-app.mjs <OpenBlips.exe> <folder zrzutów> [--buduj] [argumenty aplikacji]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [exe, gdzie, ...reszta] = process.argv.slice(2), buduj = reszta.includes('--buduj'), port = 9333; fs.mkdirSync(gdzie, { recursive: true });
const p = spawn(exe, [`--remote-debugging-port=${port}`, '--ukryte', ...reszta.filter(x => x !== '--buduj')], { stdio: 'ignore' }), spij = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now();
let cel; for (let i = 0; i < 60 && !cel; i++) { await spij(250); try { cel = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.url.endsWith('window/dist/index.html') || x.url.includes('window/dist/index.html?')); } catch {} }
if (!cel) { console.log('Okno się nie otworzyło, kod', p.exitCode); p.kill(); process.exit(1); }
const ws = new WebSocket(cel.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const cz = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); cz.get(m.id)?.(m); cz.delete(m.id); };
const cdp = (method, params = {}) => new Promise(r => { cz.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), js = async k => { const r = (await cdp('Runtime.evaluate', { expression: k, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
// Ukryte okno czasem nic nie rysuje, wtedy zrzutu nie będzie.
const zrzut = async x => { const o = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }), spij(3000)]); if (o?.result) fs.writeFileSync(path.join(gdzie, `${x}.png`), Buffer.from(o.result.data, 'base64')); }, czekaj = async (w, ms = 90000) => { const k = Date.now() + ms; while (!(await js(`!!(${w})`))) { if (Date.now() > k) { await zrzut('CZAS'); throw new Error(`Czas minął: ${w}`); } await spij(300); } };
const start = `[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy')`;
try {
  await czekaj(`document.querySelector('.wpisy > li, .pusto, #przeszkoda')`, 30000); console.log('OTWARTA', Date.now() - t0, 'ms:', await js(`!document.getElementById('przeszkoda') ? 'gotowa, projektów: ' + document.querySelectorAll('.wiersz-p').length : document.getElementById('przeszkoda').innerText`)); await spij(300); await zrzut('start');
  if (buduj) {
    await js(`document.getElementById('pole').value = 'Bardzo prosta wizytówka piekarni Rogal: nazwa i godziny otwarcia. Nic więcej, bez pytań.'; document.getElementById('formularz').requestSubmit()`);
    await czekaj(`${start} || document.querySelector('.karta form')`); if (await js(`!!document.querySelector('.karta form')`)) await js(`document.querySelector('.karta form button[type=submit]').click()`); await czekaj(start); await js(`${start}.click()`);
    await czekaj(`document.querySelector('.final')`, 300000); await spij(800); await zrzut('zbudowane'); console.log('ZBUDOWANE', Math.round((Date.now() - t0) / 1000), 's', await js(`document.querySelector('.final p').textContent`));
    await js(`document.querySelector('.final .guzik').click()`); await spij(1500); await zrzut('podglad'); const adres = await js(`document.querySelector('iframe')?.src`), ramka = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.url === adres); console.log('PODGLĄD', adres, ramka ? `tytuł: ${ramka.title}` : 'ramki nie widać z zewnątrz');
  }
} catch (e) { console.log('BŁĄD', e.message); }
js('window.close()').catch(() => {}); await spij(4000); console.log('zamknięta:', p.exitCode ?? 'nie, zabijam'); p.kill(); process.exit(0);
