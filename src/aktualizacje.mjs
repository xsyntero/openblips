// Automatyczne aktualizacje. Śpią, dopóki instalator nie zna adresu z nowymi wersjami (pole "publish" w electron-builder.json).
import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

const CO_ILE = 6 * 60 * 60 * 1000;
/** Pobiera nową wersję w tle i woła `gotowa(numer)`. Zwraca funkcję, która instaluje ją od razu, albo null, gdy aktualizacje są wyłączone. */
export async function pilnujAktualizacji({ gotowa, log }) {
  if (!app.isPackaged || !fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'))) return null;
  const { autoUpdater: a } = (await import('electron-updater')).default;
  a.logger = null; a.autoDownload = true; a.autoInstallOnAppQuit = true;     // kto nie kliknie, dostanie nową wersję po zamknięciu aplikacji
  a.on('error', e => log('aktualizacja: błąd', e?.message?.split('\n')[0])); a.on('update-available', i => log('aktualizacja: pobieram', i.version));
  a.on('update-downloaded', i => { log('aktualizacja: gotowa', i.version); gotowa(i.version); });
  const sprawdz = () => a.checkForUpdates().catch(() => {});     // błąd zapisuje już zdarzenie „error”
  sprawdz(); setInterval(sprawdz, CO_ILE).unref();
  const zainstaluj = () => a.quitAndInstall(true, true);
  zainstaluj.sprawdz = async () => { try { return (await a.checkForUpdates())?.isUpdateAvailable ? 'pobieram' : 'aktualna'; } catch { return 'blad'; } };
  return zainstaluj;
}
