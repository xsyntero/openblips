// The code stays fully typed: no way around the types and no JavaScript of our own. A new exception needs a reason in the code and a line in EXCEPTIONS.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
const ROOT = path.join(import.meta.dirname, '..'), FOLDERS = ['src', 'renderer', 'effects', 'test', 'scripts', 'build'];
/** Made by the build or taken whole from a library. */
const NOT_OURS = ['src/window/dist', 'src/assets'];
/** `path: the exact line` of a place where a shortcut is allowed. */
const EXCEPTIONS: string[] = [];
const SHORTCUTS: [name: string, pattern: RegExp][] = [['any', /(?::|\bas|[<|&,(=]|=>)\s*any\b(?!\s*[:(]|\s+[a-z])|\bany\s*(?:\[\]|>)/], ['@ts-…', /@ts-(?:ignore|expect-error|nocheck)/], ['as unknown as', /\bas\s+unknown\s+as\b/]];
const found: string[] = []; let count = 0;
const look = (text: string, where: string) => text.split(/\r?\n/).forEach((l, i) => { for (const [name, pattern] of SHORTCUTS) if (pattern.test(l) && !EXCEPTIONS.includes(`${where}: ${l.trim()}`)) found.push(`${where}:${i + 1} ${name}`); });
const walk = (folder: string) => { for (const f of fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true })) { const p = `${folder}/${f.name}`; if (NOT_OURS.includes(p)) continue; if (f.isDirectory()) walk(p); else if (/\.[cm]?jsx?$/.test(f.name)) found.push(`${p} is JavaScript`); else if (/\.tsx?$/.test(f.name) && p !== 'test/no-shortcuts.ts') { count++; look(fs.readFileSync(path.join(ROOT, p), 'utf8'), p); } } };
// The search itself works: it finds the shortcuts and leaves ordinary words alone.
for (const bad of ['(x: any) =>', 'x as any', 'any[]', 'Record<string, any>', 'Promise<any>', '// @ts-ignore', 'x as unknown as Y']) { look(bad, 'sample'); assert.equal(found.length > 0, true, bad); found.length = 0; }
look("// the same rights as any other program\nconst t = 'Is there any way?';", 'sample'); assert.equal(found.length, 0);
for (const f of FOLDERS) walk(f); for (const f of fs.readdirSync(ROOT)) if (/\.ts$/.test(f)) { count++; look(fs.readFileSync(path.join(ROOT, f), 'utf8'), f); } else if (/\.[cm]?jsx?$/.test(f)) found.push(`${f} is JavaScript`);
assert.deepEqual(found, []); console.log(`OK, ${count} files`);
