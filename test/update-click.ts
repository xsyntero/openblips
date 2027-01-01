// A new version installs only after a click, never by itself when the app closes: node test/update-click.ts. The logic comes from the real electron-updater; only electron and the start of the installer are replaced.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { registerHooks, createRequire } from 'node:module';
/** The part of the real updater this test uses. */
interface Updater { downloadedUpdateHelper: object; dispatchUpdateDownloaded(e: { version: string }): void; addQuitHandler(): void }
const sources: Record<string, string> = { electron: 'const z = { on() {}, emit() {} }; exports.app = Object.assign({ isPackaged: true }, z); exports.powerMonitor = z; exports.autoUpdater = z;', 'electron-updater': 'module.exports = { autoUpdater: globalThis.trial };' };
registerHooks({ resolve: (n, c, next) => (Object.hasOwn(sources, n) ? { url: `dummy:${n}`, shortCircuit: true } : next(n, c)), load: (u, c, next) => (u.startsWith('dummy:') ? { format: 'commonjs', source: sources[u.slice(6)]!, shortCircuit: true } : next(u, c)) });
const { BaseUpdater } = createRequire(import.meta.url)('../node_modules/electron-updater/out/BaseUpdater.js') as { BaseUpdater: new (options: null, app: object) => Updater };
(process as { resourcesPath: string }).resourcesPath = fs.mkdtempSync(path.join(os.tmpdir(), 'click-')); fs.writeFileSync(path.join(process.resourcesPath, 'app-update.yml'), 'provider: github\n');
let onClosing: (code: number) => void = () => {}, installs = 0, ready: string | null = null;
class Trial extends BaseUpdater { doInstall() { installs++; return true; } async checkForUpdates() { return null; } }
const u = (globalThis as typeof globalThis & { trial: Trial }).trial = new Trial(null, { version: '1.0.0', name: 'attempt', isPackaged: true, whenReady: async () => {}, onQuit: (f: typeof onClosing) => { onClosing = f; }, quit() {} });
const { watchUpdates } = await import('../src/updates.ts'), install = await watchUpdates({ ready: n => { ready = n; }, log() {} });
// This is how the library finishes a download: an event, then possibly attaching the installation to the closing of the program.
u.downloadedUpdateHelper = { file: 'instalator.exe', downloadedFileInfo: { isAdminRightsRequired: false } }; u.dispatchUpdateDownloaded({ version: '1.1.0' }); u.addQuitHandler();
assert.equal(ready, '1.1.0'); onClosing(0); assert.equal(installs, 0, 'the new version installed itself on closing'); console.log('OK closing the app installs nothing');
install!(); assert.equal(installs, 1); console.log('OK a click installs'); process.exit(0);
