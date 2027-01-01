// Prowadzi prawdziwe okno aplikacji jak użytkownik i robi zrzuty. Uruchom: electron test/prowadz.mjs --korzen=<osobny folder> --ukryte <scenariusz> <folder zrzutów>
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
if (!process.argv.some(a => a.startsWith('--korzen='))) { console.log('Podaj --korzen=, żeby testy nie trafiły do prawdziwej listy projektów.'); process.exit(1); }
if (!process.argv.some(a => a.startsWith('--jezyk='))) process.argv.push('--jezyk=pl');     // scenariusze szukają polskich napisów
// Tło okna od pierwszej chwili, żeby test aktualizacji widział je także przed własnym startem.
const tla = [], ustawTlo = BrowserWindow.prototype.setBackgroundColor; BrowserWindow.prototype.setBackgroundColor = function (k) { tla.push(k); return ustawTlo.call(this, k); }; app.on('browser-window-created', (_e, o) => process.nextTick(() => tla.push(o.getBackgroundColor().toLowerCase())));
await import('../src/main.mjs');
const [scen, gdzie] = process.argv.slice(process.argv.findIndex(a => a === '--ukryte' || a === '--widoczne') + 1);
fs.mkdirSync(gdzie, { recursive: true });
app.setPath('userData', path.join(gdzie, 'dane-okna'));
const spij = ms => new Promise(r => setTimeout(r, ms)); let w, n = 0; const t0 = Date.now();
const js = k => w.webContents.executeJavaScript(k, true);
const zrzut = async nazwa => { await w.webContents.capturePage(undefined, { stayHidden: true }); await spij(250); const i = await w.webContents.capturePage(undefined, { stayHidden: true }); const p = path.join(gdzie, `${String(++n).padStart(2, '0')}-${nazwa}.png`); fs.writeFileSync(p, i.toPNG()); console.log(`[${Math.round((Date.now() - t0) / 1000)} s] zrzut`, p); };
const czekaj = async (war, ms = 900000) => { const k = Date.now() + ms; while (Date.now() < k) { if (await js(`!!(${war})`)) return; await spij(300); } await zrzut('CZAS-MINAL'); throw new Error(`Czas minął: ${war}`); };
const napisz = t => js(`(() => { const p = document.getElementById('pole'); p.value = ${JSON.stringify(t)}; document.getElementById('formularz').requestSubmit(); })()`);
const klik = (sel, i = 0) => js(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) throw new Error('brak ' + ${JSON.stringify(sel)}); e.click(); })()`);
// Menu projektu z biblioteki Radix otwiera się na wciśnięcie, nie na kliknięcie.
const menu = async (i, co) => { await js(`document.querySelectorAll('.wiecej')[${i}].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }))`); await czekaj(`document.getElementById('menu')`, 3000); if (co) { await js(`document.getElementById('${co}').click()`); if (co === 'mNazwa') await czekaj(`document.querySelector('.nazwa-pole')`, 3000); } };
const faza = f => czekaj(f === 'wolne' ? `document.getElementById('stop').hidden` : `['Wznów', 'Resume'].includes(document.getElementById('stopTekst').textContent) && !document.getElementById('stop').hidden`);
app.whenReady().then(async () => {
  try {
    await spij(300); w = BrowserWindow.getAllWindows().find(x => x.isVisible() || x.getTitle() !== '') ?? BrowserWindow.getAllWindows()[0];
    w.webContents.on('console-message', e => { if (e.level === 'error') console.log('BŁĄD OKNA', e.message.slice(0, 600)); });
    await czekaj(`document.querySelector('.wpisy > li, .pusto, #przeszkoda:not([hidden])')`, 30000); await spij(500);
    await (await import(`./${scen}.mjs`)).default({ w, js, zrzut, czekaj, napisz, klik, faza, spij, menu, tla });
    console.log('KONIEC OK', Math.round((Date.now() - t0) / 1000), 's');
  } catch (e) { console.log('KONIEC BŁĄD', e.stack); }
  app.exit(0);
});
