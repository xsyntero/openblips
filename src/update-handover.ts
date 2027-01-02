// Updating without the window disappearing. Windows cannot replace a running program, so during the installation a copy of the app,
// started from a temporary folder (src/update-window.ts), takes over the screen. The new version opens in the same place and only then does the copy disappear.
// If something here fails, the update goes on in the ordinary way: the window disappears during the installation and comes back.
import { app, type BrowserWindow } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'original-fs';     // the usual "fs" in Electron treats app.asar as a folder: it will neither copy nor delete it
import path from 'node:path';
import v8 from 'node:v8';
import { readHandover } from './legacy-format.ts';
import type { Log } from './shared/common.ts';
import type { Bounds, Handover, Restored, StandInData } from './shared/update.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms)), FRESH = 15 * 60 * 1000;
const UNNEEDED = /^(LICENSE|NOTICE|Uninstall|dxcompiler\.dll$)/i;     // not needed to show one animation

/** Places the window exactly to the pixel. With a display scale other than 100% Electron adds a few pixels to a window with a hidden title bar, and the window would grow after every update. */
export function setBoundsExactly(win: BrowserWindow, b: Bounds) {
  let { width, height } = b;
  for (let i = 0; i < 6; i++) { win.setBounds({ ...b, width, height }); const g = win.getBounds(); if (g.width <= b.width && g.height <= b.height) return; if (g.width > b.width) width--; if (g.height > b.height) height--; }
}

export class UpdateHandover {
  declare file: string; declare updateWindow: string; declare log: Log; declare running: boolean | undefined; declare cleaning: Promise<void> | null | undefined; declare process: ChildProcess | undefined;
  constructor({ root, updateWindow, log }: { root: string; updateWindow: string; log: Log }) { this.file = path.join(root, 'po-aktualizacji.bin'); this.updateWindow = updateWindow; this.log = log; }
  /** Saves where the user was. The unsent text and photos too, because the window is about to disappear. */
  memorize(state: Omit<Handover, 'when'>) { fs.writeFileSync(`${this.file}.nowy`, v8.serialize({ ...state, when: Date.now() })); fs.renameSync(`${this.file}.nowy`, this.file); }
  forget() { fs.rmSync(this.file, { force: true }); }
  /** Reads the save once. `fresh` says this is the start right after an update, `succeeded` that the version has really changed. */
  collect(version: string): Restored | null {
    let d; try { d = readHandover(v8.deserialize(fs.readFileSync(this.file))) as Handover; } catch { return null; } finally { try { this.forget(); } catch {} }
    if (!d || typeof d !== 'object') return null; return { ...d, fresh: Math.abs(Date.now() - d.when) < FRESH, succeeded: version !== d.fromVersion };
  }
  /** Copies the app to a temporary folder and opens the stand-in window. Returns true once it is visible. */
  async open(data: Omit<StandInData, 'exe'>) {
    if (!app.isPackaged) return false; const origin = path.dirname(process.execPath), t0 = Date.now();
    try {
      this.running = true; await this.cleaning?.catch(() => {}); await this.remove(2); await fs.promises.mkdir(path.join(this.updateWindow, 'resources'), { recursive: true });
      const files = (await fs.promises.readdir(origin, { withFileTypes: true })).filter(p => p.isFile() && !UNNEEDED.test(p.name)).map(p => p.name), exe = path.basename(process.execPath);
      // Another program name, because the installer closes everything named like the app.
      await Promise.all([...files.map(n => fs.promises.copyFile(path.join(origin, n), path.join(this.updateWindow, n === exe ? 'OpenBlips-update.exe' : n))), fs.promises.cp(path.join(origin, 'locales'), path.join(this.updateWindow, 'locales'), { recursive: true }),
        fs.promises.copyFile(path.join(process.resourcesPath, 'app.asar'), path.join(this.updateWindow, 'resources', 'app.asar'))]);
      fs.writeFileSync(path.join(this.updateWindow, 'dane.json'), JSON.stringify({ ...data, exe: process.execPath })); const copied = Date.now() - t0;
      this.process = spawn(path.join(this.updateWindow, 'OpenBlips-update.exe'), [`--update-dir=${this.updateWindow}`], { cwd: this.updateWindow, detached: true, stdio: 'ignore' }); let crashed = false; this.process.on('error', () => { crashed = true; }); this.process.on('exit', () => { crashed = true; }); this.process.unref();
      for (const deadline = Date.now() + 20000; Date.now() < deadline && !crashed; await sleep(50)) if (this.has('visible')) { this.log('stand-in window is visible', `copy ${copied} ms, in total ${Date.now() - t0} ms`); return true; }
      throw new Error(crashed ? 'it closed' : 'it did not show up in time');
    } catch (e) { this.log('stand-in window does not work', (e as Error).message); this.close(); return false; }
  }
  close() { this.running = false; try { this.process?.kill(); } catch {} }
  has(icon: string) { return fs.existsSync(path.join(this.updateWindow, icon)); }
  /** The new version is already on the screen, so the stand-in window can disappear. It may come from an older version, which waits for a file named exactly "nowa" (new). */
  announce() { try { if (fs.existsSync(this.updateWindow)) fs.writeFileSync(path.join(this.updateWindow, 'nowa'), ''); } catch {} }
  /** Removes the temporary folder. Never during an update and never twice at the same time. */
  cleanUp() { if (this.running) return Promise.resolve(); return this.cleaning ??= this.remove().finally(() => { this.cleaning = null; }); }
  /** Before an update it tries briefly, because someone is watching. Afterwards it can wait longer for the system to release the files. */
  remove(attempts = 10) { return fs.promises.rm(this.updateWindow, { recursive: true, force: true, maxRetries: attempts, retryDelay: 200 }); }
}
