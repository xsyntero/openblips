// Automatyczne aktualizacje. Śpią, dopóki instalator nie zna adresu z nowymi wersjami (pole "publish" w electron-builder.json).
import { app, powerMonitor } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { rytm } from './update-schedule.mjs';

const PO_USPIENIU = 20_000;     // tyle zwykle wystarcza, żeby komputer po obudzeniu wrócił do sieci
/** Pobiera nową wersję w tle i woła `gotowa(numer)`, także w aplikacji otwartej od dawna. Zwraca funkcję, która instaluje ją od razu, albo null, gdy aktualizacje są wyłączone. */
export async function pilnujAktualizacji({ gotowa, log }) {
  if (!app.isPackaged || !fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'))) return null;
  const { autoUpdater: a } = (await import('electron-updater')).default;
  a.logger = null; a.autoDownload = true; a.autoInstallOnAppQuit = false;     // instalujemy tylko po kliknięciu, nigdy sami przy zamykaniu aplikacji
  let blad = null, jest = null;     // kolejne pytania znajdują tę samą wersję, więc meldujemy ją raz
  a.on('error', e => { const b = e?.message?.split('\n')[0]; if (b !== blad) log('aktualizacja: błąd', blad = b); });     // bez internetu ten sam błąd zapisujemy raz
  a.on('update-available', i => i.version !== jest && log('aktualizacja: pobieram', i.version));
  a.on('update-downloaded', i => { if (i.version === jest) return; jest = i.version; log('aktualizacja: gotowa', i.version); gotowa(i.version); });
  const { okazja } = rytm({ sprawdz: () => a.checkForUpdates().then(w => { w?.downloadPromise?.catch(() => {}); blad = null; return true; }, () => false) });     // błąd zapisuje już zdarzenie „error”
  app.on('browser-window-focus', okazja); powerMonitor.on('resume', () => setTimeout(okazja, PO_USPIENIU).unref());
  const zainstaluj = () => a.quitAndInstall(true, true);
  zainstaluj.sprawdz = async () => { try { return (await a.checkForUpdates())?.isUpdateAvailable ? 'pobieram' : 'aktualna'; } catch { return 'blad'; } };
  return zainstaluj;
}
