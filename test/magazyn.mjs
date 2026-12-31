// Zapis i odtwarzanie rozmowy, bez Claude i bez okna.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Magazyn } from '../src/magazyn.mjs'; import { Zespol } from '../src/zespol.mjs';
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
m.zapisz('p2', () => a.zapis()); m.wszystko(); assert(m.jest('p2')); assert(!fs.readdirSync(b).some(x => x.endsWith('.nowy')));
console.log('OK magazyn');
