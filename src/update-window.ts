// The stand-in window: covers the gap while the installer replaces the app. It runs from a copy in a temporary folder and writes nothing to the user's data.
import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setBoundsExactly } from './update-handover.ts';
import type { Handlers, UpdateWindowApi, WindowEvents } from './shared/ipc.ts';
import type { StandInData } from './shared/update.ts';

const FOLDER = process.argv.find(a => a.startsWith('--update-dir='))!.slice(13), data: StandInData = JSON.parse(fs.readFileSync(path.join(FOLDER, 'dane.json'), 'utf8')), HERE = import.meta.dirname;
const icon = (n: string) => fs.writeFileSync(path.join(FOLDER, n), ''), log = (t: string) => { try { fs.appendFileSync(data.log, `${new Date().toISOString().slice(11, 19)} most: ${t}\n`); } catch {} };
app.setPath('userData', path.join(FOLDER, 'window')); app.setAppUserModelId('app.openblips.desktop');     // the same id as the app, so the taskbar icon stays
nativeTheme.themeSource = data.theme;
const LONG = 60_000, VERY_LONG = 180_000, END = 15 * 60_000;

app.whenReady().then(() => {
  const w = new BrowserWindow({ ...data.bounds, minWidth: 900, minHeight: 580, show: false, title: 'OpenBlips', backgroundColor: data.background, titleBarStyle: 'hidden', titleBarOverlay: data.titleBar, webPreferences: { preload: path.join(HERE, 'window', 'dist', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false } });
  setBoundsExactly(w, data.bounds); w.setOpacity(0);     // transparent until the first frame, otherwise an empty window would flash for a moment
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); w.webContents.on('did-finish-load', () => w.webContents.setZoomFactor(data.size));
  const state = (f: WindowEvents['updateWindow']) => { if (!w.isDestroyed()) w.webContents.send('event', 'updateWindow', f, null); }, start = Date.now();
  const handlers: Handlers<UpdateWindowApi> = {
    updateWindow: () => data.forWindow,
    painted: () => { if (w.isVisible()) return; w.webContents.setZoomFactor(data.size); if (data.full) w.setFullScreen(true); else if (data.maximized) w.maximize(); w.show(); setTimeout(() => { w.setOpacity(1); setTimeout(() => icon('visible'), 150); }, 250); },
    // A way out when the new version does not start by itself.
    openApp: () => { if (!fs.existsSync(data.exe)) return false; log('opened by hand'); spawn(data.exe, [], { cwd: path.dirname(data.exe), detached: true, stdio: 'ignore' }).on('error', e => log(e.message)).unref(); return true; },
  };
  for (const [n, fn] of Object.entries(handlers)) ipcMain.handle(n, (e, ...a) => { if (e.senderFrame !== w.webContents.mainFrame) throw new Error('Not allowed.'); return (fn as (...a: unknown[]) => unknown)(...a); });
  w.loadFile(path.join(HERE, 'window', 'dist', 'index.html'), { query: { updateWindow: '1' } });
  let stage = 0;
  setInterval(() => {
    if (fs.existsSync(path.join(FOLDER, 'nowa'))) { log(`new version on screen after ${Date.now() - start} ms`); return app.exit(0); }
    const t = Date.now() - start; if (stage < 1 && t > LONG) { stage = 1; state('long'); } if (stage < 2 && t > VERY_LONG) { stage = 2; state('manually'); log('the new version did not report'); } if (t > END) app.exit(0);
  }, 100);
});
