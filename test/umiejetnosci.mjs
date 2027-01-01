// Skille agentów: gotowe z aplikacji i własne z folderu użytkownika. Bez okna i bez Claude: node test/umiejetnosci.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Umiejetnosci, GOTOWE, czytajOpis } from '../src/umiejetnosci.mjs'; import { ROLE } from '../src/zestawy.mjs'; import { Agenci } from '../src/agenci.mjs'; import { Zespol } from '../src/zespol.mjs'; import { JEZYKI } from '../src/jezyki.mjs';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skille-')), nowy = (n, pliki) => { const d = path.join(tmp, n); for (const [p, t] of Object.entries(pliki)) { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), t); } return d; };
const u = new Umiejetnosci(path.join(tmp, 'moje'));

// Gotowe: każdy ma plik z nazwą, opisem i treścią, napisy w obu językach i agenta, który go dostaje. Role nie wskazują na coś, czego nie ma.
assert(Object.keys(GOTOWE).length >= 10); for (const [id, g] of Object.entries(GOTOWE)) { assert(g.opis.length > 30 && g.opis.length < 240, id); assert(u.tekst(id).length > 600, `${id}: za krótki`); assert(!u.tekst(id).startsWith('---')); for (const J of Object.values(JEZYKI)) assert(J.skille[id]?.[0] && J.skille[id]?.[1], `${id}: brak napisu`); }
for (const J of Object.values(JEZYKI)) assert.deepEqual(Object.keys(J.skille).sort(), Object.keys(GOTOWE).sort());
for (const [k, r] of Object.entries(ROLE)) { assert(r.umiejetnosci.length, k); for (const id of r.umiejetnosci) assert(GOTOWE[id], `${k}: ${id}`); } const uzyte = new Set(Object.values(ROLE).flatMap(r => r.umiejetnosci)); for (const id of Object.keys(GOTOWE)) assert(uzyte.has(id), `nikt nie dostaje ${id}`);
console.log('OK gotowe skille:', Object.keys(GOTOWE).length);

