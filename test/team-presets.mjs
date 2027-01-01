// Więcej agentów niż podstawowa piątka: kto jest proponowany, kto przygotowuje, a kto buduje, i do kogo wracają poprawki. Bez okna i bez Claude: node test/team-presets.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROLE } from '../src/roles.mjs'; import { Agenci, TRYBY } from '../src/agents.mjs'; import { Zespol } from '../src/team.mjs'; import { JEZYKI } from '../src/i18n.mjs'; import { WYGLAD_ROLI } from '../src/appearance.mjs'; import { zaczal } from '../renderer/text.js';
const DODATKOWI = Object.keys(ROLE).filter(k => ROLE[k].dodatkowa); for (const k of ['badacz', 'analityk', 'grafik', 'dzwiekowiec', 'redaktor', 'tlumacz']) assert(DODATKOWI.includes(k), k);
// Każdy gotowy agent ma wygląd, którego nie ma nikt inny, opis w obu językach, miejsce w trybach i instrukcję z częścią zablokowaną.
const wyglady = Object.values(WYGLAD_ROLI).map(w => w.kolor + w.glowa); assert.equal(new Set(wyglady).size, wyglady.length); assert.deepEqual(Object.keys(WYGLAD_ROLI).sort(), Object.keys(ROLE).sort());
for (const [k, r] of Object.entries(ROLE)) { for (const t of ['oszczedny', 'dokladny']) assert(TRYBY[t][k], `${k} w trybie ${t}`); assert(r.instrukcja.startsWith('You are the'), k); assert(r.prompt.startsWith(r.instrukcja)); assert(r.prompt.length > r.instrukcja.length + 200); assert(!/oddaj|werdykt|zaproponuj_zespol/.test(r.instrukcja), `${k}: nazwa narzędzia w części do edycji`); assert(r.kiedy || ['planista', 'budowniczy', 'programista', 'tester', 'narzedziowiec'].includes(k), k);
  for (const J of Object.values(JEZYKI)) { const s = J.role[k]; for (const p of ['nazwa', 'komu', 'opis', 'kiedy', 'nie']) assert(s[p], `${k}.${p}`); assert(s.umie.length >= 3); assert(J.wskazowkiNp[k], k); } }
// Internet ma tylko ten, kto go potrzebuje. Nikt z internetem nie dostaje poleceń systemowych w zwykłym projekcie.
for (const [k, r] of Object.entries(ROLE)) assert.equal(r.narzedzia.includes('WebFetch'), k === 'badacz');

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'druzyna-')), a = new Agenci({}), stany = [], plan = [], proszono = []; let z;
const nowy = () => { stany.length = 0; z = new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij: (typ, d) => { if (typ === 'stan' && z) stany.push(structuredClone(z.stan)); }, role: () => a.role() }); z.tura = async (rola, prompt) => { z.ustaw(rola, 'pracuje', ['czytaZadanie']); proszono.push([rola, prompt]); const [kto, w] = plan.shift() ?? []; assert.equal(rola, kto); return w; }; return z; };
const narz = (rola, n, w = {}, krok = {}) => z.narzedzia(rola, w, krok).find(x => x.name === n), karta = () => z.wpisy.findLast(w => w.t === 'zespol');
const zaproponuj = async (d, wybor) => { const t = narz('planista', 'zaproponuj_zespol').handler({ typ: 'strona', nazwa_projektu: 'X', plan: ['a', 'b'], dodatkowi: [], ...d }); const k = karta(); z.odpowiedz(k.id, wybor ?? k.etapy.filter(e => e.wlaczona).map(e => e.rola)); await t; return k; };
// Na karcie są wszyscy możliwi, w kolejności pracy. Włączeni są tylko ci, których wybrał Planista, i ci z zestawu.
nowy(); let k = await zaproponuj({ dodatkowi: ['redaktor', 'badacz'] }); assert.deepEqual(k.etapy.map(e => e.rola), ['badacz', 'budowniczy', 'analityk', 'grafik', 'dzwiekowiec', 'redaktor', 'tlumacz', 'tester']); assert.deepEqual(z.etapy, ['badacz', 'budowniczy', 'redaktor', 'tester']); assert.equal(z.glowny(), 'budowniczy'); assert(k.etapy.every(e => e.opcja || e.rola === 'budowniczy'));
nowy(); k = await zaproponuj({ typ: 'gra', dodatkowi: ['dzwiekowiec'] }); assert.deepEqual(z.etapy, ['programista', 'grafik', 'dzwiekowiec', 'tester']); nowy(); await zaproponuj({}); assert.deepEqual(z.etapy, ['budowniczy', 'tester']);
// Własny agent „zawsze” pracuje po gotowych, przed Testerem.
const w1 = a.dodaj({ nazwa: 'Ada', opis: 'Dodaje podpis.', zawsze: true }); nowy(); await zaproponuj({ dodatkowi: ['tlumacz'] }); assert.deepEqual(z.etapy, ['budowniczy', 'tlumacz', w1, 'tester']); a.usun(w1);
// Opis narzędzia mówi Planiście, kiedy kogo wziąć.
const opisD = narz('planista', 'zaproponuj_zespol').inputSchema.dodatkowi.description ?? JSON.stringify(narz('planista', 'zaproponuj_zespol').inputSchema.dodatkowi); for (const x of DODATKOWI) assert(opisD.includes(`${x}:`), x);

