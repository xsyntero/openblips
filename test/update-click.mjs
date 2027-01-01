// Nowa wersja instaluje się tylko po kliknięciu, nigdy sama przy zamykaniu aplikacji: node test/update-click.mjs. Logika z prawdziwego electron-updater, podmieniony jest tylko electron i samo uruchomienie instalatora.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { registerHooks, createRequire } from 'node:module';
const zrodla = { electron: 'const z = { on() {}, emit() {} }; exports.app = Object.assign({ isPackaged: true }, z); exports.powerMonitor = z; exports.autoUpdater = z;', 'electron-updater': 'module.exports = { autoUpdater: globalThis.probny };' };
registerHooks({ resolve: (n, c, dalej) => (Object.hasOwn(zrodla, n) ? { url: `atrapa:${n}`, shortCircuit: true } : dalej(n, c)), load: (u, c, dalej) => (u.startsWith('atrapa:') ? { format: 'commonjs', source: zrodla[u.slice(7)], shortCircuit: true } : dalej(u, c)) });
const { BaseUpdater } = createRequire(import.meta.url)('../node_modules/electron-updater/out/BaseUpdater.js');
process.resourcesPath = fs.mkdtempSync(path.join(os.tmpdir(), 'klik-')); fs.writeFileSync(path.join(process.resourcesPath, 'app-update.yml'), 'provider: github\n');
let przyZamknieciu = () => {}, instalacje = 0, gotowa = null;
class Probny extends BaseUpdater { doInstall() { instalacje++; return true; } async checkForUpdates() { return null; } }
const u = globalThis.probny = new Probny(null, { version: '1.0.0', name: 'proba', isPackaged: true, whenReady: async () => {}, onQuit: f => { przyZamknieciu = f; }, quit() {} });
const { pilnujAktualizacji } = await import('../src/updates.mjs'), zainstaluj = await pilnujAktualizacji({ gotowa: n => { gotowa = n; }, log() {} });
// Tak biblioteka kończy pobieranie: zdarzenie, a potem ewentualne dopięcie instalacji do zamknięcia programu.
u.downloadedUpdateHelper = { file: 'instalator.exe', downloadedFileInfo: { isAdminRightsRequired: false } }; u.dispatchUpdateDownloaded({ version: '1.1.0' }); u.addQuitHandler();
assert.equal(gotowa, '1.1.0'); przyZamknieciu(0); assert.equal(instalacje, 0, 'nowa wersja zainstalowała się sama przy zamykaniu'); console.log('OK zamknięcie aplikacji niczego nie instaluje');
zainstaluj(); assert.equal(instalacje, 1); console.log('OK kliknięcie instaluje'); process.exit(0);
