// Icons, fonts and effects: node test/toolbox.ts <empty folder>
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { findIcons, addFont, addEffect, EFFECTS, FONT_LIST, toolbox } from '../src/toolbox.ts';
import type { TestTool as Tool } from './types.ts';
const f = process.argv[2]!; fs.mkdirSync(f, { recursive: true });
for (const s of ['phone', 'map pin', 'shopping cart', 'clock', 'coffee', 'mail', 'arrow right', 'heart', 'menu', 'calendar']) { const w = findIcons(s); console.log(s, '→', w.map(i => i.name).join(', ')); assert(w[0]!.name.includes(s.split(' ')[0]!), s); assert(!/undefined|\[object/.test(w[0]!.middle)); }
assert.deepEqual(findIcons('qqzzx'), []); assert.deepEqual(findIcons(' '), []);
// An accent on its own must not come from the file "latin": the browser would then build "ń" from "n" and the accent instead of taking the ready letter from "latin-ext", and in Caveat, Fraunces and Baloo 2 the accent lands next to the letter.
for (const [s, c] of Object.entries(FONT_LIST)) for (const range of c.latin.split(', ')) { const [from, to = from] = range.slice(2).split('-').map(x => parseInt(x, 16)) as [number, number?]; assert(to < 0x300 || from > 0x36f, `${s}: ${range} in the file latin`); }
for (const s of Object.keys(FONT_LIST)) { addFont(f, s); const css = fs.readFileSync(path.join(f, 'fonts', `${s}.css`), 'utf8'); for (const [, u] of css.matchAll(/url\("([^"]+)"/g)) assert(fs.statSync(path.join(f, 'fonts', u!)).size > 5000); }
const w = await (toolbox(f)[0] as Tool).handler({ search: ['phone', 'qqzzx'] }); assert(w.content[0]!.text.includes('nothing matches'));
// Effects (after npm run build): the script and the licenses arrive unchanged, and a second big one brings a warning.
const made = path.join(import.meta.dirname, '..', 'src', 'assets', 'effects'), same = (a: string, b: string) => assert.deepEqual(fs.readFileSync(a), fs.readFileSync(b));
for (const [i, n] of Object.keys(EFFECTS).entries()) {
  const said = addEffect(f, n); assert(said.includes(`<script src="effects/${n}.js" defer></script>`), n); for (const x of [`${n}.js`, 'LICENSES.txt']) same(path.join(f, 'effects', x), path.join(made, x)); assert(fs.readFileSync(path.join(made, `${n}.js`), 'utf8').startsWith(`/*! Effect "${n}"`), n);
  assert(said.includes(`data-fx="${n}"`), n); assert.equal(said.includes('already has'), !!EFFECTS[n]!.big && i > 0, n); assert(!addEffect(path.join(f, n), n).includes('already has'), 'the same effect again is not a second one');
}
for (const x of ['@paper-design/shaders', 'Powered by Paper Shaders', 'cobe', 'react-dom', 'lucide-react', 'Watermelon', 'Magic UI']) assert(fs.readFileSync(path.join(made, 'LICENSES.txt'), 'utf8').includes(x), x);
// A photo gets a copy readable from the disk. Only pictures, and only from the project.
fs.mkdirSync(path.join(f, 'photos'), { recursive: true }); fs.writeFileSync(path.join(f, 'photos', 'Łódka 1.webp'), 'photo'); fs.writeFileSync(path.join(f, 'a.txt'), 'x'); fs.writeFileSync(path.join(path.dirname(path.resolve(f)), 'outside.webp'), 'x');
const effect = (toolbox(f)[2] as Tool).handler, lake = (await effect({ name: 'water', photo: './photos/Łódka 1.webp' })).content[0]!.text; assert(lake.includes('<script src="effects/photo-lodka-1.js" defer></script>'), lake);
const page: { fxPhotos?: Record<string, string> } = {}; new Function('window', fs.readFileSync(path.join(f, 'effects', 'photo-lodka-1.js'), 'utf8'))(page); assert.deepEqual(page.fxPhotos, { 'photos/Łódka 1.webp': `data:image/webp;base64,${btoa('photo')}` });
fs.writeFileSync(path.join(f, 'photos', 'lodka-1.png'), 'other'); for (const [photo, script] of [['photos/lodka-1.png', 'photo-lodka-1-2.js'], ['photos/Łódka 1.webp', 'photo-lodka-1.js']]) assert((await effect({ name: 'glass', photo })).content[0]!.text.includes(`effects/${script}"`), script);
for (const [photo, why] of [['photos/none.webp', /There is no/], ['../outside.webp', /inside the project/], ['a.txt', /isn't a picture/]] as [string, RegExp][]) { const r = await effect({ name: 'water', photo }); assert(r.isError); assert.match(r.content[0]!.text, why); }
// A page to look at in the Tester's browser, with deliberate faults.
fs.writeFileSync(path.join(f, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><title>Próba</title>${Object.keys(FONT_LIST).map(s => `<link rel="stylesheet" href="fonts/${s}.css">`).join('')}<style>body{margin:24px;font:18px sans-serif}p{margin:4px 0}.zle{color:#bbb}</style></head><body><h1>Próba</h1>${Object.values(FONT_LIST).map(c => `<p style="font-family:'${c.name}'"><b>${c.name}</b> Zażółć gęślą jaźń, ŁÓDŹ 0123</p>`).join('')}<p class="zle">Za jasny napis</p><input><svg viewBox="0 0 24 24" width="48" fill="none" stroke="currentColor" stroke-width="2">${findIcons('coffee')[0]!.middle}</svg></body></html>`);
console.log('OK', Object.keys(FONT_LIST).length, 'fonts');
