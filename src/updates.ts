// Automatic updates. They sleep until the installer knows an address with new versions (the "publish" field in electron-builder.json).
import { app, powerMonitor } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { updateSchedule } from './update-schedule.ts';
import type { Log } from './shared/common.ts';

/** Installs the downloaded version at once. `check` asks the server now, `now` is set when the user has just agreed to the update. */
export interface Install { (): void; check(): Promise<'downloading' | 'upToDate' | 'error'>; now?: boolean }

const AFTER_SLEEP = 20_000;     // usually enough for a computer that woke up to get back online
/** Downloads a new version in the background and calls `ready(number)`, also in an app opened long ago. Returns a function that installs it at once, or null when updates are off. */
export async function watchUpdates({ ready, log }: { ready: (version: string) => void; log: Log }): Promise<Install | null> {
  if (!app.isPackaged || !fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'))) return null;
  const { autoUpdater: a } = (await import('electron-updater')).default;
  a.logger = null; a.autoDownload = true; a.autoInstallOnAppQuit = false;     // we install only after a click, never by ourselves when the app closes
  let error: string | null | undefined = null, exists: string | null = null;     // later checks find the same version, so we report it once
  a.on('error', e => { const b = e?.message?.split('\n')[0]; if (b !== error) log('update: error', error = b); });     // without internet the same error is logged once
  a.on('update-available', i => i.version !== exists && log('update: downloading', i.version));
  a.on('update-downloaded', i => { if (i.version === exists) return; exists = i.version; log('update: ready', i.version); ready(i.version); });
  const { opportunity } = updateSchedule({ check: () => a.checkForUpdates().then(w => { w?.downloadPromise?.catch(() => {}); error = null; return true; }, () => false) });     // the "error" event already logs the error
  app.on('browser-window-focus', opportunity); powerMonitor.on('resume', () => setTimeout(opportunity, AFTER_SLEEP).unref());
  const install: Install = () => a.quitAndInstall(true, true);
  install.check = async () => { try { return (await a.checkForUpdates())?.isUpdateAvailable ? 'downloading' : 'upToDate'; } catch { return 'error'; } };
  return install;
}
