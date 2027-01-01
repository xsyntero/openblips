// Makes the icons for phones, browser tabs and search results from the app's own icon. Run with Electron after the brand changes:
// electron scripts/icons.mjs
// A phone cuts its icon out of a full square and shows black behind a see-through one, so those stand on the page's background.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), out = name => path.join(root, 'public', name);
const svg = fs.readFileSync(path.join(root, '../build/icon.svg'), 'utf8');
const GROUND = '#111013';
/** Android may cut a circle as wide as 80% of the picture, so the blip takes 58% there. */
const ICONS = [['apple-touch-icon.png', 180, .68, GROUND], ['icon-192.png', 192, .58, GROUND], ['icon-512.png', 512, .58, GROUND], ['favicon.ico', 48, 1, null]];

/** One PNG inside an .ico file. */
const ico = (png, size) => {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = size; head[7] = size;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
};

app.whenReady().then(async () => {
  const page = new BrowserWindow({ show: false }).webContents;
  await page.loadURL('about:blank');
  for (const [name, size, share, ground] of ICONS) {
    const url = await page.executeJavaScript(`(async () => {
      const picture = new Image(); picture.src = ${JSON.stringify(`data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg width="1024" height="1024" '))}`)}; await picture.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: ${size}, height: ${size} }), c = canvas.getContext('2d'), w = ${size * share};
      if (${JSON.stringify(ground)}) { c.fillStyle = ${JSON.stringify(ground)}; c.fillRect(0, 0, ${size}, ${size}); }
      c.imageSmoothingQuality = 'high'; c.drawImage(picture, (${size} - w) / 2, (${size} - w) / 2, w, w);
      return canvas.toDataURL('image/png');
    })()`);
    const png = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(out(name), name.endsWith('.ico') ? ico(png, size) : png);
    console.log(name, `${size} px`);
  }
  app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });
