// Drives the real app window like a user and takes screenshots. Run: electron test/driver.ts --root=<separate folder> --hidden <scenario> <screenshots folder>
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

/** What a scenario gets to work with. `js` runs code in the window and returns its result; the scenario says what it will be. */
export interface Driver {
  w: BrowserWindow; js: <R = unknown>(code: string) => Promise<R>; screenshot: (name: string) => Promise<void>; waitFor: (condition: string, ms?: number) => Promise<void>;
  sendMessage: (t: string) => Promise<void>; click: (selector: string, i?: number) => Promise<void>; phase: (f: 'idle' | 'stop') => Promise<void>; sleep: (ms: number) => Promise<void>;
  /** Opens the menu of the i-th project and, when asked, clicks one of its items (its id). */
  menu: (i: number, what?: string) => Promise<void>; backgrounds: string[];
  /** The names of all projects in the sidebar from the top. The list draws only the rows in view, so this scrolls through it and back. */
  projectNames: () => Promise<string[]>;
}
export type Scenario = (d: Driver) => Promise<unknown>;

if (!process.argv.some(a => a.startsWith('--root='))) { console.log('Pass --root=, so the tests don\'t end up in the real list of projects.'); process.exit(1); }
if (!process.argv.some(a => a.startsWith('--lang='))) process.argv.push('--lang=pl');     // scenarios look for Polish texts
// The window background from the first moment, so that the update test sees it also before its own start.
const backgrounds: string[] = [], setBackdrop = BrowserWindow.prototype.setBackgroundColor; BrowserWindow.prototype.setBackgroundColor = function (k) { backgrounds.push(k); return setBackdrop.call(this, k); }; app.on('browser-window-created', (_e, o) => process.nextTick(() => backgrounds.push(o.getBackgroundColor().toLowerCase())));
await import('../src/main.ts');
const [scenario, where] = process.argv.slice(process.argv.findIndex(a => a === '--hidden' || a === '--visible') + 1) as [string, string];
fs.mkdirSync(where, { recursive: true });
app.setPath('userData', path.join(where, 'window-data'));
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms)); let w: BrowserWindow, n = 0; const t0 = Date.now();
const js = <R>(k: string): Promise<R> => w.webContents.executeJavaScript(k, true);
const screenshot = async (name: string) => { await w.webContents.capturePage(undefined, { stayHidden: true }); await sleep(250); const i = await w.webContents.capturePage(undefined, { stayHidden: true }); const p = path.join(where, `${String(++n).padStart(2, '0')}-${name}.png`); fs.writeFileSync(p, i.toPNG()); console.log(`[${Math.round((Date.now() - t0) / 1000)} s] screenshot`, p); };
const waitFor = async (condition: string, ms = 900000) => { const k = Date.now() + ms; while (Date.now() < k) { if (await js(`!!(${condition})`)) return; await sleep(300); } await screenshot('timed-out'); throw new Error(`Timed out: ${condition}`); };
const sendMessage = (t: string) => js<void>(`(() => { const p = document.getElementById('field'); p.value = ${JSON.stringify(t)}; document.getElementById('composer').requestSubmit(); })()`);
const click = (sel: string, i = 0) => js<void>(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) throw new Error('missing ' + ${JSON.stringify(sel)}); e.click(); })()`);
// The project menu from the Radix library opens on pointer down, not on click.
const menu = async (i: number, what?: string) => { await js(`document.querySelectorAll('.more-btn')[${i}].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }))`); await waitFor(`document.getElementById('menu')`, 3000); if (what) { await js(`document.getElementById('${what}').click()`); if (what === 'menuRename') await waitFor(`document.querySelector('.name-field')`, 3000); } };
const projectNames = () => js<string[]>(`(async () => { const list = document.getElementById('projects'), box = list?.parentElement, found = new Map(), pause = () => new Promise(r => setTimeout(r, 40)); if (!list) return []; const at = box.scrollTop, to = async y => { box.scrollTop = y; box.dispatchEvent(new Event('scroll')); await pause(); }; for (let y = 0; ; y += box.clientHeight) { await to(y); for (const li of list.children) found.set(+li.ariaPosInSet, li.querySelector('.project-row')?.title); if (y >= box.scrollHeight) break; } await to(at); return [...found].sort((a, b) => a[0] - b[0]).map(x => x[1]); })()`);
const phase = (f: 'idle' | 'stop') => waitFor(f === 'idle' ? `document.getElementById('stop').hidden` : `['Wznów', 'Resume'].includes(document.getElementById('stopText').textContent) && !document.getElementById('stop').hidden`);
app.whenReady().then(async () => {
  try {
    await sleep(300); w = BrowserWindow.getAllWindows().find(x => x.isVisible() || x.getTitle() !== '') ?? BrowserWindow.getAllWindows()[0]!;
    w.webContents.on('console-message', e => { if (e.level === 'error') console.log('WINDOW ERROR', e.message.slice(0, 600)); });
    await waitFor(`document.querySelector('.entries > li, .blank, #blocker:not([hidden])')`, 30000); await sleep(500);
    await ((await import(`./${scenario}.ts`)) as { default: Scenario }).default({ w, js, screenshot, waitFor, sendMessage, click, phase, sleep, menu, backgrounds, projectNames });
    console.log('END OK', Math.round((Date.now() - t0) / 1000), 's');
  } catch (e) { console.log('END ERROR', (e as Error).stack); }
  app.exit(0);
});
