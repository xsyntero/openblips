// A copy of the project as a ZIP file: names in any alphabet, whatever the language of Windows. Unpacked by Windows itself, so the file is read by another program than the one that wrote it.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { randomBytes } from 'node:crypto';
import { saveZip } from '../src/zip.ts';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-')), p = path.join(b, 'project'), zip = path.join(b, 'Гра 遊戲.zip');
const files: Record<string, string | Buffer> = {
  'index.html': '<h1>ok</h1>', 'zażółć gęślą.txt': 'polski', 'привіт.txt': 'українська', 'こんにちは.txt': '日本語', '한국어.txt': '한국어', 'ไทย.txt': 'ไทย', 'مرحبا.txt': 'عربي', 'ελληνικά.txt': 'ελληνικά', '🎮 gra.txt': '🎮', 'cafe\u0301.txt': 'an accent as a separate character',
  'папка/вкладена/画像.svg': '<svg/>', '@at.txt': 'at', '-dash.txt': 'dash', '.hidden': 'hidden', 'empty.txt': '', 'noise.bin': randomBytes(3_000_000), 'repeated.txt': 'the same again '.repeat(200_000),
};
for (const [n, t] of Object.entries(files)) { const f = path.join(p, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); } fs.mkdirSync(path.join(p, 'порожня'));
const when = new Date(2026, 4, 17, 13, 45, 20); fs.utimesSync(path.join(p, 'index.html'), when, when);
const index = (d: string) => fs.readdirSync(d, { recursive: true }).map(String).sort();
await saveZip(p, zip);
const out = path.join(b, 'out'); execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${out}'`]);
assert.deepEqual(index(out), index(p)); for (const [n, t] of Object.entries(files)) assert(fs.readFileSync(path.join(out, n)).equals(Buffer.from(t)), n);
assert.equal(+fs.statSync(path.join(out, 'index.html')).mtime, +when); assert(fs.statSync(zip).size < 3_200_000, 'text is compressed');
// A folder that leads back to the project would never end, and a copy saved inside the project must not pack itself.
fs.symlinkSync(p, path.join(p, 'loop'), 'junction'); const inside = path.join(p, 'папка', 'copy.zip'); await saveZip(p, inside); assert(fs.statSync(inside).size < 3_200_000); assert.deepEqual(fs.readdirSync(path.dirname(inside)).sort(), ['copy.zip', 'вкладена'].sort());
fs.unlinkSync(path.join(p, 'loop')); fs.rmSync(b, { recursive: true }); console.log('OK zip');
