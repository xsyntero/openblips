// How much the first screen weighs after compression: the page, styles, scripts, fonts and the one picture in the window. Run after `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 300;
const dist = path.join(import.meta.dirname, '../dist');
const kb = bytes => Math.round(bytes / 102.4) / 10;
const plain = file => kb(fs.statSync(path.join(dist, file)).size), packed = file => kb(gzipSync(fs.readFileSync(path.join(dist, file))).length);
const assets = fs.readdirSync(path.join(dist, 'assets')).map(f => `assets/${f}`);
const font = subset => assets.find(f => f.startsWith(`assets/onest-${subset}-wght-normal`));

let over = false;
for (const [page, fonts] of [['index.html', ['latin']], ['pl/index.html', ['latin', 'latin-ext']]]) {
  const files = [[page, packed], ...assets.filter(f => /\.(css|js)$/.test(f)).map(f => [f, packed]), ...fonts.map(f => [font(f), plain]), ['made/snail-mail-1120.webp', plain]];
  const sizes = files.map(([file, size]) => ({ file, KB: size(file) })), total = Math.round(sizes.reduce((sum, s) => sum + s.KB, 0) * 10) / 10;
  console.table(sizes);
  console.log(`${page}: ${total} KB of ${LIMIT} KB`);
  over ||= total > LIMIT;
}
process.exitCode = over ? 1 : 0;
