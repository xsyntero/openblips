// Granica folderu projektu: ../, ścieżki bezwzględne, podobna nazwa obok i dowiązanie prowadzące na zewnątrz.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert';
import { wFolderze } from '../src/zespol.mjs';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'zespol-')), p = path.join(b, 'proj'), o = path.join(b, 'proj-obok');
fs.mkdirSync(p); fs.mkdirSync(o); fs.symlinkSync(o, path.join(p, 'link'), 'junction');
const t = [['index.html', 1], ['a/b/nowy.js', 1], ['.', 1], [path.join(p, 'x.css'), 1], [p.toUpperCase() + '\\x.css', 1], ['../poza.txt', 0], ['a/../../poza.txt', 0], [path.join(o, 'x'), 0], ['link/x.txt', 0], ['link', 0], ['C:/Windows/win.ini', 0], ['..', 0], ['..nazwa.txt', 1], ['\\\\serwer\\udzial\\x', 0], ['D:x', 0]];
let zle = 0; for (const [s, ma] of t) { const w = wFolderze(p, s); if (w !== !!ma) { zle++; console.log('ŹLE', s, w); } }
console.log(zle ? `błędów: ${zle}` : `OK, ${t.length} przypadków`);
