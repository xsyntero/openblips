// Ikony i czcionki: node test/toolbox.mjs <pusty folder>
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { znajdzIkony, dodajCzcionke, CZCIONKI, pomoce } from '../src/toolbox.mjs';
const f = process.argv[2]; fs.mkdirSync(f, { recursive: true });
for (const s of ['phone', 'map pin', 'shopping cart', 'clock', 'coffee', 'mail', 'arrow right', 'heart', 'menu', 'calendar']) { const w = znajdzIkony(s); console.log(s, '→', w.map(i => i.nazwa).join(', ')); assert(w[0].nazwa.includes(s.split(' ')[0]), s); assert(!/undefined|\[object/.test(w[0].srodek)); }
assert.deepEqual(znajdzIkony('qqzzx'), []); assert.deepEqual(znajdzIkony(' '), []);
for (const s of Object.keys(CZCIONKI)) { dodajCzcionke(f, s); const css = fs.readFileSync(path.join(f, 'fonts', `${s}.css`), 'utf8'); for (const [, u] of css.matchAll(/url\("([^"]+)"/g)) assert(fs.statSync(path.join(f, 'fonts', u)).size > 5000); }
const w = await pomoce(f)[0].handler({ szukaj: ['phone', 'qqzzx'] }); assert(w.content[0].text.includes('nothing matches'));
// Strona do obejrzenia w przeglądarce Testera, z celowymi usterkami.
fs.writeFileSync(path.join(f, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><title>Próba</title>${Object.keys(CZCIONKI).map(s => `<link rel="stylesheet" href="fonts/${s}.css">`).join('')}<style>body{margin:24px;font:18px sans-serif}p{margin:4px 0}.zle{color:#bbb}</style></head><body><h1>Próba</h1>${Object.values(CZCIONKI).map(c => `<p style="font-family:'${c.nazwa}'"><b>${c.nazwa}</b> Zażółć gęślą jaźń, ŁÓDŹ 0123</p>`).join('')}<p class="zle">Za jasny napis</p><input><svg viewBox="0 0 24 24" width="48" fill="none" stroke="currentColor" stroke-width="2">${znajdzIkony('coffee')[0].srodek}</svg></body></html>`);
console.log('OK', Object.keys(CZCIONKI).length, 'czcionek');
