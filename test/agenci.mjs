// Agenci użytkownika bez okna i bez Claude: zapis zmian, sito na dziwne dane, kontrast kolorów i zmiana zespołu w silniku. node test/agenci.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Agenci, MAKS_WLASNYCH } from '../src/agenci.mjs'; import { ROLE } from '../src/zestawy.mjs'; import { KOLORY, GLOWY, WYGLAD_ROLI } from '../src/wyglad.mjs'; import { JEZYKI } from '../src/jezyki.mjs'; import { Zespol } from '../src/zespol.mjs';

// Kontrast imion i widoczność na tłach obu motywów (styl.css: okno, bok, uniesione).
const jasnosc = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; }, kontrast = (a, b) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
for (const [n, [, jasny, ciemny]] of Object.entries(KOLORY)) { for (const t of ['#ffffff', '#f5f4f7', '#f7f6f9']) assert(kontrast(jasny, t) >= 4.5, `${n} na ${t}: ${kontrast(jasny, t).toFixed(2)}`); for (const t of ['#1c1b1e', '#161518', '#262529', '#2f2d33']) assert(kontrast(ciemny, t) >= 4.5, `${n} na ${t}: ${kontrast(ciemny, t).toFixed(2)}`); }
for (const J of Object.values(JEZYKI)) { assert.deepEqual(Object.keys(J.kolory), Object.keys(KOLORY)); assert.deepEqual(Object.keys(J.glowy), GLOWY); assert.deepEqual(Object.keys(J.role), Object.keys(WYGLAD_ROLI)); }

