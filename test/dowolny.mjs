// Projekt, który nie jest stroną ani grą: Narzędziowiec, zespół ułożony przez Planistę, wynik w plikach i Tester bez przeglądarki. Bez Claude: node test/dowolny.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROLE } from '../src/zestawy.mjs'; import { Agenci, TYLKO_TU } from '../src/agenci.mjs'; import { Zespol } from '../src/zespol.mjs';
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'dowolny-')), a = new Agenci({}), plan = [], proszono = []; let z;
const nowy = () => { z = new Zespol({ folder, claude: () => null, przegladarka: {}, wyslij: () => {}, role: () => a.role(z?.stan.zmiany) }); z.tura = async (rola, prompt) => { z.ustaw(rola, 'pracuje', ['czytaZadanie']); proszono.push([rola, prompt]); const [kto, w] = plan.shift() ?? []; assert.equal(rola, kto); return w; }; return z; };
const narz = (rola, n, w = {}, krok = {}) => z.narzedzia(rola, w, krok).find(x => x.name === n), karta = () => z.wpisy.findLast(w => w.t === 'zespol');
const proponuj = d => narz('planista', 'zaproponuj_zespol').handler({ nazwa_projektu: 'X', plan: ['a', 'b'], dodatkowi: [], nowi: [], ...d }), zgoda = async (d, wybor) => { const t = proponuj(d); await null; const k = karta(); z.odpowiedz(k.id, wybor ?? k.etapy.filter(e => e.wlaczona).map(e => e.rola)); return [k, await t]; };
const zad = { jezyk: 'Polish', tytul: 't', opis: 'OPIS', gotowe_gdy: ['WARUNEK'], skrot: 's' }, rozdaj = async () => { const w = {}, r = await narz('planista', 'rozdaj_zadanie', w).handler(zad); assert(!r.isError, r.content[0].text); return w; };
const biegnij = async (co, ...kroki) => { proszono.length = 0; plan.push(...kroki); await co(); await z.koniec; assert.equal(plan.length, 0, JSON.stringify(z.wpisy.at(-1))); return proszono.map(x => x[0]); };
const oddaje = { oddane: { tytul: 'T', wiadomosc: 'W', uwagi: [] } }, dobrze = { werdykt: { dziala: true, wiadomosc: 'w', uwagi: [], sprawdzone: ['s'] } };

// Narzędzie: buduje Narzędziowiec, sprawdza Tester. Tylko tu dostają polecenia.
nowy(); let [k] = await zgoda({ typ: 'narzedzie' }); assert.deepEqual(z.etapy, ['narzedziowiec', 'tester']); assert.equal(z.glowny(), 'narzedziowiec'); assert.equal(z.web(), false); assert.equal(z.stan.podglad, 'pliki'); assert(ROLE.narzedziowiec.narzedzia.includes('PowerShell'));
assert(z.narzedziaRoli('tester').includes('PowerShell')); assert.equal((await z.zgoda('tester', 'PowerShell', { command: 'python licz.py' })).behavior, 'allow'); assert.match(z.oProjekcie('tester'), /nothing to open in the browser/); assert.equal(z.oProjekcie('narzedziowiec'), '');
// Oddać można dopiero coś, co jest w folderze. Zdjęcia użytkownika i notatki to jeszcze nie projekt.
const oddaj = (rola, w = {}) => narz(rola, 'oddaj', w).handler({ tytul: 't', wiadomosc: 'w', uwagi: [] }); fs.mkdirSync(path.join(folder, 'photos')); fs.writeFileSync(path.join(folder, 'photos', 'a.jpg'), 'x'); assert((await oddaj('narzedziowiec')).isError); let w = await rozdaj(); assert.equal(w.start, 'narzedziowiec'); fs.writeFileSync(path.join(folder, 'porządek.ps1'), 'x'); assert(!(await oddaj('narzedziowiec')).isError);
// Werdykt bez przeglądarki, ale nie na ślepo.
const wer = w => narz('tester', 'werdykt', w).handler({ dziala: true, wiadomosc: 'w', sprawdzone: ['s'], uwagi: [] }); assert((await wer({})).isError); assert(!(await wer({ zajrzal: true })).isError);
// Cały przebieg. Wynik to pliki, więc karta nie proponuje podglądu.
assert.deepEqual(await biegnij(() => z.napisz('x'), ['planista', w], ['narzedziowiec', oddaje], ['tester', dobrze], ['planista', { wynik: 'w' }]), ['planista', 'narzedziowiec', 'tester', 'planista']); assert.match(proszono[3][1], /opens the folder/); assert.match(proszono[1][1], /already exists/);
await narz('planista', 'oglos_wynik', {}, { final: true }).handler({ wiadomosc: 'w', zrobione: ['x'], do_wiedzy: [], nastepne: [] }); assert.equal(z.wpisy.at(-1).podglad, 'pliki');
// Gdy w takim projekcie powstanie strona, podgląd wraca sam.
fs.writeFileSync(path.join(folder, 'index.html'), 'x'); assert.equal(z.web(), true); assert(!z.narzedziaRoli('tester').includes('PowerShell')); assert.equal(z.wynik(), 'inne'); fs.rmSync(path.join(folder, 'index.html'));

