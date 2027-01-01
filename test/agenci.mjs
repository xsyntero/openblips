// Agenci użytkownika bez okna i bez Claude: zapis zmian, sito na dziwne dane, kontrast kolorów i zmiana zespołu w silniku. node test/agenci.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Agenci, MAKS_WLASNYCH } from '../src/agenci.mjs'; import { ROLE } from '../src/zestawy.mjs'; import { KOLORY, GLOWY, WYGLAD_ROLI } from '../src/wyglad.mjs'; import { JEZYKI } from '../src/jezyki.mjs'; import { Zespol } from '../src/zespol.mjs'; import { wRundzie, zaczal } from '../okno/teksty.js';

// Kontrast imion i cichego tekstu na tłach z okno/styl.css, także na pigułce, karcie pracującego i poświacie (mieszanie jak color-mix in srgb).
const jasnosc = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; }, kontrast = (a, b) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const css = fs.readFileSync(path.join(import.meta.dirname, '../okno/styl.css'), 'utf8'), para = n => css.match(new RegExp(`--${n}:light-dark\\((#[0-9a-f]{6}),(#[0-9a-f]{6})\\)`)).slice(1), ile = re => Number(css.match(re)[1]) / 100;
const mieszaj = (a, b, i) => `#${[1, 3, 5].map(k => Math.round(parseInt(a.slice(k, k + 2), 16) * i + parseInt(b.slice(k, k + 2), 16) * (1 - i)).toString(16).padStart(2, '0')).join('')}`;
const TLA = ['tlo', 'okno', 'bok', 'uniesione', 'najwyzej'].map(para), CICHY = para('cichy'), MOC = [ile(/:root\{[^}]*--moc:(\d+)%/), ile(/prefers-color-scheme:dark\)\{:root\{--moc:(\d+)%/)], KARTA = ile(/--moc-karty:(\d+)%/), POSWIATA = ile(/--moc-poswiaty:(\d+)%/);
// Podświetlenie pod myszą: przezroczysty --dotyk położony na tle, na którym leży wiersz. W lewym pasku imię leży na --tlo i --okno (projekty), --okno, --uniesione i --dotyk na --okno (wiersze w karcie).
const DOTYK = css.match(/--dotyk:light-dark\(rgb\((\d+) (\d+) (\d+)\/([\d.]+)\),rgb\((\d+) (\d+) (\d+)\/([\d.]+)\)\)/).slice(1).map(Number), podMysza = (t, m) => mieszaj(`#${DOTYK.slice(m * 4, m * 4 + 3).map(x => x.toString(16).padStart(2, '0')).join('')}`, t, DOTYK[m * 4 + 3]);
assert.deepEqual(para('tlo'), ['#efedf3', '#111013']);
// Wiadomość użytkownika leży na --pelny: jej cichszy tekst (opacity-80) także zaznaczony (22% --na-pelnym). Plakietka przy pliku (JakPlik) leży w okienku (--najwyzej) albo w zakładce Pliki (--okno, pod myszą jeszcze --dotyk): „zmieniony” to cichy tekst na --dotyk, „nowy” zielony na barwie o mocy z podstawy.jsx, kryjącej, więc bez podświetlenia wiersza. Innej barwy --dobrze w oknie nie ma.
const CZESCI = path.join(import.meta.dirname, '../okno/czesci'), MOCE = fs.readdirSync(CZESCI).flatMap(f => [...fs.readFileSync(path.join(CZESCI, f), 'utf8').matchAll(/var\(--dobrze\)_(\d+)%,(\w*)/g)].map(x => [f, Number(x[1]), x[2]])); assert.deepEqual(MOCE.map(([f, , na]) => [f, na]), [['podstawy.jsx', 'var']]); const NOWY = MOCE[0][1] / 100;
for (const m of [0, 1]) { const dobrze = para('dobrze')[m], pelny = para('pelny')[m], na = para('na-pelnym')[m], najwyzej = para('najwyzej')[m]; for (const t of [pelny, mieszaj(na, pelny, .22)]) assert(kontrast(mieszaj(na, t, .8), t) >= 4.5, `przygaszony tekst na ${t}: ${kontrast(mieszaj(na, t, .8), t).toFixed(2)}`); const okno = para('okno')[m], pliki = podMysza(okno, m); for (const t of [para('uniesione')[m], najwyzej]) assert(kontrast(dobrze, t) >= 4.5, `„gotowe” na karcie ${t}: ${kontrast(dobrze, t).toFixed(2)}`); assert(kontrast(CICHY[m], pliki) >= 4.5, `rozmiar pliku pod myszą: ${kontrast(CICHY[m], pliki).toFixed(2)}`);
  for (const pod of [najwyzej, okno, pliki]) { const z = podMysza(pod, m); assert(kontrast(CICHY[m], z) >= 4.5, `plakietka „zmieniony” na ${z}: ${kontrast(CICHY[m], z).toFixed(2)}`); }
  for (const pod of [najwyzej, okno]) { const n = mieszaj(dobrze, pod, NOWY); assert(kontrast(dobrze, n) >= 4.5, `plakietka „nowy” na ${n}: ${kontrast(dobrze, n).toFixed(2)}`); } }
for (const m of [0, 1]) for (const t of TLA) assert(kontrast(CICHY[m], t[m]) >= 4.5, `cichy (${m ? 'ciemny' : 'jasny'}) na ${t[m]}: ${kontrast(CICHY[m], t[m]).toFixed(2)}`);
for (const [n, [glowa, ...imie]] of Object.entries(KOLORY)) for (const m of [0, 1]) {
  const tla = TLA.map(t => t[m]), [, okno, , uniesione] = tla, gdzie = m ? 'ciemny' : 'jasny';
  for (const t of [...tla, podMysza(okno, m), mieszaj(glowa, okno, MOC[m]), mieszaj(glowa, uniesione, MOC[m]), mieszaj(glowa, uniesione, KARTA), mieszaj(glowa, uniesione, POSWIATA)]) assert(kontrast(imie[m], t) >= 4.5, `${n} (${gdzie}) na ${t}: ${kontrast(imie[m], t).toFixed(2)}`);
  for (const t of [mieszaj(glowa, okno, MOC[m]), mieszaj(glowa, uniesione, KARTA), mieszaj(glowa, uniesione, POSWIATA)]) assert(kontrast(CICHY[m], t) >= 4.5, `cichy (${gdzie}) na barwie ${n} ${t}: ${kontrast(CICHY[m], t).toFixed(2)}`);
}
for (const J of Object.values(JEZYKI)) { assert.deepEqual(Object.keys(J.kolory), Object.keys(KOLORY)); assert.deepEqual(Object.keys(J.glowy), GLOWY); assert.deepEqual(Object.keys(J.role).sort(), Object.keys(WYGLAD_ROLI).sort()); }

let zapisy = 0; const u = {}, a = new Agenci(u, () => zapisy++);
assert.deepEqual(Object.fromEntries(Object.entries(a.role()).map(([k, r]) => [k, [r.nazwa, r.model, r.effort, r.prompt]])), Object.fromEntries(Object.entries(ROLE).map(([k, r]) => [k, [r.nazwa, r.model, r.effort, r.prompt]])));     // bez zmian wszystko jest jak w zestawach
a.zmien('budowniczy', { nazwa: '  Zosia\n ', model: 'sonnet', kolor: 'fiolet', wskazowki: 'Dodaj podpis.' }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', model: 'sonnet', kolor: 'fiolet', wskazowki: 'Dodaj podpis.' });
a.zmien('budowniczy', { model: 'opus', kolor: 'koral' }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', wskazowki: 'Dodaj podpis.' });     // powrót do zalecanego nie zostaje w pliku
a.zmien('budowniczy', { model: 'gpt', kolor: '"};x{', glowa: 5, wysilek: 'ultra', prompt: 'x', opis: 'x', usuniety: true }); assert.deepEqual(u.agenci.budowniczy, { nazwa: 'Zosia', wskazowki: 'Dodaj podpis.' });
assert.equal(a.dlaOkna().budowniczy.zmieniony, true); assert.equal(a.dlaOkna().tester.zmieniony, false); assert(!JSON.stringify(a.dlaOkna()).includes('Technical rules'));
a.przywroc('budowniczy'); assert.equal(u.agenci.budowniczy, undefined);
assert.equal(a.dodaj({ nazwa: 'X' }), null); assert.equal(a.dodaj({ opis: 'x' }), null);
const k = a.dodaj({ nazwa: 'Redaktor', opis: 'Poprawia teksty.', zawsze: true, model: 'haiku' }); assert.match(k, /^w-/); assert.deepEqual(Object.keys(a.role()), ['planista', 'badacz', 'budowniczy', 'programista', 'narzedziowiec', 'analityk', 'grafik', 'dzwiekowiec', 'redaktor', 'tlumacz', k, 'tester']);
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

// Kto według okna zaczął w tej rundzie, sprawdzone na każdym stanie, który wysyła prawdziwy silnik. Udawana jest tylko tura agenta: `plan` mówi, jak się kończy.
const zespol = ['planista', 'programista', 'grafik', 'tester'], stany = [], plan = []; let r; r = new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij: typ => { if (r && typ === 'stan') stany.push(structuredClone(r.stan)); }, role: () => a.role() });
r.zestaw = 'gra'; r.etapy = zespol.slice(1); r.stan.sklad = zespol; for (const e of r.etapy) r.zmien(e, 'czeka', ['czekaZadanie']);
r.tura = async rola => { r.ustaw(rola, 'pracuje', ['czytaZadanie']); const [kto, w] = plan.shift(); assert.equal(rola, kto); if (w instanceof Error) throw w; return w; };
const zadanie = { zadanie: { tytul: 't', opis: 'o', gotowe_gdy: ['g'] }, start: 'programista' }, oddaje = { oddane: { tytul: 't', wiadomosc: 'w' } }, zle = { werdykt: { dziala: false, wiadomosc: 'w', uwagi: ['u'], sprawdzone: [] } }, dobrze = { werdykt: { dziala: true, wiadomosc: 'w', uwagi: [], sprawdzone: ['s'] } }, awaria = new Error('x');
const DO_TESTERA = [['planista', zadanie], ['programista', oddaje], ['grafik', oddaje], ['tester', zle]], runda = async (co, ...kroki) => { stany.length = 0; plan.push(...kroki); await co(); await r.koniec; assert.equal(plan.length, 0); return [...stany]; }, pisze = czat => () => r.napisz('x', { czat });
// Od chwili, gdy agent `k` pierwszy raz pracuje, do końca przebiegu ani razu nie wygląda na kogoś, kto czeka. Przed nią, od początku tury Planisty albo prośby wprost, nie wygląda na kogoś, kto oddał pracę.
const poStarcie = (s, k, gdzie) => { const od = s.findIndex(x => x.agenci[k].stan === 'pracuje'); assert(od > 0, `${k} nie pracował, ${gdzie}`); s.slice(od).forEach((x, i) => assert(zaczal(x, k), `${k} czeka w trakcie swojej rundy, ${gdzie}, stan ${od + i}: ${JSON.stringify(x)}`)); };
const przedStartem = (s, k, gdzie) => { const od = s.findIndex(x => x.zrobione.length === 1), do_ = s.findIndex(x => x.ma === k || x.agenci[k].stan === 'pracuje'); assert(od >= 0); s.slice(od, do_ < 0 ? undefined : do_).forEach((x, i) => assert(!zaczal(x, k), `${k} ma pracę z poprzedniej rundy, ${gdzie}, stan ${od + i}: ${JSON.stringify(x)}`)); };
// Po prośbie wprost do jednego agenta reszta zespołu poza nim i Testerem nie bierze udziału w rundzie, więc okno pokazuje ją dokładnie tak, jak silnik.
const wprost = pisze('programista'), pozaRunda = (s, k, gdzie) => s.forEach((x, i) => assert(zaczal(x, k) && wRundzie(x, k) === x.agenci[k], `${k} nie jest w rundzie, a okno nie słucha silnika, ${gdzie}, stan ${i}: ${JSON.stringify(x)}`));
let bieg = await runda(pisze(), ...DO_TESTERA, ['programista', oddaje], ['tester', zle], ['programista', oddaje], ['tester', dobrze], ['planista', { wynik: 'w' }]); for (const e of r.etapy) poStarcie(bieg, e, 'dwie poprawki'); assert.equal(r.stan.poprawka, false);
// Poprawki przerwane (błąd, limit i zatrzymanie kończą się w silniku tak samo) zostają tą samą rundą, a następne zadanie zaczyna nową.
for (const [nazwa, co, kroki] of [['nowe zadanie', pisze(), [['planista', zadanie], ['programista', awaria]]], ['prośba wprost', wprost, [['programista', awaria]]]]) {
  bieg = await runda(pisze(), ...DO_TESTERA, ['programista', awaria]); assert.deepEqual([r.stan.faza, r.stan.poprawka], ['blad', true]); for (const e of r.etapy) poStarcie(bieg, e, 'przerwane poprawki');
  bieg = await runda(co, ...kroki); const od = bieg.findIndex(x => !x.poprawka); assert(od === 1, `poprawka czyszczona dopiero w stanie ${od}`); for (const e of co === wprost ? ['tester'] : ['grafik', 'tester']) przedStartem(bieg.slice(od), e, nazwa); if (co === wprost) pozaRunda(bieg.slice(od), 'grafik', nazwa);
}
bieg = await runda(pisze(), ...DO_TESTERA, ['programista', awaria]); bieg = await runda(() => r.wznow(), ['programista', oddaje], ['tester', dobrze], ['planista', { wynik: 'w' }]); for (const x of bieg) for (const e of r.etapy) assert(zaczal(x, e), `${e} czeka po wznowieniu poprawek`);
// Prośba wprost: Programista poprawia po Testerze, Grafik nie bierze w tym udziału.
bieg = await runda(wprost, ['programista', oddaje], ['tester', zle], ['programista', oddaje], ['tester', dobrze]); poStarcie(bieg, 'programista', 'wprost'); poStarcie(bieg, 'tester', 'wprost'); przedStartem(bieg, 'tester', 'wprost'); pozaRunda(bieg, 'grafik', 'wprost');
// Kto nie pracował w tym projekcie ani razu, ma w silniku „czeka” i tak samo wygląda.
r.ustaw('grafik', 'czeka', ['czekaZadanie']); bieg = await runda(wprost, ['programista', oddaje], ['tester', dobrze]); assert(bieg.some(x => x.zrobione.length < 4 && !zaczal(x, 'grafik'))); for (const x of bieg) if (!x.zrobione.includes('grafik')) assert(!zaczal(x, 'grafik'), `Grafik nic nie robił, a nie czeka: ${JSON.stringify(x)}`);
fs.rmSync(folder, { recursive: true }); console.log('OK agenci');
