// Takes a picture of a page. Run it with Electron from outside this folder:
//   "$ELECTRON" scripts/shot.mjs --url=http://localhost:4173/ --width=1440 --height=900 --out=.shots/en.png
// Options: --reduced-motion, --no-js, --full (the whole page), --phone (a touch screen and an iPhone user agent),
//   --wait=<ms> after loading (600), --click=<selector>, --eval=<code> prints its value.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const option = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const flag = name => process.argv.includes(`--${name}`);
const width = Number(option('width', 1440)), height = Number(option('height', 900)), out = path.resolve(option('out', '.shots/page.png'));
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

// Its own empty profile, away from any installed app.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'site-shot-'));
app.setPath('userData', profile);
app.on('quit', () => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* still locked, the system cleans its temporary folder */ } });

const run = async () => {
  const win = new BrowserWindow({ show: false, width, height, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const page = win.webContents, send = (method, params) => page.debugger.sendCommand(method, params);
  page.on('console-message', e => { if (['error', 'warning'].includes(e.level) && !e.message.includes('Electron Security Warning')) console.log(`console ${e.level}: ${e.message}`); });
  // The emulation commands wait forever in a window without a document.
  await win.loadURL('about:blank');
  page.debugger.attach('1.3');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: flag('phone') });
  await send('Emulation.setScrollbarsHidden', { hidden: true });
  if (flag('phone')) { await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await send('Emulation.setUserAgentOverride', { userAgent: IPHONE }); }
  if (flag('reduced-motion')) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (flag('no-js')) await send('Emulation.setScriptExecutionDisabled', { value: true });
  await win.loadURL(option('url', 'http://localhost:4173/'));
  await sleep(Number(option('wait', 600)));
  if (option('click')) { await page.executeJavaScript(`document.querySelector(${JSON.stringify(option('click'))}).click()`); await sleep(1500); }
  if (option('eval')) console.log(JSON.stringify(await page.executeJavaScript(option('eval'))));
  const { cssContentSize } = await send('Page.getLayoutMetrics');
  const { data } = await send('Page.captureScreenshot', flag('full') ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: cssContentSize.height, scale: 1 } } : {});
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(out);
};
setTimeout(() => { console.error('No picture after 45 seconds.'); app.exit(1); }, 45000);
app.whenReady().then(run).then(() => app.exit(0), e => { console.error(e); app.exit(1); });
