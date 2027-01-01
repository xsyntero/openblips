// Zapis i odtwarzanie rozmowy, bez Claude i bez okna.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Magazyn } from '../src/storage.mjs'; import { Zespol } from '../src/team.mjs';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'magazyn-')), log = [], m = new Magazyn(b, (...x) => log.push(x.join(' '))), spij = ms => new Promise(r => setTimeout(r, ms));
const nowy = () => new Zespol({ folder: b, claude: () => null, przegladarka: null, wyslij() {}, tytul: 'Łódź i żółw' });
const a = nowy(); a.wpis({ t: 'ja', tekst: 'Zrób „stronę” ąęł' }); a.wpis({ t: 'kroki', kto: 'planista', lista: ['x'], teraz: 'pisze', trwa: true });
const p = a.pytaj({ t: 'pytania', kto: 'planista', pytania: [{ pytanie: 'Jaki?', odpowiedzi: ['a', 'b'] }] }, 'Czeka'); p.catch(() => {});
a.pokaz({ faza: 'praca' }); a.krok = { rola: 'planista', prompt: 'P' }; a.sesje = { planista: 's1' }; a.kolejka = ['dopisek'];
let ile = 0; for (let i = 0; i < 50; i++) m.zapisz('p1', () => (ile++, a.zapis())); assert(!m.jest('p1')); await spij(700); assert.equal(ile, 1); assert(m.jest('p1'));
fs.writeFileSync(path.join(b, 'zly.json'), '{"wersja":1,"wpi'); fs.writeFileSync(path.join(b, 'inny.json'), '{"wersja":9}');
const d = m.wczytaj(); assert.deepEqual(d.map(x => x.id), ['p1']); assert.equal(log.length, 2); assert.equal(fs.readFileSync(path.join(b, 'zly.json'), 'utf8'), '{"wersja":1,"wpi');
const o = nowy().odtworz(d[0]); assert.equal(o.stan.faza, 'stop'); assert.equal(o.stan.agenci.planista.stan, 'zatrzymany'); assert.equal(o.wpisy[1].trwa, false); assert.equal(o.wpisy[2].przerwane, true); assert.equal(o.wpisy.at(-1).t, 'info');
assert.deepEqual([o.krok.prompt, o.sesje.planista, o.kolejka[0], o.stan.tytul], ['P', 's1', 'dopisek', 'Łódź i żółw']); assert.equal(o.zmieniono, a.zmieniono);
const id = o.wpis({ t: 'info', tekst: 'z' }).id; assert.equal(o.wpisy.filter(x => x.id === id).length, 1);
a.pokaz({ faza: 'wolne' }); a.krok = null; assert.equal(nowy().odtworz(structuredClone(a.zapis())).stan.faza, 'wolne');
// Praca przerwana zamknięciem: przepracowany odcinek zostaje w czasie agenta, a godzina z zamkniętą aplikacją się nie liczy.
const H = 3600e3, k = nowy(); k.ustaw('planista', 'pracuje', ['pisze']); Object.assign(k.stan.agenci.planista, { czas: 60e3, od: Date.now() - 120e3 }); k.pokaz({ faza: 'praca' }); k.krok = { rola: 'planista', prompt: 'P' };
const przerwany = zmien => { const d = structuredClone(k.zapis()); d.zapisano -= H; d.stan.agenci.planista.od -= H; zmien?.(d); return nowy().odtworz(d); }, okolo = (ms, cel) => assert(Math.abs(ms - cel) < 1500, `czas pracy ${ms} ms zamiast ${cel} ms`);
const r = przerwany(); okolo(r.stan.agenci.planista.czas, 180e3); r.ustaw('planista', 'pracuje', ['pisze']); okolo(r.czasPracy('planista'), 180e3);
okolo(przerwany(d => { delete d.zapisano; d.zmieniono = d.stan.agenci.planista.od + 90e3; }).stan.agenci.planista.czas, 150e3);     // zapis z 0.7.0 nie ma `zapisano`, więc liczy się ostatni wpis
okolo(przerwany(d => { d.zapisano = d.stan.agenci.planista.od - 5e3; }).stan.agenci.planista.czas, 60e3);     // cofnięty zegar nie odejmuje czasu
m.zapisz('p2', () => a.zapis()); m.wszystko(); assert(m.jest('p2')); assert(!fs.readdirSync(b).some(x => x.endsWith('.nowy')));
console.log('OK magazyn');
