// Przykładowe rozmowy do testu listy: node test/project-list-data.mjs <korzeń>
import fs from 'node:fs'; import path from 'node:path';
const r = path.join(process.argv[2], 'rozmowy'); fs.mkdirSync(r, { recursive: true });
const nazwy = ['Pierwszy', 'Drugi projekt', 'Bardzo długa nazwa projektu, która na pewno się nie zmieści w wąskiej kolumnie', ...Array.from({ length: 11 }, (_, i) => `Projekt ${i + 4}`)], fazy = ['wolne', 'praca', 'limit', 'blad', 'stop'];
nazwy.forEach((nazwa, i) => {
  fs.mkdirSync(path.join(process.argv[2], 'projekty', `p${i}`), { recursive: true });
  const f = fazy[i % 5], gra = i % 2, sklad = gra ? ['planista', 'programista', 'grafik', 'tester'] : ['planista', 'budowniczy', 'tester'], zmieniono = Date.now() - i * i * 9e6;
  fs.writeFileSync(path.join(r, `p${i}.json`), JSON.stringify({ wersja: 1, zmieniono, nr: 30, sesje: {}, kolejka: [], zestaw: gra ? 'gra' : 'strona', etapy: sklad.slice(1), krok: f === 'wolne' ? null : { rola: 'planista', prompt: 'x' }, stan: { faza: f, nazwa, tytul: nazwa, sklad, agenci: Object.fromEntries(sklad.map(k => [k, { stan: 'czeka', teraz: 'Oddał pracę i czeka na wynik od następnej osoby w zespole' }])), ma: null, zrobione: [], podglad: 'Zobacz' }, wpisy: Array.from({ length: i + 5 }, (_, n) => ({ id: `w${n + 1}`, czas: zmieniono, ...(n % 2 ? { t: 'wiad', kto: 'planista', tekst: `${nazwa}: odpowiedź ${n} `.repeat(6) } : { t: 'ja', tekst: `Prośba ${n}` }) })) }));
});
fs.writeFileSync(path.join(r, 'zepsuty.json'), '{"wersja":1,');
