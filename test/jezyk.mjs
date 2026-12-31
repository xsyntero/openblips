// Oba języki bez Claude. Uruchom z --jezyk=en na pustym korzeniu: szuka polskich resztek na każdym ekranie, potem przełącza na polski w ustawieniach.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { nativeTheme, app } from 'electron';
import { JEZYKI } from '../src/jezyki.mjs';
const klucze = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? klucze(v, `${p}${k}.`) : [`${p}${k}:${typeof v}${Array.isArray(v) ? v.length : typeof v === 'function' ? v.length : ''}`]));
export default async ({ w, js, zrzut, spij, klik, czekaj }) => {
  assert.deepEqual(klucze(JEZYKI.en), klucze(JEZYKI.pl)); nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860);
  const zle = [], teksty = () => js(`[document.title, ...[...document.querySelectorAll('body *')].flatMap(e => [...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data), e.getAttribute('aria-label'), e.title, e.placeholder, e.alt])].filter(x => typeof x === 'string' && x.trim())`);
  const sprawdz = async ekran => { const t = await teksty(), z = t.filter(x => /[ąćęłńóśźż]|undefined|\[object|NaN|=>/i.test(x) && x !== 'Polski'); console.log(ekran, t.length, 'napisów', z.length ? `ŹLE: ${JSON.stringify(z)}` : 'ok'); zle.push(...z); };
  await sprawdz('nowy projekt'); await zrzut('nowy');
  const id = await js(`window.zespol.utworz('A game where a cat catches fish')`); await js('location.reload()'); await spij(800); await czekaj(`document.querySelector('.wiersz-p')`, 20000);
  const s = (typ, d) => w.webContents.send('zdarzenie', typ, d, id), t = Date.now(); let n = 0; const wpis = d => s('wpis', { id: `t${++n}`, czas: t, ...d });
  const role = ['planista', 'programista', 'grafik', 'tester'], stan = (o, a = {}) => s('stan', { faza: 'praca', nazwa: 'Cat at the Harbor', sklad: role, ma: 'grafik', zrobione: ['planista', 'programista'], podglad: 'gra', agenci: { planista: { stan: 'czeka', teraz: ['oddalZadanie', 'programista'], czas: 21000 }, programista: { stan: 'skończył', teraz: ['oddalPrace', 'grafik'], czas: 151000 }, grafik: { stan: 'pracuje', teraz: ['poprawia', 'drawings.js'], od: t - 73000, czas: 0 }, tester: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }, ...a }, ...o });
  await spij(300); await sprawdz('pusty projekt'); stan({}); wpis({ t: 'ja', tekst: 'A game where a cat catches fish' });
  wpis({ t: 'pytania', kto: 'planista', pytania: [{ pytanie: 'What mood should the game have?', odpowiedzi: ['Calm and cozy', 'Funny'] }], odp: [null] }); wpis({ t: 'pytania', kto: 'planista', pytania: [{ pytanie: 'What mood should the game have?', odpowiedzi: ['Calm and cozy', 'Funny'] }, { pytanie: 'Who is it for?', odpowiedzi: ['Kids', 'The whole family'] }] });
  const etapy = [{ rola: 'programista' }, { rola: 'grafik', opcja: true, wlaczona: true }, { rola: 'tester', opcja: true, wlaczona: true }];
  wpis({ t: 'zespol', kto: 'planista', typ: 'inne', plan: ['A game for the whole family', 'One round takes a minute'], etapy }); wpis({ t: 'zespol', kto: 'planista', typ: 'gra', plan: ['x', 'y'], etapy, odp: ['tester'] });
  for (const Z of ['Write', 'Edit', 'Read', 'Glob', 'Grep']) wpis({ t: 'zgoda', kto: 'grafik', czyn: Z, cel: 'C:\\x.png', ...(Z !== 'Write' && { odp: Z === 'Edit' }) });
  await spij(500); await sprawdz('karty'); await zrzut('karty');
  wpis({ t: 'przekazanie', od: 'planista', do: 'programista', tytul: 'Harbor game', skrot: 'A small game.', opis: 'x', punkty: ['It starts', 'It ends'] }); wpis({ t: 'przekazanie', od: 'tester', do: 'programista', tytul: null, opis: '', punkty: ['The score stays at 0', 'Text is cut off'], poprawka: true });
  const lista = Object.keys(JEZYKI.en.krok).map(k => [k, k === 'czcionka' ? 'Rubik' : 'index.html']); wpis({ t: 'kroki', kto: 'grafik', lista, teraz: ['pisze', 'style.css', 120], trwa: true });
  for (const kod of Object.keys(JEZYKI.en.info)) wpis({ t: 'info', kod }); for (const kod of Object.keys(JEZYKI.en.blad)) wpis({ t: 'blad', kod, arg: 'tester' }); wpis({ t: 'blad', logowanie: true }); wpis({ t: 'limit', kiedy: t + 7.2e6 });
  wpis({ t: 'final', kto: 'planista', tekst: 'The game is ready.', zrobione: ['It plays'], uwagi: ['No sound'], podglad: 'gra' }); wpis({ t: 'przekazanie', od: 'programista', do: 'grafik', tytul: 'Ginger cat with a scarf', opis: 'Change the color of the cat.', punkty: ['The cat is ginger'] }); wpis({ t: 'kroki', kto: 'grafik', lista: lista.slice(3, 7), teraz: ['ekran'], trwa: true });
  wpis({ t: 'ja', tekst: 'Use these', cel: 'Start button', zdjecia: [{ plik: 'photos/cat.webp', mini: null }] }); wpis({ t: 'wersja', z: t - 1e8, przed: 'przed-1' }); wpis({ t: 'wersja', z: t, przed: 'przed-2', cofniete: true });
  await spij(500); await js(`document.querySelectorAll('#lista details').forEach(d => { d.open = true; })`); await spij(200); await sprawdz('praca'); await zrzut('praca');
  for (const [k, f] of Object.entries(JEZYKI.en.teraz)) { stan({}, { grafik: { stan: 'pracuje', teraz: [k, 'tester'], od: t - 5000, czas: 0 } }); await spij(30); const x = await js(`document.querySelectorAll('.stacja')[2].innerText`); assert(x.toLowerCase().includes(f('tester').toLowerCase()), `${k}: ${x}`); }
  for (const i of [0, 2]) { await klik('.stacja .agent', i); await spij(300); await sprawdz(`wątek ${i}`); if (i) await zrzut('watek'); await klik('#wrocZespol'); await spij(250); }
  for (const faza of ['stop', 'limit', 'blad', 'wolne']) { stan({ faza, ma: null }); await spij(120); await sprawdz(`faza ${faza}`); }
  wpis({ t: 'final', kto: 'planista', tekst: 'Done again.', zrobione: [], uwagi: [], nastepne: ['Add a night level'], podglad: 'gra' }); stan({ faza: 'wolne', ma: null, wersje: [`t${n}`], obecna: null }); await spij(300); assert.equal(await js(`document.querySelectorAll('.wersja').length + '/' + document.querySelectorAll('.nastepne button').length`), '1/1'); await sprawdz('co dalej');
  s('aktualizacja', '9.9.9'); await klik('#nowy'); await js(`document.getElementById('pole').value = 'my draft'`);
  await klik('#pokazUstawienia'); await spij(400); await sprawdz('ustawienia'); await zrzut('ustawienia');
  await klik('#ustawienia input[value=pl]'); await czekaj(`document.documentElement.lang === 'pl'`, 3000); await spij(400); await zrzut('po-polsku');
  console.log('po zmianie:', await js(`document.querySelector('#ustawienia h2').textContent + ' / ' + document.getElementById('nowy').textContent + ' / szkic: ' + document.getElementById('pole').value + ' / ' + document.querySelector('.stacja').innerText.split('\\n')[0]`));
  const plik = path.join(process.argv.find(a => a.startsWith('--korzen=')).slice(9), 'ustawienia.json'); assert.equal(JSON.parse(fs.readFileSync(plik, 'utf8')).jezyk, 'pl');
  await klik('#ustawienia input[value=auto]'); await spij(300); console.log('jak w Windowsie:', app.getPreferredSystemLanguages()[0], '→', await js(`document.documentElement.lang`)); assert.equal(JSON.parse(fs.readFileSync(plik, 'utf8')).jezyk, 'auto');
  assert.deepEqual(zle, []); console.log('OK języki');
};
