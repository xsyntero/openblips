// Szukanie i przypinanie projektów, bez okna: node test/szukaj.mjs
import assert from 'node:assert/strict'; import { prosto, fragment } from '../src/szukaj.mjs'; import { naListe, poKolei } from '../okno/kolejnosc.js';
assert.equal(prosto('ŻÓŁĆ Łoś İ'), prosto('zolc los i').slice(0, 9) + prosto('İ')); assert.equal(prosto('Zażółć 🎉 ok').length, 'Zażółć 🎉 ok'.length);
const w = [{ t: 'ja', tekst: 'Zrób stronę o żółwiach' }, { t: 'kroki', tekst: 'żółw w krokach' }, { t: 'wiad', tekst: `${'słowo '.repeat(20)}i tutaj jest ŻÓŁW, a potem\n\njeszcze ${'dalej '.repeat(30)}` }];
const f = fragment(w, 'zolw'); assert.match(f, /^….*ŻÓŁW.*…$/); assert(!f.includes('\n')); assert(f.length < 120); assert.equal(fragment(w.slice(0, 2), 'żółwiach'), 'Zrób stronę o żółwiach'); assert.equal(fragment(w, 'krokach'), null); assert.equal(fragment(w, 'z'), null); assert.equal(fragment(w, '(.*'), null);
const p = { a: { id: 'a', zmieniono: 3 }, b: { id: 'b', zmieniono: 1, przypiety: true }, c: { id: 'c', zmieniono: 2, przypiety: true } }; assert.deepEqual(naListe(p).map(x => x.id), ['c', 'b', 'a']); assert.deepEqual(poKolei(p).map(x => x.id), ['a', 'c', 'b']);
console.log('OK szukanie');
