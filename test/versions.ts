// Versions, ZIP and photos without a window: a copy, going back, undoing it, a busy folder, cleaning up, bad numbers and bad files.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { execFileSync, spawn } from 'node:child_process';
import { Versions } from '../src/versions.ts'; import { saveZip } from '../src/zip.ts'; import { savePhotos } from '../src/photos.ts'; import { Archive } from '../src/archive.ts';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-')), p = path.join(b, 'projekty', 'kot'), w = new Versions(path.join(b, 'W'), { attempts: 5 }), file = path.join(p, 'index.html'), read = () => fs.readFileSync(file, 'utf8'), sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(p, 'photos'), { recursive: true }); fs.writeFileSync(file, 'first'); fs.writeFileSync(path.join(p, 'photos', 'a.webp'), 'x');
assert.deepEqual(w.list('kot'), []); await w.save('kot', 'w5', p); await sleep(15); fs.writeFileSync(file, 'druga'); fs.writeFileSync(path.join(p, 'nowy.css'), 'x'); await w.save('kot', 'w9', p); await sleep(15);
assert.deepEqual(w.list('kot'), ['w5', 'w9']);
fs.writeFileSync(file, 'niedokończona'); const before = await w.restoreItem('kot', 'w5', p);
assert.equal(read(), 'first'); assert(!fs.existsSync(path.join(p, 'nowy.css')) && fs.existsSync(path.join(p, 'photos', 'a.webp'))); assert.deepEqual(w.list('kot'), ['w5', 'w9', before]);
await sleep(15); await w.restoreItem('kot', before, p); assert.equal(read(), 'niedokończona'); assert(fs.existsSync(path.join(p, 'nowy.css')));
for (const invalid of ['../projekty', 'w5/..', '_new', 'w77', '', 'w5x']) await assert.rejects(w.restoreItem('kot', invalid, p)); await assert.rejects(w.save('kot', '../x', p)); assert.equal(read(), 'niedokończona');
// a busy folder: the project stays untouched
const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},20000)'], { cwd: p }); await sleep(400); await assert.rejects(w.restoreItem('kot', 'w5', p)); assert.equal(read(), 'niedokończona'); c.kill(); await sleep(300);
// cleaning up: the 15 newest stay, and the state before going back is among them
for (let i = 20; i < 38; i++) { await w.save('kot', `w${i}`, p); await sleep(12); } assert.equal(w.list('kot').length, 15); assert.equal(w.list('kot').at(-1), 'w37');
const last = await w.restoreItem('kot', 'w30', p); assert.equal(w.list('kot').at(-1), last); assert.equal(w.list('kot').length, 15); assert(!fs.readdirSync(w.where('kot')).some(x => x.startsWith('_')));
console.log('OK versions');
{ // Deleting and restoring a project takes the versions with it.
  const a = new Archive(path.join(b, 'A'), { attempts: 5 }), j = path.join(b, 'kot.json'); fs.writeFileSync(j, '{}'); const n = await a.stash('kot', p, j, w.where('kot')); assert(!w.has('kot') && !fs.existsSync(p));
  await a.restoreItem(n, path.join(b, 'projekty', 'kot-2'), path.join(b, 'kot-2.json'), w.where('kot-2')); assert.equal(w.list('kot-2').length, 15); assert.equal(w.list('kot-2').at(-1), last);
  const n2 = await a.stash('kot-2', path.join(b, 'projekty', 'kot-2'), path.join(b, 'kot-2.json'), w.where('nie-ma')); await a.restoreItem(n2, p, j, w.where('nie-ma')); assert.equal(read(), 'niedokończona'); console.log('OK archive with versions');
}
{ // ZIP: Polish and odd names, overwriting, an empty project.
  fs.writeFileSync(path.join(p, 'zażółć gęślą.txt'), 'ź'); fs.writeFileSync(path.join(p, '@import.txt'), 'x'); fs.writeFileSync(path.join(p, '-x.txt'), 'x');
  const z = path.join(b, 'Mój projekt.zip'), target = path.join(b, 'unpacked'); fs.writeFileSync(z, 'oldPath'); await saveZip(p, z); assert.equal(fs.readFileSync(z).toString('latin1', 0, 2), 'PK'); fs.mkdirSync(target);
  execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${z}' -DestinationPath '${target}'`]); const index = (d: string) => fs.readdirSync(d, { recursive: true }).map(String).sort(); assert.deepEqual(index(target), index(p));
  fs.mkdirSync(path.join(b, 'empty')); await assert.rejects(saveZip(path.join(b, 'empty'), path.join(b, 'pusty.zip'))); assert(!fs.existsSync(path.join(b, 'pusty.zip'))); await assert.rejects(saveZip(p, path.join(b, 'nie-ma', 'x.zip'))); console.log('OK zip');
}
{ // Photos: names, duplicates, files pretending to be photos, the limit.
  const data = new Uint8Array(Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'), Buffer.alloc(40)])), mini = 'data:image/webp;base64,AAAA', q = path.join(b, 'q'); fs.mkdirSync(q);
  const r = savePhotos(q, [{ name: 'Mój Łoś (1).JPG', data, width: 800, height: 600, mini }, { name: '..\\..\\zły.png', data, width: 'x' as never, height: 1e9, mini: 'javascript:1' }, { name: 'moj los 1.png', data, mini }, { name: '???', data, mini }, { name: 'html.webp', data: Buffer.from('<html>'.repeat(9)) }, null as never]);
  assert.deepEqual(r.map(x => x.file), ['photos/moj-los-1.webp', 'photos/zly.webp', 'photos/moj-los-1-2.webp', 'photos/photo.webp']); assert.deepEqual([r[1]!.width, r[1]!.height, r[1]!.mini], [1, 10000, null]); assert.equal(fs.readdirSync(path.join(q, 'photos')).length, 4);
  assert.equal(savePhotos(q, Array(12).fill({ name: 'a.png', data, mini })).length, 8); assert.deepEqual(savePhotos(q, undefined), []); assert.deepEqual(savePhotos(q, 'x' as never), []); console.log('OK photos');
}