// Coś zupełnie innego: Planista układa ludzi sam, a bez nich dostaje podpowiedź.
nowy(); assert((await proponuj({ typ: 'inne' })).isError); const nowi = [{ nazwa: 'Trener', zajecie: 'Układa plan treningów.', instrukcja: 'You are a running coach. Build up slowly.', internet: false, polecenia: false }, { nazwa: 'Dietetyk', zajecie: 'Dobiera posiłki.', instrukcja: 'You are a dietitian.', internet: true, polecenia: false }];
[k] = await zgoda({ typ: 'inne', nowi, dodatkowi: ['badacz', 'redaktor'] }); const [p1, p2] = Object.keys(z.stan.zmiany); assert(TYLKO_TU.test(p1) && TYLKO_TU.test(p2)); assert.deepEqual(z.etapy, ['badacz', p1, p2, 'redaktor', 'tester']); assert.equal(z.glowny(), p1); assert(!k.etapy.find(e => e.rola === p1).opcja); assert(k.etapy.find(e => e.rola === p2).opcja); assert(!k.etapy.some(e => ['budowniczy', 'programista', 'narzedziowiec'].includes(e.rola)));
const r = z.role(); assert.equal(r[p1].nazwa, 'Trener'); assert.match(r[p1].prompt, /running coach[\s\S]*"oddaj"/); assert(!/index\.html is always|entry point is always/.test(r[p1].prompt)); assert(!r[p1].narzedzia.includes('WebSearch') && r[p2].narzedzia.includes('WebSearch')); assert(!r[p1].narzedzia.includes('PowerShell')); const widok = a.dlaOkna(z.stan.zmiany); assert.equal(widok[p1].opis, 'Układa plan treningów.'); assert(widok[p1].tylkoTu); assert.notEqual(widok[p1].kolor, widok[p2].kolor); assert(!['bursztyn', 'blekit'].includes(widok[p1].kolor));
assert(!(p1 in a.dlaOkna({}))); assert.match(z.oProjekcie('redaktor'), /isn't a web page/); assert(!z.narzedziaRoli('tester').includes('PowerShell'));
// Zmiany przechodzą przez sito aplikacji bez strat, a po „Zmień zespół” pierwszy z ułożonych zostaje.
assert.deepEqual(a.oczyscProjekt(z.stan.zmiany), z.stan.zmiany); assert(z.zmienSklad(['tester'])); assert.deepEqual(z.etapy, [p1, 'tester']);
// Druga propozycja po uwagach użytkownika zastępuje poprzednich ludzi. Dwie osoby o tym samym imieniu to pomyłka.
nowy(); const t = proponuj({ typ: 'inne', nowi }); await null; z.odpowiedz(karta().id, 'bez diety'); await t; await zgoda({ typ: 'inne', nowi: nowi.slice(0, 1) }); assert.deepEqual(Object.values(z.stan.zmiany).map(x => x.nazwa), ['Trener']); nowy(); assert((await proponuj({ typ: 'inne', nowi: [nowi[0], nowi[0]] })).isError);
// Strona i gra zostają po staremu, także gdy Planista dopisze ludzi.
nowy(); await zgoda({ typ: 'strona', nowi }); assert.deepEqual(z.etapy, ['budowniczy', 'tester']); assert.deepEqual(z.stan.zmiany, {}); assert.equal(z.web(), true); assert((await wer({ zajrzal: true })).isError); assert((await oddaj('budowniczy')).isError);
fs.rmSync(folder, { recursive: true }); console.log('OK dowolny projekt');
