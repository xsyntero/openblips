// Archiwum: przeniesienie razem albo wcale, zajęty folder, brak folderu, przywracanie.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
import { Archiwum } from '../src/archiwum.mjs';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'arch-')), a = new Archiwum(path.join(b, 'A'), { proby: 5 }), f = path.join(b, 'p1'), j = path.join(b, 'p1.json'), ls = d => fs.readdirSync(d).sort();
const zrob = () => { fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'index.html'), 'x'); fs.writeFileSync(j, '{}'); };
zrob(); const n = await a.schowaj('p1', f, j); assert(!fs.existsSync(f) && !fs.existsSync(j)); assert.deepEqual(ls(path.join(b, 'A', n)), ['pliki', 'rozmowa.json']);
zrob(); const n2 = await a.schowaj('p1', f, j); assert.notEqual(n, n2);
await a.przywroc(n, f, j); assert(fs.existsSync(path.join(f, 'index.html')) && fs.existsSync(j)); assert(!fs.existsSync(path.join(b, 'A', n)));
// proces z katalogiem roboczym w projekcie blokuje przeniesienie: nic nie może się rozdzielić
const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},20000)'], { cwd: f }); await new Promise(r => setTimeout(r, 400));
await assert.rejects(a.schowaj('p1', f, j)); assert(fs.existsSync(path.join(f, 'index.html')) && fs.existsSync(j));
const dl = new Archiwum(path.join(b, 'A')); setTimeout(() => c.kill(), 600); const n3 = await dl.schowaj('p1', f, j); assert(!fs.existsSync(f)); await a.przywroc(n3, f, j);
fs.renameSync(j, `${j}x`); await assert.rejects(a.schowaj('p1', f, j)); assert(fs.existsSync(path.join(f, 'index.html'))); fs.renameSync(`${j}x`, j);
fs.renameSync(f, `${f}x`); const n4 = await a.schowaj('p1', f, j); assert.deepEqual(ls(path.join(b, 'A', n4)), ['rozmowa.json']); await a.przywroc(n4, f, j); assert(fs.existsSync(j) && !fs.existsSync(f));
console.log('OK archiwum');
{ // Lista archiwum: nazwy, kolejność, uszkodzone i obce wpisy, próba wyjścia poza folder.
  const k = path.join(b, 'L'), l = new Archiwum(k), wpis = (n, t) => { fs.mkdirSync(path.join(k, n), { recursive: true }); fs.writeFileSync(path.join(k, n, 'rozmowa.json'), t); };
  assert.deepEqual(l.lista(), []);
  wpis('stary_2026-12-01_100000', '{"stan":{"tytul":"Stary","nazwa":null}}'); wpis('nowy-2_2026-12-30_235959-2', '{"stan":{"nazwa":"Nowy"}}'); wpis('zly_2026-12-30_120000', '{ucięte'); wpis('przed-zapisem', '{}'); fs.mkdirSync(path.join(k, 'pusty_2026-12-30_120000'));
  assert.deepEqual(l.lista().map(x => x.nazwa), ['Nowy', 'Stary']); assert.equal(l.id('nowy-2_2026-12-30_235959-2'), 'nowy-2');
  for (const x of ['../A', '..', '', 'pusty_2026-12-30_120000', '../L/stary_2026-12-01_100000']) assert.equal(l.id(x), null);
  console.log('OK lista archiwum');
}
