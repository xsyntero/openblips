// Drives the real app window like a user and takes screenshots. Run: electron test/driver.mjs --root=<separate folder> --hidden <scenario> <screenshots folder>
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
if (!process.argv.some(a => a.startsWith('--root='))) { console.log('Pass --root=, so the tests don\'t end up in the real list of projects.'); process.exit(1); }
if (!process.argv.some(a => a.startsWith('--lang='))) process.argv.push('--lang=pl');     // scenarios look for Polish texts
// The window background from the first moment, so that the update test sees it also before its own start.
const backgrounds = [], setBackdrop = BrowserWindow.prototype.setBackgroundColor; BrowserWindow.prototype.setBackgroundColor = function (k) { backgrounds.push(k); return setBackdrop.call(this, k); }; app.on('browser-window-created', (_e, o) => process.nextTick(() => backgrounds.push(o.getBackgroundColor().toLowerCase())));
await import('../src/main.mjs');
const [scenario, where] = process.argv.slice(process.argv.findIndex(a => a === '--hidden' || a === '--visible') + 1);
fs.mkdirSync(where, { recursive: true });
app.setPath('userData', path.join(where, 'window-data'));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let w, n = 0; const t0 = Date.now();
const js = k => w.webContents.executeJavaScript(k, true);
const screenshot = async name => { await w.webContents.capturePage(undefined, { stayHidden: true }); await sleep(250); const i = await w.webContents.capturePage(undefined, { stayHidden: true }); const p = path.join(where, `${String(++n).padStart(2, '0')}-${name}.png`); fs.writeFileSync(p, i.toPNG()); console.log(`[${Math.round((Date.now() - t0) / 1000)} s] screenshot`, p); };
const waitFor = async (condition, ms = 900000) => { const k = Date.now() + ms; while (Date.now() < k) { if (await js(`!!(${condition})`)) return; await sleep(300); } await screenshot('timed-out'); throw new Error(`Timed out: ${condition}`); };
const sendMessage = t => js(`(() => { const p = document.getElementById('field'); p.value = ${JSON.stringify(t)}; document.getElementById('composer').requestSubmit(); })()`);
const click = (sel, i = 0) => js(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) throw new Error('missing ' + ${JSON.stringify(sel)}); e.click(); })()`);
// The project menu from the Radix library opens on pointer down, not on click.
const menu = async (i, what) => { await js(`document.querySelectorAll('.more-btn')[${i}].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }))`); await waitFor(`document.getElementById('menu')`, 3000); if (what) { await js(`document.getElementById('${what}').click()`); if (what === 'menuRename') await waitFor(`document.querySelector('.name-field')`, 3000); } };
const phase = f => waitFor(f === 'idle' ? `document.getElementById('stop').hidden` : `['Wznów', 'Resume'].includes(document.getElementById('stopText').textContent) && !document.getElementById('stop').hidden`);
app.whenReady().then(async () => {
  try {
    await sleep(300); w = BrowserWindow.getAllWindows().find(x => x.isVisible() || x.getTitle() !== '') ?? BrowserWindow.getAllWindows()[0];
    w.webContents.on('console-message', e => { if (e.level === 'error') console.log('WINDOW ERROR', e.message.slice(0, 600)); });
    await waitFor(`document.querySelector('.entries > li, .blank, #blocker:not([hidden])')`, 30000); await sleep(500);
    await (await import(`./${scenario}.mjs`)).default({ w, js, screenshot, waitFor, sendMessage, click, phase, sleep, menu, backgrounds });
    console.log('END OK', Math.round((Date.now() - t0) / 1000), 's');
  } catch (e) { console.log('END ERROR', e.stack); }
  app.exit(0);
});
