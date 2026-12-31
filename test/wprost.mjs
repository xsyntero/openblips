// Rozmowa wprost z agentem: kto dostaje wiadomość, kto sprawdza, co trafia do której rozmowy. Bez Claude: podmieniamy samą turę agenta.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Zespol } from '../src/zespol.mjs';

/** `scenariusz`: kolejne odpowiedzi agentów, każda to [rola, wynik tury, pliki ruszone w tej turze]. */
function zrob(scenariusz, etapy = ['budowniczy', 'grafik', 'tester']) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'wprost-')), tury = [], wersje = [];
  fs.writeFileSync(path.join(folder, 'index.html'), '<h1>x</h1>');
  const z = new Zespol({ folder, claude: () => 'x', przegladarka: {}, wyslij: () => {}, zapiszWersje: async id => { wersje.push(id); return [...wersje]; } });
  z.zestaw = 'strona'; z.etapy = etapy; z.stan.sklad = ['planista', ...etapy]; z.zadanie = { opis: 'Strona', gotowe_gdy: ['działa'] };
  z.tura = async (rola, prompt, krok) => {
    tury.push({ rola, prompt, krok }); const [kto, wynik, pliki = []] = scenariusz.shift() ?? [];
    assert.equal(kto, rola, `kolej na: ${kto}, a pracuje ${rola}`); for (const p of pliki) z.dotkniete.set(p, 'zmieniony');
    return wynik;
  };
  return { z, tury, wersje };
}
const oddaj = (wiadomosc, uwagi = []) => ({ oddane: { tytul: 'Zmiana', wiadomosc, uwagi } }), werdykt = (dziala, lista) => ({ otwarto: true, werdykt: { dziala, wiadomosc: dziala ? 'Działa.' : 'Są usterki.', sprawdzone: dziala ? lista : [], uwagi: dziala ? [] : lista } });
const typy = (z, czat) => z.wpisy.filter(w => (czat ? w.czat === czat : !w.czat)).map(w => w.t);

