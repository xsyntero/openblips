// Okno zastępcze: zasłania przerwę, gdy instalator podmienia aplikację. Działa z kopii w folderze tymczasowym i niczego nie zapisuje w danych użytkownika.
import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ustawMiejsce } from './update-handover.mjs';

const FOLDER = process.argv.find(a => a.startsWith('--most=')).slice(7), dane = JSON.parse(fs.readFileSync(path.join(FOLDER, 'dane.json'), 'utf8')), TU = import.meta.dirname;
const znak = n => fs.writeFileSync(path.join(FOLDER, n), ''), log = t => { try { fs.appendFileSync(dane.dziennik, `${new Date().toISOString().slice(11, 19)} most: ${t}\n`); } catch {} };
app.setPath('userData', path.join(FOLDER, 'okno')); app.setAppUserModelId('app.openblips.desktop');     // ten sam numer co aplikacja, więc ikona na pasku zadań zostaje
nativeTheme.themeSource = dane.motyw;
const DLUGO = 60_000, BARDZO_DLUGO = 180_000, KONIEC = 15 * 60_000;

app.whenReady().then(() => {
  const w = new BrowserWindow({ ...dane.miejsce, minWidth: 900, minHeight: 580, show: false, title: 'OpenBlips', backgroundColor: dane.tlo, titleBarStyle: 'hidden', titleBarOverlay: dane.belka, webPreferences: { preload: path.join(TU, 'window', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false } });
  ustawMiejsce(w, dane.miejsce); w.setOpacity(0);     // przezroczyste do pierwszego obrazu, inaczej na moment mignęłoby puste okno
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); w.webContents.on('did-finish-load', () => w.webContents.setZoomFactor(dane.rozmiar));
  const stan = f => { if (!w.isDestroyed()) w.webContents.send('zdarzenie', 'most', f, null); }, start = Date.now();
  const obsluga = {
    most: () => dane.dlaOkna,
    narysowane: () => { if (w.isVisible()) return; w.webContents.setZoomFactor(dane.rozmiar); if (dane.pelny) w.setFullScreen(true); else if (dane.maks) w.maximize(); w.show(); setTimeout(() => { w.setOpacity(1); setTimeout(() => znak('widac'), 150); }, 250); },
    // Ratunek, gdy nowa wersja nie wstaje sama.
    otworzAplikacje: () => { if (!fs.existsSync(dane.exe)) return false; log('ręczne otwarcie'); spawn(dane.exe, [], { cwd: path.dirname(dane.exe), detached: true, stdio: 'ignore' }).on('error', e => log(e.message)).unref(); return true; },
  };
  for (const [n, fn] of Object.entries(obsluga)) ipcMain.handle(n, (e, ...a) => { if (e.senderFrame !== w.webContents.mainFrame) throw new Error('Niedozwolone.'); return fn(...a); });
  w.loadFile(path.join(TU, 'window', 'dist', 'index.html'), { query: { most: '1' } });
  let etap = 0;
  setInterval(() => {
    if (fs.existsSync(path.join(FOLDER, 'nowa'))) { log(`nowa wersja na ekranie po ${Date.now() - start} ms`); return app.exit(0); }
    const t = Date.now() - start; if (etap < 1 && t > DLUGO) { etap = 1; stan('dlugo'); } if (etap < 2 && t > BARDZO_DLUGO) { etap = 2; stan('recznie'); log('nowa wersja się nie zgłosiła'); } if (t > KONIEC) app.exit(0);
  }, 100);
});
