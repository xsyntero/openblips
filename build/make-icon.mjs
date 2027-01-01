// build/icon.svg → build/icon.png (512 px) i build/icon.ico (16–256 px; do 32 px z rysunku icon-small.svg, który ma większe oczy). Uruchom: electron build/make-icon.mjs
import { app, BrowserWindow, nativeImage } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
const d = import.meta.dirname, ROZMIARY = [16, 20, 24, 32, 40, 48, 64, 128, 256]; app.commandLine.appendSwitch('force-device-scale-factor', '1');
/** Obraz w pliku .ico: 256 px jako PNG, mniejsze jako zwykła mapa bitowa od dołu do góry, bo tylko taką rozumieją starsze części Windows i instalator. */
const wpis = (png, n) => {
  if (n === 256) return png;
  const b = nativeImage.createFromBuffer(png).toBitmap(), glowka = Buffer.alloc(40), dane = Buffer.alloc(n * n * 4), maska = Buffer.alloc(Math.ceil(n / 32) * 4 * n);
  glowka.writeUInt32LE(40, 0); glowka.writeInt32LE(n, 4); glowka.writeInt32LE(n * 2, 8); glowka.writeUInt16LE(1, 12); glowka.writeUInt16LE(32, 14); glowka.writeUInt32LE(dane.length, 20);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const z = (y * n + x) * 4, na = ((n - 1 - y) * n + x) * 4, a = b[z + 3]; for (let k = 0; k < 3; k++) dane[na + k] = a ? Math.min(255, Math.round(b[z + k] * 255 / a)) : 0; dane[na + 3] = a; }
  return Buffer.concat([glowka, dane, maska]);
};
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 512, height: 512, useContentSize: true, frame: false, transparent: true, webPreferences: { offscreen: true } }), c = w.webContents;
  const rysuj = async (plik, n) => {
    await w.loadURL(`data:text/html,${encodeURIComponent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${fs.readFileSync(path.join(d, plik), 'utf8')}`)}`);
    await c.debugger.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    return Buffer.from((await c.debugger.sendCommand('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: n, height: n, scale: 1 } })).data, 'base64');
  };
  await w.loadURL('about:blank'); c.debugger.attach('1.3'); fs.writeFileSync(path.join(d, 'icon.png'), await rysuj('icon.svg', 512));
  const obrazy = []; for (const n of ROZMIARY) obrazy.push(wpis(await rysuj(n > 32 ? 'icon.svg' : 'icon-small.svg', n), n));
  const spis = Buffer.alloc(6 + 16 * obrazy.length); spis.writeUInt16LE(1, 2); spis.writeUInt16LE(obrazy.length, 4);
  obrazy.reduce((od, o, i) => { const p = 6 + 16 * i, n = ROZMIARY[i] % 256; spis[p] = n; spis[p + 1] = n; spis.writeUInt16LE(1, p + 4); spis.writeUInt16LE(32, p + 6); spis.writeUInt32LE(o.length, p + 8); spis.writeUInt32LE(od, p + 12); return od + o.length; }, spis.length);
  fs.writeFileSync(path.join(d, 'icon.ico'), Buffer.concat([spis, ...obrazy])); app.exit(0);
});
