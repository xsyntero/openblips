// The border of the project folder: ../, absolute paths, a similar name next to it and a link leading outside.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { isInside } from '../src/team.ts';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'zespol-')), p = path.join(b, 'project'), o = path.join(b, 'proj-obok');
fs.mkdirSync(p); fs.mkdirSync(o); fs.symlinkSync(o, path.join(p, 'link'), 'junction');
const t = [['index.html', 1], ['a/b/nowy.js', 1], ['.', 1], [path.join(p, 'x.css'), 1], [p.toUpperCase() + '\\x.css', 1], ['../poza.txt', 0], ['a/../../poza.txt', 0], [path.join(o, 'x'), 0], ['link/x.txt', 0], ['link', 0], ['C:/Windows/win.ini', 0], ['..', 0], ['..nazwa.txt', 1], ['\\\\serwer\\udzial\\x', 0], ['D:x', 0]];
let bad = 0; for (const [s, holder] of t as [string, 0 | 1][]) { const w = isInside(p, s); if (w !== !!holder) { bad++; console.log('WRONG', s, w); } }
assert.equal(bad, 0); console.log(`OK, ${t.length} cases`);
