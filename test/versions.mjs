// Wersje, ZIP i zdjęcia bez okna: kopia, powrót, cofnięcie powrotu, zajęty folder, porządki, złe numery i złe pliki.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { execFileSync, spawn } from 'node:child_process';
import { Wersje } from '../src/versions.mjs'; import { zapiszZip } from '../src/zip.mjs'; import { zapiszZdjecia } from '../src/photos.mjs'; import { Archiwum } from '../src/archive.mjs';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'wersje-')), p = path.join(b, 'projekty', 'kot'), w = new Wersje(path.join(b, 'W'), { proby: 5 }), plik = path.join(p, 'index.html'), czytaj = () => fs.readFileSync(plik, 'utf8'), spij = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(p, 'photos'), { recursive: true }); fs.writeFileSync(plik, 'pierwsza'); fs.writeFileSync(path.join(p, 'photos', 'a.webp'), 'x');
assert.deepEqual(w.lista('kot'), []); await w.zapisz('kot', 'w5', p); await spij(15); fs.writeFileSync(plik, 'druga'); fs.writeFileSync(path.join(p, 'nowy.css'), 'x'); await w.zapisz('kot', 'w9', p); await spij(15);
assert.deepEqual(w.lista('kot'), ['w5', 'w9']);
fs.writeFileSync(plik, 'niedokończona'); const przed = await w.przywroc('kot', 'w5', p);
assert.equal(czytaj(), 'pierwsza'); assert(!fs.existsSync(path.join(p, 'nowy.css')) && fs.existsSync(path.join(p, 'photos', 'a.webp'))); assert.deepEqual(w.lista('kot'), ['w5', 'w9', przed]);
await spij(15); await w.przywroc('kot', przed, p); assert.equal(czytaj(), 'niedokończona'); assert(fs.existsSync(path.join(p, 'nowy.css')));
for (const zly of ['../projekty', 'w5/..', '_nowy', 'w77', '', 'w5x']) await assert.rejects(w.przywroc('kot', zly, p)); await assert.rejects(w.zapisz('kot', '../x', p)); assert.equal(czytaj(), 'niedokończona');
// zajęty folder: projekt zostaje nietknięty
const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},20000)'], { cwd: p }); await spij(400); await assert.rejects(w.przywroc('kot', 'w5', p)); assert.equal(czytaj(), 'niedokończona'); c.kill(); await spij(300);
// porządki: zostaje 15 najnowszych, a stan sprzed powrotu jest wśród nich
for (let i = 20; i < 38; i++) { await w.zapisz('kot', `w${i}`, p); await spij(12); } assert.equal(w.lista('kot').length, 15); assert.equal(w.lista('kot').at(-1), 'w37');
const ost = await w.przywroc('kot', 'w30', p); assert.equal(w.lista('kot').at(-1), ost); assert.equal(w.lista('kot').length, 15); assert(!fs.readdirSync(w.gdzie('kot')).some(x => x.startsWith('_')));
console.log('OK wersje');
{ // Usunięcie i przywrócenie projektu zabiera wersje ze sobą.
  const a = new Archiwum(path.join(b, 'A'), { proby: 5 }), j = path.join(b, 'kot.json'); fs.writeFileSync(j, '{}'); const n = await a.schowaj('kot', p, j, w.gdzie('kot')); assert(!w.jest('kot') && !fs.existsSync(p));
  await a.przywroc(n, path.join(b, 'projekty', 'kot-2'), path.join(b, 'kot-2.json'), w.gdzie('kot-2')); assert.equal(w.lista('kot-2').length, 15); assert.equal(w.lista('kot-2').at(-1), ost);
  const n2 = await a.schowaj('kot-2', path.join(b, 'projekty', 'kot-2'), path.join(b, 'kot-2.json'), w.gdzie('nie-ma')); await a.przywroc(n2, p, j, w.gdzie('nie-ma')); assert.equal(czytaj(), 'niedokończona'); console.log('OK archiwum z wersjami');
}
{ // ZIP: polskie i dziwne nazwy, nadpisanie, pusty projekt.
  fs.writeFileSync(path.join(p, 'zażółć gęślą.txt'), 'ź'); fs.writeFileSync(path.join(p, '@import.txt'), 'x'); fs.writeFileSync(path.join(p, '-x.txt'), 'x');
  const z = path.join(b, 'Mój projekt.zip'), cel = path.join(b, 'rozpakowane'); fs.writeFileSync(z, 'stary'); await zapiszZip(p, z); assert.equal(fs.readFileSync(z).toString('latin1', 0, 2), 'PK'); fs.mkdirSync(cel);
  execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${z}' -DestinationPath '${cel}'`]); const spis = d => fs.readdirSync(d, { recursive: true }).map(String).sort(); assert.deepEqual(spis(cel), spis(p));
  fs.mkdirSync(path.join(b, 'pusty')); await assert.rejects(zapiszZip(path.join(b, 'pusty'), path.join(b, 'pusty.zip'))); assert(!fs.existsSync(path.join(b, 'pusty.zip'))); await assert.rejects(zapiszZip(p, path.join(b, 'nie-ma', 'x.zip'))); console.log('OK zip');
}
{ // Zdjęcia: nazwy, duplikaty, pliki udające zdjęcia, limit.
  const dane = new Uint8Array(Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'), Buffer.alloc(40)])), mini = 'data:image/webp;base64,AAAA', q = path.join(b, 'q'); fs.mkdirSync(q);
  const r = zapiszZdjecia(q, [{ nazwa: 'Mój Łoś (1).JPG', dane, szer: 800, wys: 600, mini }, { nazwa: '..\\..\\zły.png', dane, szer: 'x', wys: 1e9, mini: 'javascript:1' }, { nazwa: 'moj los 1.png', dane, mini }, { nazwa: '???', dane, mini }, { nazwa: 'html.webp', dane: Buffer.from('<html>'.repeat(9)) }, null]);
  assert.deepEqual(r.map(x => x.plik), ['photos/moj-los-1.webp', 'photos/zly.webp', 'photos/moj-los-1-2.webp', 'photos/photo.webp']); assert.deepEqual([r[1].szer, r[1].wys, r[1].mini], [1, 10000, null]); assert.equal(fs.readdirSync(path.join(q, 'photos')).length, 4);
  assert.equal(zapiszZdjecia(q, Array(12).fill({ nazwa: 'a.png', dane, mini })).length, 8); assert.deepEqual(zapiszZdjecia(q, undefined), []); assert.deepEqual(zapiszZdjecia(q, 'x'), []); console.log('OK zdjęcia');
}