{ // Zmiana u Grafika: robi ją Grafik, sprawdza Tester, Planista nie pracuje.
  const { z, tury, wersje } = zrob([['grafik', oddaj('Kot jest rudy.', ['Szalik to przykład']), ['style.css']], ['tester', werdykt(true, ['otwarto stronę', 'kliknięto kota'])]]);
  await z.napisz('Niech kot będzie rudy', { czat: 'grafik' });
  assert.deepEqual(tury.map(t => t.rola), ['grafik', 'tester']); assert.match(tury[0].prompt, /directly, without the Planner[\s\S]*Niech kot będzie rudy[\s\S]*"oddaj"/); assert.match(tury[1].prompt, /asked for directly: "Niech kot będzie rudy"[\s\S]*Kot jest rudy\./);
  assert.deepEqual(typy(z), ['prywatnie']); assert.deepEqual(typy(z, 'grafik'), ['ja', 'przekazanie', 'final']);
  const [, p, f] = z.wpisy.filter(w => w.czat === 'grafik'); assert.deepEqual(p.pliki, [{ plik: 'style.css', jak: 'zmieniony' }]); assert.equal(p.do, 'tester'); assert.equal(typeof p.trwalo, 'number');
  assert.equal(f.kto, 'tester'); assert.equal(f.sprawdzone, true); assert.deepEqual(f.zrobione, ['otwarto stronę', 'kliknięto kota']); assert.deepEqual(f.uwagi, ['Szalik to przykład']); assert.deepEqual(f.pliki, [{ plik: 'style.css', jak: 'zmieniony' }]);
  assert.deepEqual(wersje, [f.id]); assert.equal(z.stan.obecna, f.id); assert.equal(z.stan.faza, 'wolne'); assert.equal(z.czat, null); assert.deepEqual(z.stan.zrobione, ['planista', 'budowniczy', 'grafik', 'tester']);
  // Planista dowiaduje się o zmianie przy następnej wiadomości do zespołu, i tylko raz.
  tury.length = 0; z.tura = async (rola, prompt) => { tury.push({ rola, prompt }); return {}; };
  await z.napisz('Dodaj stopkę'); assert.equal(tury[0].rola, 'planista'); assert.match(tury[0].prompt, /asked Artist directly: "Niech kot będzie rudy"[\s\S]*Dodaj stopkę/); assert.equal(z.wpisy.at(-1).czat, undefined);
  await z.napisz('I jeszcze'); assert(!/directly/.test(tury[1].prompt));
  console.log('OK zmiana wprost u Grafika');
}
{ // Samo pytanie: agent odpowiada i nikt niczego nie sprawdza.
  const { z, tury, wersje } = zrob([['grafik', { odpowiedz: 'Zielony i kremowy.' }]]);
  await z.napisz('Jakich kolorów użyto?', { czat: 'grafik' });
  assert.equal(tury.length, 1); assert.deepEqual(typy(z, 'grafik'), ['ja', 'wiad']); assert.equal(z.wpisy.at(-1).tekst, 'Zielony i kremowy.'); assert.equal(wersje.length, 0); assert.equal(z.dopisek ?? null, null); assert.equal(z.stan.faza, 'wolne');
  // Agent, który odpisał zwykłym tekstem, też odpowiedział.
  const d = zrob([['budowniczy', { tekst: 'Plik nazywa się index.html.' }]]); await d.z.napisz('Jak się nazywa plik?', { czat: 'budowniczy' }); assert.equal(d.tury.length, 1); assert.equal(d.z.wpisy.at(-1).tekst, 'Plik nazywa się index.html.');
  // Ale tekst po zmianie plików to nie odpowiedź: trzeba oddać pracę.
  const t = zrob([['budowniczy', { tekst: 'Zrobione.' }, ['index.html']], ['budowniczy', oddaj('Dodano stopkę.')], ['tester', werdykt(true, ['otwarto'])]]); await t.z.napisz('Dodaj stopkę', { czat: 'budowniczy' });
  assert.match(t.tury[1].prompt, /haven't handed in/); assert.deepEqual(typy(t.z, 'budowniczy'), ['ja', 'przekazanie', 'final']);
  console.log('OK pytanie wprost');
}
{ // Tester odsyła do poprawki tego, kto zmieniał, a potem sprawdza jeszcze raz.
  const { z, tury } = zrob([['grafik', oddaj('Zmieniono tło.'), ['style.css']], ['tester', werdykt(false, ['Tekst nieczytelny'])], ['grafik', oddaj('Poprawiono kontrast.'), ['style.css', 'index.html']], ['tester', werdykt(true, ['sprawdzono kontrast'])]]);
  await z.napisz('Ciemniejsze tło', { czat: 'grafik' });
  assert.deepEqual(tury.map(t => t.rola), ['grafik', 'tester', 'grafik', 'tester']); assert.match(tury[2].prompt, /sent the work back[\s\S]*Tekst nieczytelny/); assert.match(tury[3].prompt, /back after fixes/); assert(!/Original conditions/.test(tury[3].prompt));
  assert.deepEqual(typy(z, 'grafik'), ['ja', 'przekazanie', 'przekazanie', 'przekazanie', 'final']); const f = z.wpisy.at(-1); assert.equal(f.sprawdzone, true); assert.deepEqual(f.pliki.map(p => p.plik).sort(), ['index.html', 'style.css']);
  // Po dwóch nieudanych poprawkach wynik mówi wprost, co nie działa.
  const d = zrob([['grafik', oddaj('A')], ['tester', werdykt(false, ['u1'])], ['grafik', oddaj('B')], ['tester', werdykt(false, ['u2'])], ['grafik', oddaj('C', ['przykład'])], ['tester', werdykt(false, ['u3'])]]);
  await d.z.napisz('Zmień', { czat: 'grafik' }); const k = d.z.wpisy.at(-1); assert.equal(k.t, 'final'); assert.equal(k.sprawdzone, false); assert.deepEqual(k.uwagi, ['przykład', 'u3']); assert.match(d.z.dopisek, /still sees problems: u3/);
  console.log('OK poprawki po pracy wprost');
}
{ // Wprost do Testera: sprawdza, a usterki naprawia ten, kto buduje.
  const { z, tury } = zrob([['tester', werdykt(true, ['sprawdzono formularz'])]]);
  await z.napisz('Sprawdź formularz', { czat: 'tester' }); assert.match(tury[0].prompt, /"werdykt"/); assert.deepEqual(typy(z, 'tester'), ['ja', 'wiad']); assert.equal(z.wpisy.at(-1).ok, true);
  const d = zrob([['tester', werdykt(false, ['Przycisk nie działa'])], ['budowniczy', oddaj('Naprawiono przycisk.'), ['index.html']], ['tester', werdykt(true, ['kliknięto przycisk'])]]);
  await d.z.napisz('Sprawdź przycisk', { czat: 'tester' }); assert.deepEqual(d.tury.map(t => t.rola), ['tester', 'budowniczy', 'tester']); assert.deepEqual(typy(d.z, 'tester'), ['ja', 'przekazanie', 'przekazanie', 'final']);
  console.log('OK wprost do Testera');
}
{ // Bez Testera w zespole agent sam ogłasza wynik.
  const { z, wersje } = zrob([['budowniczy', oddaj('Dodano stopkę.'), ['index.html']]], ['budowniczy']);
  await z.napisz('Dodaj stopkę', { czat: 'budowniczy' }); const f = z.wpisy.at(-1); assert.equal(f.t, 'final'); assert.equal(f.kto, 'budowniczy'); assert.equal(f.sprawdzone, null); assert.equal(f.tekst, 'Dodano stopkę.'); assert.equal(wersje.length, 1);
  console.log('OK praca wprost bez Testera');
}
{ // Wiadomości napisane w trakcie pracy czekają: najpierw te do zespołu, potem te do agentów.
  let pusc; const czekam = new Promise(r => { pusc = r; }), { z, tury } = zrob([]);
  z.tura = async (rola, prompt, krok) => { tury.push({ rola, prompt, krok }); if (tury.length === 1) { await czekam; z.dotkniete.set('a.css', 'nowy'); return oddaj('Pierwsza zmiana.'); } return rola === 'tester' ? werdykt(true, ['ok']) : rola === 'planista' ? {} : oddaj('Druga zmiana.'); };
  const bieg = z.napisz('Pierwsza', { czat: 'grafik' }); await new Promise(r => setTimeout(r, 20));
  z.napisz('Druga, do Budowniczego', { czat: 'budowniczy' }); z.napisz('Trzecia, do zespołu');
  assert.equal(z.kolejka.length, 2); assert.deepEqual(z.wpisy.filter(w => w.t === 'info').map(w => [w.kod, w.czat]), [['pozniejKto', 'budowniczy'], ['pozniej', undefined]]);
  pusc(); await bieg;
  assert.deepEqual(tury.map(t => t.rola), ['grafik', 'tester', 'planista', 'budowniczy', 'tester']); assert.match(tury[2].prompt, /asked Artist directly: "Pierwsza"[\s\S]*Trzecia, do zespołu/);
  assert.deepEqual(z.wpisy.filter(w => w.t === 'prywatnie').map(w => [w.kto, w.czat]), [['grafik', undefined], ['budowniczy', undefined]]); assert.equal(z.wpisy.filter(w => w.t === 'ja' && !w.czat).length, 1); assert.deepEqual(z.wpisy.filter(w => w.czat === 'grafik').at(1).pliki, [{ plik: 'a.css', jak: 'nowy' }]);
  console.log('OK kolejka przy pracy wprost');
}
{ // Do Planisty i do agenta spoza zespołu pisze się jak do zespołu. Zapis i odczyt zachowują rozmowy.
  const { z, tury } = zrob([['planista', {}], ['planista', {}]]);
  await z.napisz('Cześć', { czat: 'planista' }); await z.napisz('Hej', { czat: 'programista' }); assert.deepEqual(tury.map(t => t.rola), ['planista', 'planista']); assert(z.wpisy.every(w => !w.czat));
  const a = zrob([['grafik', oddaj('Gotowe.'), ['x.css']], ['tester', werdykt(true, ['ok'])]]); await a.z.napisz('Zmień', { czat: 'grafik' });
  const n = zrob([]).z.odtworz(JSON.parse(JSON.stringify(a.z.zapis()))); assert.deepEqual(n.wpisy.map(w => [w.t, w.czat ?? null]), a.z.wpisy.map(w => [w.t, w.czat ?? null])); assert.match(n.dopisek, /directly/); assert.match(n.historia(), /User \(directly to Artist\): Zmień[\s\S]*Tester finished a direct request/);
  console.log('OK zapis rozmów wprost');
}
console.log('OK praca wprost z agentem');