// Pełny przebieg: Badacz przygotowuje, Budowniczy buduje, usterki wracają do Budowniczego, nie do Badacza.
const zad = { tytul: 't', opis: 'OPIS', gotowe_gdy: ['WARUNEK'], skrot: 's' }, oddaje = { oddane: { tytul: 'T', wiadomosc: 'W', uwagi: [] } }, zle = { werdykt: { dziala: false, wiadomosc: 'w', uwagi: ['USTERKA'], sprawdzone: [] } }, dobrze = { werdykt: { dziala: true, wiadomosc: 'w', uwagi: [], sprawdzone: ['s'] } };
const biegnij = async (co, ...kroki) => { proszono.length = 0; plan.push(...kroki); await co(); await z.koniec; assert.equal(plan.length, 0, z.wpisy.at(-1).tekst); return proszono.map(x => x[0]); };
nowy(); await zaproponuj({ dodatkowi: ['badacz', 'redaktor'] }); const start = async zaczyna => { const w = {}; const r = await narz('planista', 'rozdaj_zadanie', w).handler({ jezyk: 'Polish', ...zad, zaczyna }); assert(!r.isError, r.content[0].text); return w; };
let w = await start(); assert.equal(w.start, 'badacz');
assert.deepEqual(await biegnij(() => z.napisz('x'), ['planista', w], ['badacz', oddaje], ['budowniczy', oddaje], ['redaktor', oddaje], ['tester', zle], ['budowniczy', oddaje], ['tester', dobrze], ['planista', { wynik: 'w' }]), ['planista', 'badacz', 'budowniczy', 'redaktor', 'tester', 'budowniczy', 'tester', 'planista']);
assert.match(proszono[2][1], /Researcher[\s\S]*WARUNEK[\s\S]*OPIS/); assert.match(proszono[5][1], /USTERKA/); assert(!/WARUNEK/.test(proszono[1][1]) || /OPIS/.test(proszono[1][1])); assert.deepEqual(z.stan.zrobione, z.stan.sklad);
for (const [i, s] of stany.entries()) if (s.poprawka) assert(s.zrobione.includes('badacz'), `stan ${i}: Badacz czeka w trakcie poprawek`); assert(stany.some(s => s.ma === 'badacz' && !zaczal(s, 'budowniczy')));
// Zmiana w gotowym projekcie zaczyna się od budującego, chyba że Planista wskaże Badacza.
fs.writeFileSync(path.join(folder, 'index.html'), 'x'); assert.equal((await start()).start, 'budowniczy'); assert.equal((await start('Researcher')).start, 'badacz'); assert.equal((await start('Editor')).start, 'redaktor');
// Wiadomość wprost do Badacza: oddaje notatki i na tym koniec, Tester nie ma czego sprawdzać.
assert.deepEqual(await biegnij(() => z.napisz('sprawdź ceny', { czat: 'badacz' }), ['badacz', oddaje]), ['badacz']); assert.equal(z.stan.faza, 'wolne'); assert.equal(z.wpisy.at(-1).t, 'final');
assert.deepEqual(await biegnij(() => z.napisz('popraw', { czat: 'redaktor' }), ['redaktor', oddaje], ['tester', zle], ['redaktor', oddaje], ['tester', dobrze]), ['redaktor', 'tester', 'redaktor', 'tester']);
// Zmiana zespołu: budujący zostaje, reszta do woli, kolejność zawsze ta sama.
assert(z.zmienSklad(['tlumacz', 'badacz', 'tester', 'programista', 'planista'])); assert.deepEqual(z.etapy, ['badacz', 'budowniczy', 'tlumacz', 'tester']); assert(z.zmienSklad([])); assert.deepEqual(z.etapy, ['budowniczy']);
// Badacz oddaje pracę dopiero z notatkami w pliku. Reszta potrzebuje projektu.
fs.rmSync(path.join(folder, 'index.html')); const oddaj = rola => narz(rola, 'oddaj').handler({ tytul: 't', wiadomosc: 'w', uwagi: [] }); assert((await oddaj('badacz')).isError); assert((await oddaj('redaktor')).isError); fs.mkdirSync(path.join(folder, 'notes')); fs.writeFileSync(path.join(folder, 'notes', 'research.md'), 'x'); assert(!(await oddaj('badacz')).isError); assert((await oddaj('budowniczy')).isError);
// Internet bez pytania dostaje tylko ten, kto ma go w swoich narzędziach.
assert.equal((await z.zgoda('badacz', 'WebSearch', { query: 'x' })).behavior, 'allow'); assert.equal((await z.zgoda('badacz', 'WebFetch', { url: 'https://example.com/' })).behavior, 'allow'); assert.equal((await z.zgoda('budowniczy', 'WebFetch', { url: 'https://example.com/' })).behavior, 'deny'); assert.equal((await z.zgoda('badacz', 'Bash', { command: 'dir' })).behavior, 'deny');
for (const u of ['http://localhost:3000/', 'http://192.168.1.1/', 'file:///c:/x', 'http://127.0.0.1/', 'http://[::1]/', 'zly']) assert.equal((await z.zgoda('badacz', 'WebFetch', { url: u })).behavior, 'deny', u);
fs.rmSync(folder, { recursive: true }); console.log('OK drużyna');
