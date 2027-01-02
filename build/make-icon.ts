// build/icon.svg → build/icon.png (512 px) and build/icon.ico (16–256 px; up to 32 px from icon-small.svg, which has bigger eyes). Run: electron build/make-icon.ts
import { app, BrowserWindow, nativeImage } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
const d = import.meta.dirname, SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]; app.commandLine.appendSwitch('force-device-scale-factor', '1');
/** A picture inside an .ico file: 256 px as PNG, smaller ones as a plain bottom-up bitmap, the only kind older parts of Windows and the installer understand. */
const entry = (png: Buffer, n: number) => {
  if (n === 256) return png;
  const b = nativeImage.createFromBuffer(png).toBitmap(), header = Buffer.alloc(40), data = Buffer.alloc(n * n * 4), mask = Buffer.alloc(Math.ceil(n / 32) * 4 * n);
  header.writeUInt32LE(40, 0); header.writeInt32LE(n, 4); header.writeInt32LE(n * 2, 8); header.writeUInt16LE(1, 12); header.writeUInt16LE(32, 14); header.writeUInt32LE(data.length, 20);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const z = (y * n + x) * 4, target = ((n - 1 - y) * n + x) * 4, a = b[z + 3]!; for (let k = 0; k < 3; k++) data[target + k] = a ? Math.min(255, Math.round(b[z + k]! * 255 / a)) : 0; data[target + 3] = a; }
  return Buffer.concat([header, data, mask]);
};
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 512, height: 512, useContentSize: true, frame: false, transparent: true, webPreferences: { offscreen: true } }), c = w.webContents;
  const draw = async (file: string, n: number) => {
    await w.loadURL(`data:text/html,${encodeURIComponent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${fs.readFileSync(path.join(d, file), 'utf8')}`)}`);
    await c.debugger.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    return Buffer.from((await c.debugger.sendCommand('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: n, height: n, scale: 1 } })).data, 'base64');
  };
  await w.loadURL('about:blank'); c.debugger.attach('1.3'); fs.writeFileSync(path.join(d, 'icon.png'), await draw('icon.svg', 512));
  const pictures = []; for (const n of SIZES) pictures.push(entry(await draw(n > 32 ? 'icon.svg' : 'icon-small.svg', n), n));
  const index = Buffer.alloc(6 + 16 * pictures.length); index.writeUInt16LE(1, 2); index.writeUInt16LE(pictures.length, 4);
  pictures.reduce((from, o, i) => { const p = 6 + 16 * i, n = SIZES[i]! % 256; index[p] = n; index[p + 1] = n; index.writeUInt16LE(1, p + 4); index.writeUInt16LE(32, p + 6); index.writeUInt32LE(o.length, p + 8); index.writeUInt32LE(from, p + 12); return from + o.length; }, index.length);
  fs.writeFileSync(path.join(d, 'icon.ico'), Buffer.concat([index, ...pictures])); app.exit(0);
});
