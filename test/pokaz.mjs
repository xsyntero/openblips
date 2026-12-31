// Obejrzenie wyglądu bez Claude. Rozmowy przygotowuje test/pokaz-dane.mjs. Opcje przed --ukryte: --motyw=light|dark --rozmiar=1360x860
import { nativeTheme } from 'electron';
const opcja = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
export default async ({ w, js, zrzut, spij, klik, czekaj }) => {
  const [sz, wy] = opcja('rozmiar', '1360x860').split('x').map(Number); w.setContentSize(sz, wy); nativeTheme.themeSource = opcja('motyw', 'dark'); await spij(500);
  const id = await js(`document.querySelector('[aria-current=true]').dataset.id`), s = (typ, d) => w.webContents.send('zdarzenie', typ, d, id), t = Date.now(), gora = () => js(`document.getElementById('lista').scrollTop = 0`), przepelnienie = () => js(`[...document.querySelectorAll('#okno *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.tagName + '.' + String(e.className).slice(0, 60)).slice(0, 5)`);
  await zrzut('final'); await gora(); await spij(150); await zrzut('gora'); console.log('przepełnienia', await przepelnienie());
  const stan = (ma, a, zrobione, faza = 'praca') => s('stan', { faza, nazwa: 'Kot w porcie', sklad: ['planista', 'programista', 'grafik', 'tester'], ma, zrobione, podglad: 'gra', agenci: { planista: { stan: 'skończył', teraz: ['oddalZadanie', 'programista'], czas: 21000 }, programista: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }, grafik: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }, tester: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }, ...a } });
  s('projekt', { id, nazwa: 'Kot w porcie', faza: 'praca', kto: 'grafik', pyta: false, zmieniono: t, sklad: ['planista', 'programista', 'grafik', 'tester'] });
  stan('grafik', { programista: { stan: 'skończył', teraz: ['oddalPrace', 'grafik'], czas: 151000 }, grafik: { stan: 'pracuje', teraz: ['poprawia', 'rysunki.js'], od: t - 73000, czas: 0 } }, ['planista', 'programista']);
  s('wpis', { id: 'x1', t: 'ja', czas: t, tekst: 'Niech kot będzie rudy i ma szalik' });
  s('wpis', { id: 'x2', t: 'przekazanie', od: 'programista', do: 'grafik', czas: t, tytul: 'Rudy kot z szalikiem', opis: 'Zmień kolor kota i dodaj szalik. Rysunki są w pliku rysunki.js.', punkty: ['Kot jest rudy na każdym ekranie', 'Szalik widać też w biegu'] });
  s('wpis', { id: 'x3', t: 'kroki', kto: 'grafik', czas: t, lista: [['przeglada'], ['czyta', 'rysunki.js'], ['otwieraKomp'], ['klika', 'Graj']], teraz: ['poprawia', 'rysunki.js'], trwa: true });
  await js(`document.getElementById('lista').scrollTop = 1e6`); await spij(1200); await zrzut('praca');
  if (sz >= 1120) await klik('.stacja .agent', 2); else await klik('#przelaczZespol'); await spij(700); await zrzut(sz >= 1120 ? 'watek' : 'panel');
  if (sz >= 1120) await klik('#wrocZespol'); else await klik('#zespol header .kolko');
  s('wpis', { id: 'x4', t: 'zgoda', kto: 'grafik', czas: t, czyn: 'Write', cel: 'C:\\Users\\ania\\Pictures\\kot.png' });
  s('wpis', { id: 'x5', t: 'pytania', kto: 'planista', czas: t, pytania: [{ pytanie: 'Jaki nastrój ma mieć gra?', odpowiedzi: ['Spokojny i przytulny', 'Wesoły i zwariowany', 'Nocny i tajemniczy'] }, { pytanie: 'Dla kogo jest?', odpowiedzi: ['Dla dzieci', 'Dla całej rodziny'] }] });
  stan('grafik', { programista: { stan: 'skończył', teraz: ['oddal'], czas: 151000 }, grafik: { stan: 'pyta', teraz: ['czekaZgoda'], czas: 80000 } }, ['planista', 'programista']); await spij(700); await zrzut('pytania');
  s('wpis', { id: 'x6', t: 'zespol', kto: 'planista', czas: t, plan: ['Wesoła gra dla całej rodziny', 'Runda trwa minutę', 'Na końcu wynik'], etapy: [{ rola: 'programista' }, { rola: 'grafik', opcja: true, wlaczona: true }, { rola: 'tester', opcja: true, wlaczona: false }] }); await spij(500); await js(`[...document.querySelectorAll('.karta .lacze')].at(-1).click()`); await spij(600); await zrzut('zespol');
  s('wpis', { id: 'x7', t: 'limit', czas: t, kiedy: t + 7.2e6 }); s('wpis', { id: 'x8', t: 'blad', czas: t, kod: 'przeciazenie' }); stan(null, {}, ['planista'], 'limit'); await spij(500); await zrzut('limit');
  await klik('#nowy'); await spij(700); await zrzut('nowy'); console.log('przepełnienia', await przepelnienie());
  await js(`document.querySelector('[data-id="${id}"]').click()`); await spij(500); await js(`[...document.querySelectorAll('.final .guzik')].at(-2).click()`); await czekaj(`document.querySelector('#podglad iframe')`, 5000); await spij(1500); await zrzut('podglad'); await klik('#telefon'); await spij(700); await zrzut('telefon');
};
