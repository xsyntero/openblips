// The archive: moved together or not at all, a busy folder, a missing folder, restoring.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
import { Archive } from '../src/archive.ts';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'arch-')), a = new Archive(path.join(b, 'A'), { attempts: 5 }), f = path.join(b, 'p1'), j = path.join(b, 'p1.json'), ls = (d: string) => fs.readdirSync(d).sort();
const make = () => { fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'index.html'), 'x'); fs.writeFileSync(j, '{}'); };
make(); const n = await a.stash('p1', f, j); assert(!fs.existsSync(f) && !fs.existsSync(j)); assert.deepEqual(ls(path.join(b, 'A', n)), ['pliki', 'rozmowa.json']);
make(); const n2 = await a.stash('p1', f, j); assert.notEqual(n, n2);
await a.restoreItem(n, f, j); assert(fs.existsSync(path.join(f, 'index.html')) && fs.existsSync(j)); assert(!fs.existsSync(path.join(b, 'A', n)));
// a process with its working directory in the project blocks the move: nothing may come apart
const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},20000)'], { cwd: f }); await new Promise(r => setTimeout(r, 400));
await assert.rejects(a.stash('p1', f, j)); assert(fs.existsSync(path.join(f, 'index.html')) && fs.existsSync(j));
const dl = new Archive(path.join(b, 'A')); setTimeout(() => c.kill(), 600); const n3 = await dl.stash('p1', f, j); assert(!fs.existsSync(f)); await a.restoreItem(n3, f, j);
fs.renameSync(j, `${j}x`); await assert.rejects(a.stash('p1', f, j)); assert(fs.existsSync(path.join(f, 'index.html'))); fs.renameSync(`${j}x`, j);
fs.renameSync(f, `${f}x`); const n4 = await a.stash('p1', f, j); assert.deepEqual(ls(path.join(b, 'A', n4)), ['rozmowa.json']); await a.restoreItem(n4, f, j); assert(fs.existsSync(j) && !fs.existsSync(f));
console.log('OK archive');
{ // The archive list: names, order, damaged and foreign entries, an attempt to leave the folder.
  const k = path.join(b, 'L'), l = new Archive(k), entry = (n: string, t: string) => { fs.mkdirSync(path.join(k, n), { recursive: true }); fs.writeFileSync(path.join(k, n, 'rozmowa.json'), t); };
  assert.deepEqual(l.list(), []);
  entry('stary_2026-12-01_100000', '{"stan":{"tytul":"Stary","nazwa":null}}'); entry('nowy-2_2026-12-30_235959-2', '{"stan":{"nazwa":"Nowy"}}'); entry('zly_2026-12-30_120000', '{ucięte'); entry('przed-zapisem', '{}'); fs.mkdirSync(path.join(k, 'pusty_2026-12-30_120000'));
  assert.deepEqual(l.list().map(x => x.name), ['Nowy', 'Stary']); assert.equal(l.id('nowy-2_2026-12-30_235959-2'), 'nowy-2');
  for (const x of ['../A', '..', '', 'pusty_2026-12-30_120000', '../L/stary_2026-12-01_100000']) assert.equal(l.id(x), null);
  console.log('OK archive list');
}