// Opis na górze pliku, także z końcami linii z Windowsa, w cudzysłowie i zawinięty na kilka linii.
assert.deepEqual(czytajOpis('---\r\nname: my-skill\r\ndescription: "Does: things"\r\n---\r\n# Hi\r\n'), { nazwa: 'my-skill', opis: 'Does: things', tresc: '# Hi' });
assert.equal(czytajOpis('---\nname: a\ndescription: >\n  first line\n  second line\nlicense: MIT\n---\nx').opis, 'first line second line'); assert.deepEqual(czytajOpis('# Bez opisu\ntekst'), { nazwa: null, opis: null, tresc: '# Bez opisu\ntekst' });
// Własny: kopia w danych aplikacji, więc działa po skasowaniu oryginału.
const zrodlo = nowy('Mój styl', { 'SKILL.md': '---\nname: my-style\ndescription: How my pages look.\n---\nUse lime green.', 'wzory/kolory.md': '#b4d440', 'logo.png': '\x89PNG\0\0' }), w = u.dodaj(zrodlo); assert(w.id.startsWith('m-')); fs.rmSync(zrodlo, { recursive: true });
assert.deepEqual(u.lista().map(x => [x.id, x.nazwa, x.opis]), [[w.id, 'my-style', 'How my pages look.']]); assert.equal(u.tekst(w.id), 'Use lime green.'); assert.deepEqual(u.pliki(w.id), ['logo.png', 'wzory/kolory.md']); assert.equal(u.tekst(w.id, 'wzory/kolory.md'), '#b4d440');
for (const zly of ['../../x', 'C:/Windows/win.ini', 'nie-ma.md', 'logo.png', '..', '']) if (zly) assert.equal(u.tekst(w.id, zly), null, zly); assert.equal(u.tekst('nie-ma'), null); assert.equal(u.tekst('../moje'), null);
// Czego nie przyjmuje i dlaczego.
assert.equal(u.dodaj(nowy('pusty', { 'a.txt': 'x' })).powod, 'brakPliku'); assert.equal(u.dodaj(path.join(tmp, 'nie-ma')).powod, 'brakPliku'); assert.equal(u.dodaj(nowy('pusta tresc', { 'SKILL.md': '---\nname: x\n---\n' })).powod, 'pusty'); assert.equal(u.dodaj(nowy('wielki', { 'SKILL.md': 'x'.repeat(50), 'duzy.bin': 'x'.repeat(6e6) })).powod, 'zaDuzy'); assert.equal(u.dodaj(nowy('tlum', Object.fromEntries([['SKILL.md', 'x'], ...Array.from({ length: 320 }, (_, i) => [`p/${i}.txt`, 'x'])]))).powod, 'zaDuzy');
assert.equal(fs.readdirSync(path.join(tmp, 'moje')).length, 1, 'po odrzuconym skillu zostały pliki'); const bez = u.dodaj(nowy('Bez nazwy', { 'skill.md': '# Just text\nDo it well.' })); assert.equal(u.lista().find(x => x.id === bez.id).nazwa, 'Bez nazwy');
// Usunięty znika z listy, ale leży w archiwum, a agent, który go miał, dalej działa.
const a = new Agenci({}, () => {}, { skille: () => u.znane() }); assert(a.zmien('budowniczy', { umiejetnosci: [w.id, 'forms', 'nie-ma', w.id, 7] })); assert.deepEqual(a.role().budowniczy.umiejetnosci, ['forms', w.id]); assert.equal(a.dlaOkna().budowniczy.zmieniony, true);
assert(u.usun(w.id)); assert.equal(u.usun(w.id), false); assert.equal(u.usun('forms'), false); assert(!u.lista().some(x => x.id === w.id)); assert.equal(fs.readdirSync(path.join(tmp, 'moje', '_archive')).length, 1); assert.deepEqual(a.role().budowniczy.umiejetnosci, ['forms']);
assert(a.zmien('budowniczy', { umiejetnosci: [...ROLE.budowniczy.umiejetnosci].reverse() })); assert.equal(a.dlaOkna().budowniczy.zmieniony, false, 'zalecany zestaw w innej kolejności to dalej zalecany'); a.zmien('tester', { umiejetnosci: [] }); assert.deepEqual(a.role().tester.umiejetnosci, []); a.zmien('tester', { umiejetnosci: null }); assert.deepEqual(a.role().tester.umiejetnosci, ROLE.tester.umiejetnosci);
console.log('OK własne skille');

// Agent widzi w poleceniu spis swoich skilli, a treść czyta narzędziem. Cudzego ani wyłączonego nie dostanie.
const folder = nowy('projekt', { 'index.html': 'x' }), z = new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij() {}, role: () => a.role(), umiejetnosci: u });
a.zmien('budowniczy', { umiejetnosci: ['forms', bez.id] }); const spis = z.oUmiejetnosciach('budowniczy'); assert.match(spis, /"umiejetnosc"/); assert.match(spis, /- forms: /); assert(spis.includes(`- ${bez.id}: Bez nazwy`)); assert(!spis.includes('- charts:')); assert(!spis.includes('Just text'));
const czytaj = async (rola, arg) => { const t = z.narzedziaSkilli(rola).find(x => x.name === 'umiejetnosc'), r = await t.handler(arg); return r.isError ? null : r.content[0].text; };
assert.match(await czytaj('budowniczy', { nazwa: 'forms' }), /label/i); assert.match(await czytaj('budowniczy', { nazwa: bez.id }), /Do it well/); assert.equal(await czytaj('budowniczy', { nazwa: 'game-feel' }), null); a.zmien('grafik', { umiejetnosci: [] }); assert.equal(z.oUmiejetnosciach('grafik'), ''); assert.deepEqual(z.narzedziaSkilli('grafik'), []);
fs.rmSync(tmp, { recursive: true }); console.log('OK skille');
