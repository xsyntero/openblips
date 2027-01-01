// Icons, fonts and effects: node test/toolbox.mjs <empty folder>
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { findIcons, addFont, addEffect, EFFECTS, FONT_LIST, toolbox } from '../src/toolbox.mjs';
const f = process.argv[2]; fs.mkdirSync(f, { recursive: true });
for (const s of ['phone', 'map pin', 'shopping cart', 'clock', 'coffee', 'mail', 'arrow right', 'heart', 'menu', 'calendar']) { const w = findIcons(s); console.log(s, '→', w.map(i => i.name).join(', ')); assert(w[0].name.includes(s.split(' ')[0]), s); assert(!/undefined|\[object/.test(w[0].middle)); }
assert.deepEqual(findIcons('qqzzx'), []); assert.deepEqual(findIcons(' '), []);
for (const s of Object.keys(FONT_LIST)) { addFont(f, s); const css = fs.readFileSync(path.join(f, 'fonts', `${s}.css`), 'utf8'); for (const [, u] of css.matchAll(/url\("([^"]+)"/g)) assert(fs.statSync(path.join(f, 'fonts', u)).size > 5000); }
const w = await toolbox(f)[0].handler({ search: ['phone', 'qqzzx'] }); assert(w.content[0].text.includes('nothing matches'));
// Effects: both files arrive unchanged, the instruction names them, and the second effect brings a warning.
for (const [i, n] of Object.keys(EFFECTS).entries()) {
  const said = addEffect(f, n); for (const end of ['css', 'js']) { assert(said.includes(`effects/${n}.${end}`), n); assert.deepEqual(fs.readFileSync(path.join(f, 'effects', `${n}.${end}`)), fs.readFileSync(path.join(import.meta.dirname, '..', 'src', 'assets', 'effects', `${n}.${end}`))); }
  assert(said.includes(`data-fx="${n}"`), n); assert.equal(said.includes('already has'), i > 0, n); assert(!addEffect(path.join(f, n), n).includes('already has'), 'the same effect again is not a second one');
}
assert((await toolbox(f)[2].handler({ name: 'light' })).content[0].text.includes('--fx-light'));
// A page to look at in the Tester's browser, with deliberate faults.
fs.writeFileSync(path.join(f, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><title>Próba</title>${Object.keys(FONT_LIST).map(s => `<link rel="stylesheet" href="fonts/${s}.css">`).join('')}<style>body{margin:24px;font:18px sans-serif}p{margin:4px 0}.zle{color:#bbb}</style></head><body><h1>Próba</h1>${Object.values(FONT_LIST).map(c => `<p style="font-family:'${c.name}'"><b>${c.name}</b> Zażółć gęślą jaźń, ŁÓDŹ 0123</p>`).join('')}<p class="zle">Za jasny napis</p><input><svg viewBox="0 0 24 24" width="48" fill="none" stroke="currentColor" stroke-width="2">${findIcons('coffee')[0].middle}</svg></body></html>`);
console.log('OK', Object.keys(FONT_LIST).length, 'fonts');