let zapisy = 0; const u = {}, a = new Agenci(u, () => zapisy++);
assert.deepEqual(Object.fromEntries(Object.entries(a.role()).map(([k, r]) => [k, [r.nazwa, r.model, r.effort, r.prompt]])), Object.fromEntries(Object.entries(ROLE).map(([k, r]) => [k, [r.nazwa, r.model, r.effort, r.prompt]])));     // bez zmian wszystko jest jak w zestawach
a.zmien('budowniczy', { nazwa: '  Zosia\n ', model: 'sonnet', kolor: 'fiolet', wskazowki: 'Dodaj podpis.' }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', model: 'sonnet', kolor: 'fiolet', wskazowki: 'Dodaj podpis.' });
a.zmien('budowniczy', { model: 'opus', kolor: 'koral' }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', wskazowki: 'Dodaj podpis.' });     // powrót do zalecanego nie zostaje w pliku
a.zmien('budowniczy', { model: 'gpt', kolor: '"};x{', glowa: 5, wysilek: 'max', prompt: 'x', opis: 'x', usuniety: true }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', wskazowki: 'Dodaj podpis.' });
assert.equal(a.dlaOkna().budowniczy.zmieniony, true); assert.equal(a.dlaOkna().tester.zmieniony, false); assert(!JSON.stringify(a.dlaOkna()).includes('Technical rules'));
a.przywroc('budowniczy'); assert.equal(u.agenci.budowniczy, undefined);
assert.equal(a.dodaj({ nazwa: 'X' }), null); assert.equal(a.dodaj({ opis: 'x' }), null);
const k = a.dodaj({ nazwa: 'Redaktor', opis: 'Poprawia teksty.', zawsze: true, model: 'haiku' }); assert.match(k, /^w-/); assert.deepEqual(Object.keys(a.role()), ['planista', 'budowniczy', 'programista', 'grafik', k, 'tester']);
assert(a.role()[k].prompt.includes('Poprawia teksty.')); a.zmien(k, { nazwa: ' ', opis: '' }); assert.equal(u.agenci[k].nazwa, 'Redaktor');
a.tryb('oszczedny'); assert.equal(a.role().budowniczy.model, 'sonnet'); assert.equal(a.role()[k].model, 'sonnet'); a.tryb('dokladny'); assert.deepEqual([a.role().tester.model, a.role().budowniczy.effort], ['opus', 'high']); assert.equal(a.tryb('nie ma'), false); a.tryb('zalecany');
a.usun(k); assert.equal(a.role()[k].usuniety, true); assert.equal(a.zmien(k, { nazwa: 'Y' }), false); a.cofnij(k); assert.equal(a.role()[k].usuniety, false); assert.equal(a.usun('tester'), false);
for (let i = 1; i < MAKS_WLASNYCH; i++) assert(a.dodaj({ nazwa: `A${i}`, opis: 'x' })); assert.equal(a.dodaj({ nazwa: 'Za dużo', opis: 'x' }), null); assert(zapisy > 8);
// Ten sam plik wczytany jeszcze raz i plik popsuty ręcznie.
const b = new Agenci(JSON.parse(JSON.stringify(u))); assert.deepEqual(b.dlaOkna(), a.dlaOkna());
assert.deepEqual(Object.keys(new Agenci({ tryb: 'x', agenci: { tester: { model: 7, nazwa: 'Ada' }, 'w-zly klucz': { nazwa: 'a', opis: 'b' }, 'w-bez': { nazwa: 'a' }, budowniczy: null, __proto__: { x: 1 } } }).u.agenci), ['tester']); assert.deepEqual(new Agenci({ agenci: 'tekst' }).u.agenci, {});

// Silnik: imiona i zajęcia w poleceniach, zmiana zespołu, kto zaczyna.
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'blips-')), z = new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij: () => {}, role: () => a.role() });
assert.equal(z.zmienSklad(['tester']), false);     // zespołu jeszcze nie ma
z.zestaw = 'strona'; z.etapy = ['budowniczy', 'tester']; z.stan.sklad = ['planista', ...z.etapy]; z.stan.zrobione = [...z.stan.sklad]; for (const e of z.etapy) z.zmien(e, 'czeka', ['czekaZadanie']);
assert(z.zmienSklad([k, 'grafik', 'tester', 'programista', 'nikt'])); assert.deepEqual(z.etapy, ['budowniczy', 'grafik', k, 'tester']); assert.deepEqual(z.stan.zrobione, z.stan.sklad); assert.equal(z.stan.agenci[k].stan, 'czeka');
assert.match(z.oZespole('planista'), /Builder, Artist, Redaktor \(their job: Poprawia teksty\.\), Tester/); a.zmien('grafik', { nazwa: 'Pola', wskazowki: 'Spokojne kolory.' }); assert.match(z.oZespole('grafik'), /the Artist is called "Pola"[\s\S]*<instructions>\nSpokojne kolory\./); assert.match(z.oZespole('tester'), /never remove them[\s\S]*<instructions for="Pola">\nSpokojne kolory\./); assert.doesNotMatch(z.oZespole('grafik'), /instructions for=/); assert.doesNotMatch(new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij: () => {} }).oZespole('tester'), /asting instructions/);
fs.writeFileSync(path.join(folder, 'index.html'), 'x'); const rozdaj = async zaczyna => { const w = {}, t = z.narzedzia('planista', w, {}).find(x => x.name === 'rozdaj_zadanie'); const r = await t.handler({ jezyk: 'Polish', tytul: 't', opis: 'o', gotowe_gdy: ['g'], skrot: 's', zaczyna }); return r.isError ? r.content[0].text : w.start; };
assert.equal(await rozdaj(), 'budowniczy'); assert.equal(await rozdaj('pola'), 'grafik'); assert.equal(await rozdaj('Artist'), 'grafik'); assert.equal(await rozdaj('Redaktor'), k); assert.match(await rozdaj('Tester'), /can't start.*Builder, Pola, Redaktor/);
assert.deepEqual(z.przed(k), ['planista', 'budowniczy', 'grafik']); assert(z.zmienSklad([])); assert.deepEqual(z.etapy, ['budowniczy']); z.stan.faza = 'praca'; assert.equal(z.zmienSklad(['tester']), false);
fs.rmSync(folder, { recursive: true }); console.log('OK agenci');
