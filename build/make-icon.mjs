// build/icon.svg → build/icon.png (512 px). Uruchom: electron build/make-icon.mjs
import { app, BrowserWindow } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
const d = import.meta.dirname; app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 512, height: 512, useContentSize: true, frame: false, transparent: true, webPreferences: { offscreen: true } }), c = w.webContents;
  await w.loadURL(`data:text/html,${encodeURIComponent(`<style>*{margin:0}svg{display:block;width:512px;height:512px}</style>${fs.readFileSync(path.join(d, 'icon.svg'), 'utf8')}`)}`);
  c.debugger.attach('1.3'); await c.debugger.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const r = await c.debugger.sendCommand('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 512, height: 512, scale: 1 } });
  fs.writeFileSync(path.join(d, 'icon.png'), Buffer.from(r.data, 'base64')); app.exit(0);
});
