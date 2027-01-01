// Wygląd „Wyspy ze sztafetą” w oknie, bez Claude: wymiary, zaczepy i ciasne rozmiary. Dane: node test/project-list-data.mjs <korzeń>
// Całość po kolei trwa ok. 3,5 minuty. Szybciej pięcioma częściami, najwyżej cztery okna naraz, każda na własnym korzeniu (jedna część: opcja --czesc=1 do 5):
//   for c in 1 2 3 4 5; do [ $c = 5 ] && wait -n; (K="$(cygpath -m "$(mktemp -d)")"; node test/project-list-data.mjs "$K"; LIM=90 bash notatki/okno.sh wyspy "$K" "$K/zrzuty" --czesc=$c > "$K/wynik.txt" 2>&1; echo "część $c: $(grep -E 'BŁĄD|KONIEC' "$K/wynik.txt") $K") & done; wait
// Nowy blok: funkcja, która zaczyna i kończy w stanie wyjściowym (rozmowa zespołu, panel zwinięty, 1360 × 860, ciemny motyw), dopisana do CZESCI na dole pliku.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { ipcMain, nativeTheme } from 'electron';
export default async ({ w, js, zrzut, spij, klik, czekaj, menu }) => {
  if (process.argv.includes('--widoczne')) { w.setAlwaysOnTop(true); w.moveTop(); await spij(8000); return; }     // samo okno do zdjęcia paska przycisków Windows. Bez opcji electrona --disable-features=CalculateNativeWinOcclusion zdjęcie jest puste
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); await spij(400);
  const id = await js(`document.querySelector('.wiersz-p[aria-current]').dataset.id`), s = (typ, d) => w.webContents.send('zdarzenie', typ, d, id), t = Date.now();
  const prost = sel => js(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); })()`);
  // Znaczek roli celowo wystaje 8 punktów poza twarz, więc na czas pomiaru znika. Reszta liczy się bez wyjątków.
  const przepelnienie = () => js(`(() => { const zn = [...document.querySelectorAll('#okno [class^="ag-"] > .absolute.-right-2')]; zn.forEach(e => { e.style.display = 'none'; }); try { return [...document.querySelectorAll('#okno *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.tagName + '.' + String(e.className).slice(0, 60)).slice(0, 5); } finally { zn.forEach(e => { e.style.display = ''; }); } })()`);
  const CZTERECH = ['planista', 'programista', 'grafik', 'tester'], DZIESIEC = ['planista', 'budowniczy', 'programista', 'grafik', 'tester', 'w-a', 'w-b', 'w-c', 'w-d', 'w-e'];     // w-… to agenci, których już nie ma
  // Dwaj pierwsi skończyli, trzeci pracuje, reszta czeka.
  const stan = async (sklad, o = {}) => { s('stan', { faza: 'praca', nazwa: 'Kot w porcie', sklad, ma: sklad[2] ?? null, zrobione: sklad.slice(0, 2), podglad: 'gra', agenci: Object.fromEntries(sklad.map((k, i) => [k, i < 2 ? { stan: 'skończył', teraz: ['oddal'], czas: 61000 } : i === 2 ? { stan: 'pracuje', teraz: ['poprawia', 'gra.js'], od: t - 5000, czas: 0 } : { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }])), ...o }); await spij(150); };
  // Druga runda: agenci mają jeszcze stan, czynność i czas z poprzedniej, ale zaczął dopiero drugi.
  const drugaRunda = () => stan(CZTERECH, { ma: 'programista', zrobione: ['planista'], agenci: Object.fromEntries(CZTERECH.map(k => [k, k === 'programista' ? { stan: 'pracuje', teraz: ['poprawia', 'gra.js'], od: t - 5000, czas: 0 } : { stan: 'skończył', teraz: ['oddal'], czas: 61000 }])) });
  const wolnyRog = () => js(`[10, 40, 74, 108, 138].every(x => !document.elementsFromPoint(innerWidth - x, 26).some(e => e.matches('button, a, input, textarea, [role=tab], [role=separator]')))`);
  // Uchwyt panelu prawdziwą myszą.
  const szerokosc = async sel => { const [l, , p] = await prost(sel); return p - l; }, mysz = (type, x) => w.webContents.sendInputEvent({ type, x, y: 300, button: 'left', clickCount: 1, modifiers: type === 'mouseUp' ? [] : ['leftButtonDown'] });
  const przesun = async o => { const x = (await prost('#panel'))[0] + 5; mysz('mouseDown', x); await spij(50); mysz('mouseMove', x + o); await spij(100); mysz('mouseUp', x + o); await spij(100); return szerokosc('#panel'); };
  const klatki = () => js(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  // Pasek zna swoją szerokość dopiero po klatce, a ukryte okno rysuje jedną na sekundę: dwie klatki i chwila na przerysowanie.
  const rozmiar = async (sz, wy, zoom) => { w.setContentSize(sz, wy); w.webContents.setZoomFactor(zoom); await czekaj(`Math.abs(innerWidth - ${sz / zoom}) < 4 && Math.abs(innerHeight - ${wy / zoom}) < 4`, 5000); await klatki(); await spij(150); };
  const wpis = d => s('wpis', { czas: t, ...d }), tlo = sel => js(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).backgroundColor`);
  // Pomocnicze do pola pisania. ResizeObserver działa dopiero przy klatce, więc po zmianie wysokości czekamy na skutek.
  const DOL = `(l => l.scrollHeight - l.scrollTop - l.clientHeight < 2)(document.getElementById('lista'))`;
  const NAD = `[...document.querySelectorAll('.wpisy > li')].at(-1).getBoundingClientRect().bottom <= document.getElementById('pisanie').getBoundingClientRect().top + 1`;     // nad całą osłoną, więc także nie za mgłą gradientu
  const ZMIERZONE = `Math.abs(parseFloat(document.querySelector('main').style.getPropertyValue('--pole')) - document.getElementById('pisanie').getBoundingClientRect().height) <= 1`;
  const DZIEWIEC = Array(9).fill('linia tekstu').join('\n'), BIALY = 'rgb(244, 242, 246)';
  const wPolu = async tekst => { await js(`(() => { const p = document.getElementById('pole'); p.value = ${JSON.stringify(tekst)}; p.dispatchEvent(new Event('input', { bubbles: true })); })()`); await czekaj(ZMIERZONE, 5000); };
  const wyzej = async (y = 0) => { await js(`(l => { l.scrollTop = ${y}; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })(document.getElementById('lista'))`); await spij(150); }, gdzieLista = () => js(`Math.round(document.getElementById('lista').scrollTop)`);
  const zeton = () => js(`(z => [z.innerText.trim(), z.querySelectorAll('.blip').length, z.tagName, getComputedStyle(z).color].join('|'))(document.getElementById('zeton'))`);
  const adresat = () => js(`(p => [p.placeholder, p.getAttribute('aria-label')])(document.getElementById('pole'))`);
  const rzedy = () => js(`(() => { const r = i => document.getElementById(i).getBoundingClientRect(), s = i => { const b = r(i); return (b.top + b.bottom) / 2; }, y = ['dodajZdjecia', 'stop', 'wyslij'].map(s); return { nad: r('pole').bottom <= r('dodajZdjecia').top, rowno: Math.max(...y) - Math.min(...y) <= 1, wyslij: [r('wyslij').width, r('wyslij').height].map(Math.round).join() }; })()`);
  // Rozmowa dłuższa niż okno, z pytaniem w środku.
  const dlugaRozmowa = async () => {
    for (let i = 0; i < 6; i++) wpis({ id: `e${i}`, t: 'wiad', kto: 'planista', tekst: `Wiadomość ${i}. `.repeat(20) });
    wpis({ id: 'g1', t: 'pytania', kto: 'planista', pytania: [{ pytanie: 'Jaki ma być kot?', odpowiedzi: ['Rudy', 'Czarny'] }] });
    for (let i = 0; i < 4; i++) wpis({ id: `h${i}`, t: 'wiad', kto: 'planista', tekst: `Dopisek ${i}. `.repeat(20) });
    await czekaj(`document.querySelector('[data-id=h3]') && ${ZMIERZONE} && ${DOL} && ${NAD}`, 5000);
  };
  // Kto czyta wyżej, tego nic nie przewija: ani rosnące pole, ani nowy wpis. Przycisk powrotu mieści się w jednej linii tuż nad polem.
  const czytamWyzej = async gdzie => {
    await wPolu(''); await wyzej(40); await czekaj(`document.getElementById('najnowsze')`, 3000);
    wpis({ id: `f${gdzie}`, t: 'wiad', kto: 'planista', tekst: 'Nowy wpis, gdy ktoś czyta wyżej' }); await czekaj(`document.querySelector('[data-id="f${gdzie}"]')`, 3000);
    await wPolu(DZIEWIEC);     // klatka z nową wysokością pola obsłużyła też nowy wpis
    assert.equal(await gdzieLista(), 40, `lista uciekła czytającemu, ${gdzie}`);
    for (const t of [DZIEWIEC, '']) {
      await wPolu(t);
      const n = await js(`(() => { const e = document.getElementById('najnowsze'), b = e.getBoundingClientRect(), f = document.getElementById('formularz').getBoundingClientRect(), s = document.getElementById('stop').getBoundingClientRect(), z = document.createRange(); z.selectNodeContents(e.lastChild); return { linie: z.getClientRects().length, wysokosc: Math.round(b.height), miesci: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight && b.left >= f.left && b.right <= f.right, odstep: f.top - b.bottom, stop: s.height > 0 && s.top >= b.bottom, klik: !!document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2).closest('#najnowsze') }; })()`);
      assert(n.odstep >= 4 && n.odstep <= 16, `przycisk powrotu nie siedzi tuż nad polem: ${n.odstep}, ${gdzie}`);
      assert.deepEqual({ ...n, odstep: 0 }, { linie: 1, wysokosc: 36, miesci: true, odstep: 0, stop: true, klik: true }, `przycisk powrotu, ${gdzie}`);
    }
    await zrzut(`czytam-wyzej-${gdzie}`); await klik('#najnowsze'); await czekaj(`${DOL} && ${NAD} && !document.getElementById('najnowsze')`, 5000);
  };
  // Element pod polem po dostaniu fokusu wjeżdża w widoczne miejsce. `widac` to to, co człowiek widzi zamiast ukrytego pola radio.
  const fokusNad = async (sel, gdzie, widac = sel) => {
    await js(`document.querySelector('#lista').focus()`);
    await js(`(() => { const l = document.getElementById('lista'), e = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), w = document.getElementById('wyslij').getBoundingClientRect(); l.scrollTop += e.top - w.top; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })()`); await spij(150);
    assert.deepEqual(await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}), x = document.querySelector(${JSON.stringify(widac)}), f = document.getElementById('formularz').getBoundingClientRect(), bylo = x.getBoundingClientRect().bottom > f.top; e.focus(); return [bylo, x.getBoundingClientRect().bottom <= f.top, document.activeElement === e, document.getElementById('srodek').scrollTop]; })()`), [true, true, true, 0], `${sel} zostaje pod polem albo przesuwa całe okno, ${gdzie}`);
  };
  // Tab prawdziwym klawiszem: którędy idzie fokus, zaczynając od `skad`.
  const tabem = async (skad, ile) => {
    await js(`document.getElementById('${skad}').focus()`); const droga = [skad];
    for (let i = 0; i < ile; i++) { for (const type of ['keyDown', 'keyUp']) w.webContents.sendInputEvent({ type, keyCode: 'Tab' }); await spij(120); droga.push(await js(`document.activeElement.id`)); }
    return droga;
  };

  // Najdłuższe dozwolone imię: 24 znaki. Bloki 2-5 go potrzebują, a zmiana jest widoczna po ponownym wczytaniu okna.
  await js(`window.zespol.zmienAgenta('budowniczy', { nazwa: 'Budowniczy Wielkich Gier' })`); await js('location.reload()'); await spij(800); await czekaj(`document.querySelector('.wiersz-p[aria-current]')`, 20000);

  // 1. Układ: tło, trzy kolumny, wyspy.
  const uklad = async () => {
    await stan(CZTERECH);
    assert.equal(await js(`getComputedStyle(document.body).backgroundColor`), 'rgb(17, 16, 19)');
    let [, g, , d] = await prost('#srodek'); assert.deepEqual([g, d], [10, 850]); assert.equal(await js(`getComputedStyle(document.getElementById('srodek')).borderTopLeftRadius`), '22px');
    assert.equal((await prost('#listwa'))[2], 1350); assert(await wolnyRog(), 'coś klikalnego pod przyciskami okna (panel zwinięty)');
    await klik('#listwa-postep'); await spij(400); const [pl, pg, pp] = await prost('#panel'); assert.deepEqual([pg, pp], [10, 1350]); assert.equal(pl - (await prost('#srodek'))[2], 10); assert(await wolnyRog(), 'coś klikalnego pod przyciskami okna (panel otwarty)');
    assert((await prost('#srodek'))[2] - (await prost('#srodek'))[0] >= 420, 'rozmowa węższa niż 420 obok panelu');
    // Chwycenie nie rusza panelu, ruch zmienia szerokość o tyle samo, a na maksimum rozmowa ma dalej 420.
    assert.equal(await szerokosc('#panel'), 440); assert.equal(await przesun(0), 440, 'panel skacze przy chwyceniu'); assert.equal(await przesun(-40), 480); assert.equal(await przesun(40), 440);
    w.setMinimumSize(900, 400); w.setContentSize(1360, 540); await spij(300); assert.equal((await prost('#panel'))[2], 1354); assert.equal(await przesun(0), 440, 'panel skacze przy chwyceniu (odstęp 6)'); w.setMinimumSize(900, 580);
    for (const x of [1360, 1500]) { w.setContentSize(x, 860); await spij(300); const max = await przesun(-700); assert.equal(await przesun(-60), max, 'to jeszcze nie największa szerokość'); assert(await szerokosc('#srodek') >= 420, `rozmowa węższa niż 420 przy najszerszym panelu, okno ${x}`); }
    w.setContentSize(1360, 860); await spij(300); assert.equal(await przesun(await szerokosc('#panel') - 440), 440); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 });     // kursor schodzi z uchwytu, żeby nie podświetlał go na zrzutach
    // Ukryte okno rysuje klatkę na sekundę i dopiero w niej przełącza układ, więc czekamy na układ, a nie na czas.
    w.setContentSize(1000, 700); await czekaj(`document.getElementById('listwa')`, 5000); await spij(400); assert(await wolnyRog(), 'coś klikalnego pod przyciskami okna (panel nałożony)'); assert.deepEqual(await przepelnienie(), []);
    w.setContentSize(1360, 860); await czekaj(`!document.getElementById('listwa')`, 5000); await spij(300); await zrzut('uklad'); await klik('#zwinPanel'); await spij(300);
  };

  // 2. Lewy pasek: karta projektu, wiersz zespołu, wiersze agentów.
  const lewyPasek = async () => {
    await stan(CZTERECH);
    assert.equal(await js(`getComputedStyle(document.querySelector('.wiersz-p[aria-current]').closest('li')).borderTopLeftRadius`), '18px');
    assert.equal(await js(`document.querySelectorAll('#czat-zespol .twarze > *').length`), 4); assert.equal(await js(`document.querySelector('#czat-zespol small').textContent`), '4 agenci, gotowe etapy: 2 z 4');
    assert.equal(await js(`document.querySelector('.czat-a[data-k=grafik] small').textContent`), 'Poprawia gra.js'); assert(await js(`!!document.querySelector('#rozmowy li:nth-of-type(4) .kropki') && !document.querySelector('.wiersz-p .kropki')`));
    assert.equal(await js(`getComputedStyle(document.querySelector('.czat-a[data-k=tester] b')).color === getComputedStyle(document.querySelector('.czat-a[data-k=tester] small')).color`), false, 'imię czekającego ma mieć kolor agenta');
    await stan(DZIESIEC); assert.equal(await js(`[...document.querySelectorAll('#czat-zespol .twarze > *')].length + ' ' + document.querySelector('#czat-zespol .reszta').textContent`), '4 +7'); assert.equal(await js(`document.querySelector('#czat-zespol small').textContent`), '10 agentów, gotowe etapy: 2 z 10');
    // W najmniejszym oknie liczba gotowych etapów ma być cała widoczna, także w drugiej linii.
    const caly = () => js(`(() => { const e = document.querySelector('#czat-zespol small'); return e.clientWidth > 0 && e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight + 1; })()`);
    w.setContentSize(900, 580); await czekaj(`document.querySelector('#projekty').clientWidth < 220`, 5000); for (const sk of [DZIESIEC, CZTERECH]) { await stan(sk); assert(await caly(), `ucięta linijka zespołu, agentów: ${sk.length}`); }
    w.setContentSize(1360, 860); await czekaj(`document.querySelector('#projekty').clientWidth > 250`, 5000);
    await stan(DZIESIEC.slice(0, 2), { faza: 'wolne', ma: null }); assert.equal(await js(`document.querySelector('#czat-zespol small').textContent`), '2 agenci, wszystkie etapy gotowe');
    await stan(['planista'], { zrobione: [], ma: null }); assert(!(await js(`!!document.getElementById('rozmowy')`)));
    await stan(DZIESIEC); assert.deepEqual(await przepelnienie(), []);
    assert(await js(`(() => { const e = document.querySelector('.czat-a[data-k=budowniczy] b'); return e.textContent === 'Budowniczy Wielkich Gier' && e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === 'ellipsis'; })()`), 'długie imię ma kończyć się wielokropkiem'); await zrzut('lewy-pasek');
  };

  // 3. Pasek sztafety: kolejność, stany, klikanie, mieszczenie się.
  const sztafeta = async () => {
    await stan(['planista'], { zrobione: [], ma: null }); assert(!(await js(`!!document.getElementById('sztafeta')`)));
    await stan(CZTERECH); assert.deepEqual(await js(`[...document.querySelectorAll('#sztafeta .przystanek')].map(p => p.dataset.k)`), CZTERECH); assert.equal(await js(`document.querySelectorAll('#sztafeta .stacja').length`), 0);
    assert.deepEqual(await js(`[...document.querySelectorAll('#sztafeta .odcinek')].map(o => o.classList.contains('pelny'))`), [true, true, false]);
    assert.deepEqual(await js(`[...document.querySelectorAll('#sztafeta .przystanek')].map(p => [p.classList.contains('pracuje'), p.classList.contains('czeka')].join())`), ['false,false', 'false,false', 'true,false', 'false,true']);
    // Odcinek przechodzi z koloru agenta w kolor następnego, a czekający ma imię w cichym kolorze bez przezroczystości.
    assert(await js(`(() => { const o = document.querySelector('#sztafeta .odcinek.pelny'), kolor = k => getComputedStyle(document.querySelector('#sztafeta .przystanek[data-k=' + k + ']')).getPropertyValue('--a'), c = getComputedStyle(o); return c.getPropertyValue('--a') === kolor('planista') && c.getPropertyValue('--b') === kolor('programista') && c.backgroundImage.startsWith('linear-gradient'); })()`), 'odcinek nie przechodzi z koloru w kolor');
    assert.deepEqual(await js(`(() => { const p = document.querySelector('#sztafeta .czeka'), b = p.querySelector('b'); return [getComputedStyle(b).color, getComputedStyle(b).opacity, getComputedStyle(p).opacity, getComputedStyle(p.firstElementChild).opacity]; })()`), ['rgb(169, 166, 174)', '1', '1', '0.45']);
    assert((await js(`document.getElementById('zdanie').textContent`)).includes('Grafik')); assert.equal(await js(`document.getElementById('sztafeta').dataset.tryb`), 'pelny');
    await klik('#sztafeta .przystanek[data-k=programista]'); await czekaj(`document.getElementById('profil')`, 3000); assert.equal(await js(`document.querySelector('#sztafeta [aria-current=true]').dataset.k`), 'programista'); await zrzut('sztafeta-agent'); await klik('#czat-zespol'); await spij(200);
    // Druga runda: liczy się tylko to, kto zaczął w tej. To samo mówią zakładka Postęp, lewy pasek i karta agenta (blok „runda”).
    await drugaRunda();
    assert.deepEqual(await js(`[...document.querySelectorAll('#sztafeta .odcinek')].map(o => o.classList.contains('pelny'))`), [true, false, false]);
    assert.deepEqual(await js(`[...document.querySelectorAll('#sztafeta .przystanek')].map(p => [p.classList.contains('czeka'), !!p.querySelector('.czas').textContent, p.querySelector('.blip').dataset.mina, p.getAttribute('aria-label').split('.')[0]].join())`), ['false,true,gotowe,Planista, gotowe', 'false,true,pisze,Programista, pracuje', 'true,false,czeka,Grafik, czeka', 'true,false,czeka,Tester, czeka']); await zrzut('sztafeta-runda-2');
    // Zatrzymany w poprzednim zadaniu też jeszcze nie zaczął, dopóki trwa nowa praca. Po samym zatrzymaniu jego stacja zostaje.
    const po = async (faza, ma) => { await stan(CZTERECH, { faza, ma, zrobione: ['planista'], agenci: { planista: { stan: 'skończył', teraz: ['oddal'], czas: 61000 }, programista: { stan: faza === 'praca' ? 'pracuje' : 'skończył', teraz: ['oddal'], od: t, czas: 0 }, grafik: { stan: 'zatrzymany', teraz: ['zatrzymany'], czas: 9000 }, tester: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 } } }); return js(`document.querySelector('#sztafeta .przystanek[data-k=grafik]').classList.contains('czeka')`); };
    assert.equal(await po('praca', 'programista'), true); assert.equal(await po('stop', 'grafik'), false); await stan(CZTERECH);
    const miesci = () => js(`(() => { const n = document.getElementById('sztafeta'), r = n.getBoundingClientRect(); return n.scrollWidth <= n.clientWidth + 1 && [...n.querySelectorAll('.przystanek')].every(p => { const b = p.getBoundingClientRect(); return b.width >= 20 && b.left >= r.left - 1 && b.right <= r.right + 1; }) && [...n.querySelectorAll('.odcinek')].every(o => o.getBoundingClientRect().width >= 5.9); })()`);
    // Róg z przyciskami Windows to 146 × 52 punkty okna, więc przy większym tekście mniej punktów strony.
    const podPrzyciskami = zoom => js(`[...document.querySelectorAll('#sztafeta .przystanek')].filter(p => { const b = p.getBoundingClientRect(); return b.right > innerWidth - ${146 / zoom} && b.top < ${52 / zoom}; }).map(p => p.dataset.k)`);
    for (const [sz, wy, zoom] of [[1360, 860, 1], [900, 580, 1], [900, 580, 1.15], [900, 580, 1.3]]) {
      await rozmiar(sz, wy, zoom); const gdzie = `${sz}×${wy}, tekst ${zoom}`;
      for (let n = 2; n <= 10; n++) { await stan(DZIESIEC.slice(0, n)); assert(await miesci(), `pasek nie mieści ${n} agentów przy ${gdzie}`); assert.deepEqual(await przepelnienie(), [], `${n} agentów przy ${gdzie}`); }
      assert(await wolnyRog(), `coś klikalnego pod przyciskami okna przy ${gdzie}`); assert.deepEqual(await podPrzyciskami(zoom), [], `stacja pod przyciskami okna przy ${gdzie}`); await zrzut(`sztafeta-10-${sz}-${zoom}`);
    }
    assert.deepEqual(await js(`[document.getElementById('sztafeta').dataset.tryb, document.querySelectorAll('#sztafeta b, #sztafeta .czas, #sztafeta .kropki').length]`), ['twarze', 0]);
    assert(await js(`[...document.querySelectorAll('#sztafeta .przystanek')].every(p => p.title)`), 'same twarze bez imion w dymku');
    // Najciaśniej: dziesięciu agentów, pigułka u pracującego i obwódka u innego.
    await klik('#sztafeta .przystanek[data-k=tester]'); await czekaj(`document.getElementById('profil')`, 3000); assert.equal(await js(`document.querySelectorAll('#sztafeta .pracuje:not([aria-current]), #sztafeta [aria-current=true]:not(.pracuje)').length`), 2);
    assert(await miesci(), 'pasek nie mieści 10 agentów z obwódką'); assert(await wolnyRog(), 'coś klikalnego pod przyciskami okna (rozmowa z agentem, tekst 1.3)'); await klik('#czat-zespol'); await spij(200);
    // Trzech agentów ma w najmniejszym oknie całe imiona, a długie zdanie nie zjada nazwy projektu.
    await stan(['planista', 'programista', 'tester']); assert.equal(await js(`document.getElementById('sztafeta').dataset.tryb`), 'imiona'); assert(await js(`[...document.querySelectorAll('#sztafeta b')].every(b => b.scrollWidth <= b.clientWidth)`), 'ucięte imiona trzech agentów'); await zrzut('sztafeta-3-900-1.3');
    const tytul = () => js(`(() => { const n = document.getElementById('nazwa'), z = document.getElementById('zdanie'); return { nazwa: n.clientWidth, cala: n.scrollWidth <= n.clientWidth, zdanie: z.clientWidth, wielokropek: getComputedStyle(z).textOverflow, nadmiar: n.parentElement.scrollWidth - n.parentElement.clientWidth }; })()`);
    await stan(['planista', 'tester', 'budowniczy'], { nazwa: 'Bardzo długa nazwa projektu o kotach w porcie' }); let tt = await tytul(); assert(tt.nazwa >= 90 && tt.zdanie >= 120 && tt.wielokropek === 'ellipsis' && tt.nadmiar <= 0, `nagłówek przy długich tekstach: ${JSON.stringify(tt)}`); await zrzut('naglowek-900-1.3');
    await stan(['planista', 'tester', 'budowniczy'], { nazwa: 'Kot' }); tt = await tytul(); assert(tt.cala && tt.nazwa < 60 && tt.zdanie > 200, `krótka nazwa zajmuje za dużo: ${JSON.stringify(tt)}`); await stan(DZIESIEC);
    await klik('#listwa-postep'); await spij(400); assert(await wolnyRog(), 'coś klikalnego pod przyciskami okna (panel nałożony, tekst 1.3)'); await klik('#zwinPanel'); await spij(300);
    await rozmiar(1360, 860, 1); await stan(CZTERECH);
  };

  // 3b. Tryb paska wynika z tego, czy imiona się mieszczą: najpierw znikają czasy, potem imiona, a krótkie imię nigdy nie jest ucięte.
  const trybPaska = async () => {
    const pasek = () => js(`(() => { const n = document.getElementById('sztafeta'); return { tryb: n.dataset.tryb, czasy: [...n.querySelectorAll('.czas')].filter(e => e.textContent).length, uciete: [...n.querySelectorAll('b')].filter(b => b.scrollWidth > b.clientWidth).map(b => b.textContent), nadmiar: n.scrollWidth > n.clientWidth }; })()`);
    const DLUGIE = 'Budowniczy Wielkich Gier', TRZECH = ['planista', 'programista', 'budowniczy'], RANGA = ['twarze', 'imiona', 'pelny'];
    await stan(TRZECH); assert.deepEqual(await pasek(), { tryb: 'pelny', czasy: 3, uciete: [DLUGIE], nadmiar: false }, 'szeroka rozmowa');
    await klik('#listwa-postep'); await czekaj(`document.getElementById('sztafeta').dataset.tryb === 'imiona'`, 5000);
    for (const k of [null, 'planista', 'budowniczy']) { await klik(k ? `.czat-a[data-k=${k}]` : '#czat-zespol'); await spij(200); assert.deepEqual(await pasek(), { tryb: 'imiona', czasy: 0, uciete: [DLUGIE], nadmiar: false }, `otwarty panel, długie imię, rozmowa: ${k}`); await zrzut(`pasek-dlugie-imie-${k ?? 'zespol'}`); } await klik('#czat-zespol');
    // Im szersza rozmowa, tym więcej szczegółów, i w żadnej szerokości nie ma uciętego krótkiego imienia. Zegar rosnący od sekund do dwóch godzin nie zmienia trybu.
    const wyniki = [], PO = [5e3, 59e3, 119e3, 12e4, 72e5];
    for (const szer of [1120, 1200, 1240, 1280, 1360, 1440, 1520, 1600]) {
      w.setContentSize(szer, 860); await czekaj(`innerWidth === ${szer}`, 5000); await klatki(); const tryby = new Set();
      for (const od of PO) { await stan(TRZECH, { agenci: { planista: { stan: 'skończył', teraz: ['oddal'], czas: 61000 }, programista: { stan: 'skończył', teraz: ['oddal'], czas: 61000 }, budowniczy: { stan: 'pracuje', teraz: ['poprawia', 'gra.js'], od: Date.now() - od, czas: 0 } } }); const p = await pasek(); tryby.add(p.tryb); assert.deepEqual([p.uciete.filter(i => i !== DLUGIE), p.nadmiar], [[], false], `ucięte krótkie imię, okno ${szer}, praca ${od / 1000} s`); }
      assert.equal(tryby.size, 1, `tryb zmienia się z zegarem, okno ${szer}: ${[...tryby]}`); wyniki.push([await szerokosc('#sztafeta'), RANGA.indexOf([...tryby][0])]);
    }
    wyniki.sort((a, b) => a[0] - b[0]); console.log('tryb paska według szerokości:', wyniki.map(([sz, r]) => `${sz} ${RANGA[r]}`).join(', ')); assert(wyniki.every(([, r], i) => !i || r >= wyniki[i - 1][1]), 'szersza rozmowa pokazuje mniej'); assert.deepEqual([...new Set(wyniki.map(([, r]) => r))], [0, 1, 2], 'tryby przy otwartym panelu'); await zrzut('pasek-1600');
    await rozmiar(1360, 860, 1); await klik('#zwinPanel'); await spij(300); await stan(CZTERECH);
  };

  // 4. Dymki: twarz 44, linijka z pigułkami, okienka o poziom wyżej, wiadomość użytkownika w pełnym kontraście.
  const dymki = async () => {
    const dymek = `document.querySelector('li[data-id=d2]')`;
    wpis({ id: 'd1', t: 'ja', tekst: 'Niech kot będzie rudy', cel: 'Kot' }); wpis({ id: 'd2', t: 'przekazanie', od: 'budowniczy', do: 'w-a', tytul: 'Rudy kot', opis: 'Kot ma nowy kolor.', punkty: [], trwalo: 9000, ileKrokow: 2, pliki: [{ plik: 'gra.js', jak: 'zmieniony' }] }); await spij(400);
    assert.equal(await js(`${dymek}.querySelector('.blip').getBoundingClientRect().width`), 44);
    assert.match(await js(`${dymek}.querySelector('.kto').innerText`), /Budowniczy Wielkich Gier\s+oddaje pracę\s+do:\s+Dawny agent\s/); assert(await js(`!!${dymek}.querySelector('.kto .pigulka-a') && !!${dymek}.querySelector('.kto .komu .blip')`));
    assert.equal(await tlo('li[data-id=d2] .dymek'), 'rgb(38, 37, 41)'); assert.equal(await tlo('li[data-id=d2] .kafel'), 'rgb(47, 45, 51)'); assert.equal(await tlo('li[data-id=d1]'), 'rgb(242, 240, 244)');
    assert.notEqual(await js(`getComputedStyle(document.querySelector('li[data-id=d1]'), '::selection').backgroundColor`), await js(`getComputedStyle(document.body, '::selection').backgroundColor`), 'zaznaczenie w wiadomości użytkownika ma kolor jej tła');
    assert.deepEqual(await przepelnienie(), []); await js(`document.getElementById('lista').scrollTop = 1e6`); await spij(200); await zrzut('dymki');
    nativeTheme.themeSource = 'light'; await spij(400); assert.equal(await tlo('li[data-id=d1]'), 'rgb(29, 28, 33)'); await zrzut('dymki-jasny'); nativeTheme.themeSource = 'dark'; await spij(400);
    // Najciaśniej: linijka może się zawinąć, ale nic z niej nie wystaje, a za długie imię kończy się wielokropkiem.
    const linijki = () => js(`[...document.querySelectorAll('.kto')].every(k => [...k.children].every(e => e.matches('.sr-only') || e.getBoundingClientRect().right <= k.getBoundingClientRect().right + 1))`);
    wpis({ id: 'd3', t: 'kroki', kto: 'budowniczy', lista: [['czyta', 'gra.js']], teraz: ['poprawia', 'gra.js'], trwa: true }); for (const zoom of [1.15, 1.3]) { await rozmiar(900, 580, zoom); assert.deepEqual(await przepelnienie(), [], `dymki, tekst ${zoom}`); assert(await linijki(), `linijka nad dymkiem wystaje, tekst ${zoom}`); } await js(`${dymek}.scrollIntoView({ block: 'start' })`); await spij(200); await zrzut('dymki-900-1.3');
    assert.deepEqual(await js(`(() => { const li = ${dymek}; li.style.width = '200px'; try { return [...li.querySelectorAll('.kto b')].map(b => [getComputedStyle(b).textOverflow, b.scrollWidth > b.clientWidth, b.getBoundingClientRect().right <= li.getBoundingClientRect().right].join()); } finally { li.style.width = ''; } })()`), ['ellipsis,true,true', 'ellipsis,false,true']);
  };

  const kartaAgenta = async () => {
    const karta = async (k, twarz, gdzie) => {
      await klik(`.czat-a[data-k=${k}]`); await czekaj(`document.querySelector('#profil.ag-${k}')`, 3000); await js(`(() => { const l = document.getElementById('lista'); l.scrollTop = 0; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })()`); await spij(150);     // kółko myszy odkleja listę od dołu, inaczej zmiana wysokości przewinęłaby ją z powrotem
      const m = await js(`(() => { const p = document.getElementById('profil'), h = p.querySelector('h2'), t = h.firstChild, x = e => Math.round(e.getBoundingClientRect().left), zlamane = [...t.data.matchAll(/\\S+/g)].filter(s => { const r = document.createRange(); r.setStart(t, s.index); r.setEnd(t, s.index + s[0].length); return r.getClientRects().length > 1; }).map(s => s[0]);
        const imie = t.data; t.data = 'W'.repeat(24); const miesciSie = h.scrollWidth <= h.clientWidth && p.scrollWidth <= p.clientWidth; t.data = imie;
        return { zlamane, miesciSie, twarz: Math.round(p.querySelector('.blip').getBoundingClientRect().width), obok: x(p.querySelector('ul')) === x(h), pod: x(p.querySelector('ul')) === x(p.querySelector('dl')) }; })()`);
      assert.deepEqual(m, { zlamane: [], miesciSie: true, twarz, obok: twarz === 84, pod: twarz === 56 }, `karta: ${k}, ${gdzie}`); assert.deepEqual(await przepelnienie(), [], `karta: ${k}, ${gdzie}`);
    };
    await stan(['planista', 'programista', 'budowniczy']);
    for (const [sz, wy, zoom] of [[900, 580, 1.15], [900, 580, 1.3], [900, 800, 1.3]]) { await rozmiar(sz, wy, zoom); for (const k of ['programista', 'budowniczy']) await karta(k, 56, `${sz}×${wy}, tekst ${zoom}`); await zrzut(`karta-agenta-${sz}x${wy}-${zoom}`); }
    await rozmiar(1360, 860, 1); await klik('#listwa-postep'); await spij(400); await karta('budowniczy', 84, 'zwykły panel'); await zrzut('karta-agenta-panel');
    await przesun(-700); for (const k of ['programista', 'budowniczy']) await karta(k, 56, 'panel na maksimum'); await zrzut('karta-agenta-panel-max'); await przesun(await szerokosc('#panel') - 440); await klik('#zwinPanel'); await spij(300);
    await stan(CZTERECH); await karta('grafik', 84, 'bez panelu'); assert.equal(await js(`getComputedStyle(document.getElementById('profil')).borderTopLeftRadius`), '22px'); await zrzut('karta-agenta'); await klik('#czat-zespol'); await spij(200);
  };

  // 5a. Pole pisania: pływa nad dołem rozmowy, ma żeton adresata, a ostatni wpis da się zawsze przewinąć nad nie.
  const pole = async () => {
    await dlugaRozmowa();
    assert.equal(await js(`getComputedStyle(document.getElementById('pisanie')).position`), 'absolute', 'pole nie pływa');
    assert.equal(await tlo('#formularz'), 'rgb(47, 45, 51)', 'tło pola');
    assert.equal(await js(`getComputedStyle(document.getElementById('formularz')).borderTopLeftRadius`), '26px', 'promień pola');
    assert.equal(await zeton(), `Cały zespół|4|SPAN|${BIALY}`, 'żeton zespołu');
    assert.deepEqual(await adresat(), ['Napisz do zespołu', 'Wiadomość do zespołu'], 'podpowiedź w rozmowie zespołu');
    const odstep = await js(`document.getElementById('formularz').getBoundingClientRect().top - [...document.querySelectorAll('.wpisy > li')].at(-1).getBoundingClientRect().bottom`);
    assert(odstep >= 12 && odstep <= 32, `odstęp ostatniego dymka od pola: ${odstep}`);
    // Dwa rzędy: tekst nad przyciskami, a wysyłanie ma 40 × 40.
    assert.deepEqual(await rzedy(), { nad: true, rowno: true, wyslij: '40,40' }, 'dwa rzędy pola');
    assert.deepEqual(await tabem('pole', 3), ['pole', 'dodajZdjecia', 'stop', 'wyslij'], 'kolejność Tab w dwóch rzędach');
    await zrzut('pole');
    // Lista sama trzyma się dołu, gdy pole rośnie, maleje i gdy przychodzi wpis.
    await wPolu(DZIEWIEC); await czekaj(`${DOL} && ${NAD}`, 5000);
    assert(await js(`getComputedStyle(document.getElementById('lista'), '::-webkit-scrollbar-track').marginBottom === document.querySelector('main').style.getPropertyValue('--pole')`), 'suwak chowa się pod polem');
    await zrzut('pole-wysokie');
    wpis({ id: 'e6', t: 'wiad', kto: 'planista', tekst: 'Nowy wpis pod wysokim polem' }); await czekaj(`document.querySelector('[data-id=e6]') && ${DOL} && ${NAD}`, 5000);
    await wPolu(''); await czekaj(`${DOL} && ${NAD}`, 5000);
    // Rozmowę obok pola i pod gradientem da się klikać i przewijać kółkiem.
    const wGradiencie = await js(`(() => { const p = document.getElementById('pisanie').getBoundingClientRect(), f = document.getElementById('formularz').getBoundingClientRect(); return [[(f.left + f.right) / 2, p.top + 8], [(f.left + f.right) / 2, f.top - 4], [p.left + 20, f.top + 20]].map(x => x.map(Math.round)); })()`);
    assert.deepEqual(await js(`${JSON.stringify(wGradiencie)}.map(([x, y]) => !!document.elementFromPoint(x, y).closest('#lista'))`), [true, true, true], 'osłona pola zasłania rozmowę przed myszą');
    const [x, y] = wGradiencie[1], bylo = await gdzieLista(), mysza = w.webContents.debugger; mysza.attach('1.3');
    mysza.sendCommand('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -240 }).catch(() => {});
    await czekaj(`document.getElementById('lista').scrollTop < ${bylo - 60} && document.getElementById('najnowsze')`, 5000); mysza.detach();
    await czytamWyzej('1360');
    await fokusNad('[data-id=g1] [type=submit]', '1360'); await fokusNad('[data-id=g1] [type=radio]', '1360', '[data-id=g1] label');
    await js(`document.querySelectorAll('[data-id=g1] [type=radio]')[3].click()`); await czekaj(`document.querySelector('[data-id=g1] input:not([type=radio])')`, 3000);
    await fokusNad('[data-id=g1] input:not([type=radio])', '1360');
    // Pierwszy wpis w rozmowie, w której była sama karta agenta, jest od razu widoczny.
    await klik('.czat-a[data-k=tester]'); await czekaj(`document.querySelector('#profil.ag-tester')`, 3000);
    wpis({ id: 'k1', t: 'wiad', kto: 'tester', tekst: 'Wszystko działa. '.repeat(150) }); await czekaj(`document.querySelector('[data-id=k1]') && document.getElementById('lista').scrollTop > 0 && ${DOL} && ${NAD}`, 5000);
    await klik('#czat-zespol');
  };
  // 5b. Do kogo idzie wiadomość: żeton, podpowiedź i nazwa pola mówią to samo.
  const adresaci = async () => {
    await klik('.czat-a[data-k=grafik]'); await czekaj(`document.querySelector('#profil.ag-grafik') && document.activeElement.id === 'pole'`, 3000);
    assert.equal(await gdzieLista(), 0, 'karta agenta ucięta od góry'); await czekaj(ZMIERZONE, 3000); assert(await js(NAD), 'karta agenta pod polem');
    assert.equal(await zeton(), `Grafik|1|SPAN|${BIALY}`, 'żeton agenta'); assert.deepEqual(await adresat(), ['Napisz Grafikowi', 'Napisz Grafikowi'], 'podpowiedź u agenta');
    await klik('#czat-zespol'); await stan(DZIESIEC); assert.equal(await zeton(), `+7\nCały zespół|3|SPAN|${BIALY}`, 'żeton dziesięciu agentów');
    await klik('.czat-a[data-k=w-a]'); await czekaj(`document.querySelector('#profil.ag-w-a')`, 3000);
    assert.equal(await zeton(), `Dawny agent|1|SPAN|${BIALY}`, 'żeton dawnego agenta'); assert.deepEqual(await adresat(), ['Napisz Dawnemu agentowi', 'Napisz Dawnemu agentowi'], 'podpowiedź u dawnego agenta');
    await klik('#czat-zespol'); await stan(['planista'], { zrobione: [], ma: null });
    assert.equal(await zeton(), `Planista|1|SPAN|${BIALY}`, 'projekt z jednym agentem'); assert.deepEqual(await adresat(), ['Napisz Planiście', 'Napisz Planiście'], 'podpowiedź w projekcie z jednym agentem');
    // Enter wysyła, Shift+Enter daje nową linię. Wiadomość z projektu z jednym agentem idzie jak dotąd, do rozmowy projektu (czat: null).
    const wyslane = []; ipcMain.removeHandler('napisz'); ipcMain.handle('napisz', (_e, ...a) => { wyslane.push(a); });
    const enter = async modifiers => { for (const type of ['keyDown', 'char', 'keyUp']) w.webContents.sendInputEvent({ type, keyCode: 'Enter', modifiers }); await spij(200); };
    await wPolu('raz'); await js(`(p => { p.focus(); p.setSelectionRange(3, 3); })(document.getElementById('pole'))`);
    await enter(['shift']); assert.equal(await js(`document.getElementById('pole').value`), 'raz\n', 'Shift+Enter nie daje nowej linii'); assert.equal(wyslane.length, 0, 'Shift+Enter wysyła');
    await enter([]); assert.deepEqual(wyslane.map(([p, tekst, o]) => [p, tekst, o.czat]), [[id, 'raz', null]], 'Enter nie wysyła'); assert.equal(await js(`document.getElementById('pole').value`), '', 'pole nie jest puste po wysłaniu');
    // Długie imię w wąskiej rozmowie nie wypycha przycisków z rzędu.
    await stan(['planista', 'programista', 'budowniczy']); await klik('#listwa-postep'); await spij(400); await przesun(-700);
    await klik('.czat-a[data-k=budowniczy]'); await czekaj(`document.querySelector('#profil.ag-budowniczy')`, 3000); await klatki(); await spij(150);
    assert.deepEqual(await rzedy(), { nad: true, rowno: true, wyslij: '40,40' }, 'rzędy przy długim imieniu'); assert.deepEqual(await przepelnienie(), [], 'przepełnienie przy długim imieniu');
    assert(await js(`document.getElementById('zeton').getBoundingClientRect().right <= document.getElementById('stop').getBoundingClientRect().left`), 'żeton zachodzi na Stop');
    assert(await js(`document.getElementById('wyslij').getBoundingClientRect().right <= document.getElementById('formularz').getBoundingClientRect().right`), 'żeton wypycha przyciski');
    await zrzut('pole-waskie'); await przesun(await szerokosc('#panel') - 440); await klik('#zwinPanel'); await klik('#czat-zespol'); await stan(CZTERECH);
  };
  // 5c. Małe okno: puste pole zostawia rozmowie co najmniej połowę wyspy, a wysokie ze zdjęciami nie zasłania jej całej.
  const poleMale = async () => {
    await dlugaRozmowa();
    const miejsce = () => js(`(() => { const r = e => document.querySelector(e).getBoundingClientRect(), s = r('#srodek'), m = r('main'), f = r('#formularz'); return { wyspy: (f.top - m.top) / s.height, rozmowy: (f.top - m.top) / m.height, dol: f.bottom <= s.bottom }; })()`);
    const zdjecia = n => js(`(async () => { const d = new DataTransfer(), c = new OffscreenCanvas(80, 60); c.getContext('2d').fillRect(0, 0, 80, 60); const b = await c.convertToBlob({ type: 'image/png' }); for (let i = 0; i < ${n}; i++) d.items.add(new File([b], 'zdjęcie ' + i + '.png', { type: 'image/png' })); const p = document.getElementById('wyborZdjec'); p.files = d.files; p.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    for (const [sz, wy, zoom] of [[900, 580, 1], [900, 580, 1.15], [900, 580, 1.3]]) {
      await rozmiar(sz, wy, zoom); const gdzie = `${sz}×${wy}, tekst ${zoom}`, niskie = zoom !== 1; await czekaj(ZMIERZONE, 5000);
      assert.deepEqual(await przepelnienie(), [], `przepełnienie, ${gdzie}`); assert((await miejsce()).wyspy >= .5, `rozmowa ma mniej niż połowę wyspy, ${gdzie}`);
      assert.equal(await js(`getComputedStyle(document.getElementById('zeton')).display`), niskie ? 'none' : 'flex', `żeton, ${gdzie}`);
      assert.deepEqual(await rzedy(), { nad: !niskie, rowno: true, wyslij: '40,40' }, `rzędy pola, ${gdzie}`);
      const kolej = niskie ? ['dodajZdjecia', 'pole', 'stop', 'wyslij'] : ['pole', 'dodajZdjecia', 'stop', 'wyslij']; assert.deepEqual(await tabem(kolej[0], 3), kolej, `Tab idzie inaczej, niż widać, ${gdzie}`);
      // Rozmowa z agentem bez wpisów zaczyna się od góry jego karty, a pole pisania jej nie zasłania.
      await klik('.czat-a[data-k=grafik]'); await czekaj(`document.querySelector('#profil.ag-grafik') && ${ZMIERZONE}`, 3000);
      assert.equal(await gdzieLista(), 0, `karta agenta ucięta od góry, ${gdzie}`); if (!niskie) assert(await js(NAD), `karta agenta pod polem, ${gdzie}`);
      assert.equal(await js(`document.getElementById('pole').placeholder`), 'Napisz Grafikowi', `bez żetonu o adresacie mówi podpowiedź, ${gdzie}`);
      await wyzej(1e6); assert(await js(NAD), `karty agenta nie da się przewinąć nad pole, ${gdzie}`);
      // Przewinięta karta zostaje na miejscu, gdy pole rośnie podczas pisania. Bez wpisów nie ma też dokąd wracać.
      await wPolu('raz\ndwa\ntrzy'); await wyzej(1e6); const przewinieta = await gdzieLista(); assert(przewinieta > 0, `karta mieści się cała, więc nic tu nie sprawdza, ${gdzie}`);
      await wPolu(DZIEWIEC); assert.equal(await gdzieLista(), przewinieta, `karta uciekła podczas pisania, ${gdzie}`);
      await wyzej(5); await wPolu('raz\ndwa'); assert.equal(await gdzieLista(), 5, `lekko przewinięta karta uciekła podczas pisania, ${gdzie}`);
      assert(!(await js(`!!document.getElementById('najnowsze')`)), `„Najnowsze” przy samej karcie agenta, ${gdzie}`);
      await wPolu(''); await klik('#czat-zespol'); await czekaj(`${ZMIERZONE} && ${DOL} && ${NAD}`, 5000);
      if (zoom === 1.15) continue;
      await czytamWyzej(`900-${zoom}`); await fokusNad('[data-id=g1] [type=submit]', gdzie); await fokusNad('[data-id=g1] [type=radio]', gdzie, '[data-id=g1] label'); await klik('#najnowsze');
      await wPolu(DZIEWIEC); await zdjecia(7); await czekaj(`document.querySelectorAll('#zdjecia li').length === 7 && ${ZMIERZONE} && ${DOL} && ${NAD}`, 8000);
      const m = await miejsce(); assert(m.rozmowy >= 1 / 3 && m.dol, `pole zasłania rozmowę: ${JSON.stringify(m)}, ${gdzie}`);
      assert.deepEqual((await przepelnienie()).filter(x => x !== 'LI.relative'), [], `przepełnienie ze zdjęciami, ${gdzie}`);     // krzyżyk celowo wystaje poza swoją miniaturę
      assert(await js(`(z => z.scrollWidth <= z.clientWidth)(document.getElementById('zdjecia'))`), `zdjęcia wystają na bok, ${gdzie}`);
      await zrzut(`pole-zdjecia-900-${zoom}`);
      await js(`document.querySelectorAll('#zdjecia button').forEach(b => b.click())`); await czekaj(`!document.getElementById('zdjecia')`, 3000); await wPolu(''); await zrzut(`pole-900-${zoom}`);
    }
    await rozmiar(1360, 860, 1);
  };
  // 5d. Agent spoza zespołu, jasny motyw, nowy projekt.
  const poleInne = async () => {
    // Napis nad polem ma własne tło, bo rozmowa przewija się pod nim, a pas obok napisu jej nie blokuje.
    await klik('.czat-a[data-k=grafik]'); await stan(['planista', 'programista', 'tester']); await czekaj(`document.getElementById('nieWZespole') && ${ZMIERZONE}`, 5000);
    assert.equal(await tlo('#nieWZespole'), 'rgb(28, 27, 30)', 'tło napisu nad polem'); assert(await js(`document.getElementById('pole').disabled`), 'można pisać do agenta spoza zespołu');
    assert(await js(`document.getElementById('nieWZespole').getBoundingClientRect().bottom <= document.getElementById('formularz').getBoundingClientRect().top`), 'napis zachodzi na pole');
    assert.deepEqual(await js(`(() => { const n = document.getElementById('nieWZespole').getBoundingClientRect(), f = document.getElementById('formularz').getBoundingClientRect(), y = (n.top + n.bottom) / 2; return [f.left + 20, n.left - 10, n.right + 10, f.right - 20, (n.left + n.right) / 2].map(x => document.elementFromPoint(x, y).closest('#lista, #nieWZespole').id); })()`), ['lista', 'lista', 'lista', 'lista', 'nieWZespole'], 'pas obok napisu blokuje rozmowę');
    await zrzut('pole-spoza-zespolu'); await klik('#czat-zespol'); await stan(CZTERECH); await dlugaRozmowa();
    nativeTheme.themeSource = 'light'; await spij(400); assert.equal(await tlo('#formularz'), 'rgb(255, 255, 255)', 'tło pola w jasnym motywie');
    await wyzej(40); await czekaj(`document.getElementById('najnowsze')`, 3000); await zrzut('pole-jasny'); await klik('#najnowsze'); await czekaj(DOL, 5000); await zrzut('pole-jasny-dol'); nativeTheme.themeSource = 'dark'; await spij(400);
    // Nowy projekt: pole w zwykłym układzie. To wciąż ten sam element, więc szkic projektu wraca, a pole ma fokus.
    await wPolu('szkic'); await klik('#nowy'); await czekaj(`!document.getElementById('pisanie') && document.querySelector('.pusto')`, 3000);
    assert.equal(await js(`document.getElementById('pole').value`), '', 'szkic projektu został w nowym projekcie');
    assert.equal(await js(`getComputedStyle(document.getElementById('formularz').parentElement.parentElement).position`), 'relative', 'pole pływa w nowym projekcie');
    assert.deepEqual(await js(`(() => { const r = i => document.getElementById(i).getBoundingClientRect(); return [!!document.getElementById('zeton'), Math.round(r('formularz').right - r('wyslij').right), r('dodajZdjecia').left < r('wyslij').left - 200]; })()`), [false, 12, true], 'nowy projekt: bez żetonu, bo zespołu jeszcze nie ma, a wysyłanie zostaje po prawej');
    assert.deepEqual(await adresat(), ['Na przykład: strona o moich roślinach', 'Wiadomość do zespołu'], 'podpowiedź w nowym projekcie');
    await czekaj(`document.activeElement.id === 'pole'`, 3000); await zrzut('pole-nowy-projekt');
    await js(`document.querySelector('[data-id="${id}"]').click()`); await czekaj(`document.getElementById('pisanie') && document.querySelector('.wpisy > li') && document.activeElement.id === 'pole'`, 5000);
    assert.equal(await js(`document.getElementById('pole').value`), 'szkic', 'szkic projektu nie wrócił'); await czekaj(`${ZMIERZONE} && ${DOL} && ${NAD}`, 5000); await wPolu('');
  };

  // 6a. Panel: podpis tylko na wybranej zakładce, karty agentów, karta pracującego w jego kolorze, powierzchnie Podglądu i Plików.
  const PIGULKA = `[...document.querySelectorAll('#panel [role=tab]')].map(e => !!e.querySelector('i')).join()`, podpisy = () => js(`['podglad', 'postep', 'pliki'].map(k => document.getElementById('karta-' + k).innerText.trim())`);
  // Pigułka w drodze przechodzi pod ikonami, a nie po nich. Tu bez animacji, więc odciągam ją w lewo ręcznie. Zwraca, czy każda z ikon leży nad nią.
  const podIkonami = (pigulka, ...ikony) => js(`(i => { i.style.left = '-200px'; const nad = ${JSON.stringify(ikony)}.map(x => { const z = document.querySelector(x), b = z.getBoundingClientRect(), stos = document.elementsFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2), gdzie = stos.findIndex(e => z.contains(e)); return stos.includes(i) && gdzie >= 0 && gdzie < stos.indexOf(i); }); i.style.left = ''; return nad; })(document.querySelector(${JSON.stringify(pigulka)}))`);
  const panel = async () => {
    wpis({ id: 'p1', t: 'kroki', kto: 'grafik', lista: [['czyta', 'gra.js'], ['klika', 'Graj']], teraz: ['poprawia', 'gra.js'], trwa: true });
    await klik('#listwa-postep'); await czekaj(`document.querySelectorAll('.stacja').length === 4`, 3000); await spij(300);
    assert.deepEqual(await podpisy(), ['', 'Postęp', '']); assert.equal(await js(PIGULKA), 'false,true,false');
    const kroki = await js(`[...document.querySelectorAll('.stacja .wjazd')].map(e => e.innerText.trim())`); assert(kroki.length === 2 && kroki.every(x => /^\p{Lu}/u.test(x)), `kroki na karcie małą literą: ${kroki}`);
    assert.deepEqual(await js(`[...document.querySelectorAll('#panel [role=tab]')].map(e => [e.getAttribute('aria-label'), e.title, e.getAttribute('aria-selected')].join())`), ['Podgląd,Podgląd,false', 'Postęp,Postęp,true', 'Pliki,Pliki,false']);
    const naglowek = () => js(`(h => [Math.round(h.getBoundingClientRect().height), parseFloat(getComputedStyle(h).borderBottomWidth) > 0, getComputedStyle(h).paddingRight, Math.round(document.getElementById('karta-postep').getBoundingClientRect().height)].join())(document.querySelector('#panel header'))`);
    assert.equal(await naglowek(), '64,true,136px,32');
    assert.deepEqual(await js(`[...document.querySelectorAll('.stacja')].map(e => e.classList.contains('pracuje'))`), [false, false, true, false]); assert.equal(await js(`document.querySelectorAll('.stacja')[2].innerText.split('\\n')[0]`), 'Grafik');
    assert.equal(await js(`getComputedStyle(document.querySelector('.stacja .agent')).borderTopLeftRadius`), '18px'); assert.equal(await tlo('.stacja .agent'), 'rgb(38, 37, 41)'); assert.notEqual(await tlo('.stacja.pracuje .agent'), await tlo('.stacja:not(.pracuje) .agent'));
    assert.equal(await js(`(k => Math.round(k[1].getBoundingClientRect().top - k[0].getBoundingClientRect().bottom))(document.querySelectorAll('.stacja'))`), 8, 'odstęp między kartami');
    assert(await js(`[...document.querySelectorAll('.stacja')].every(e => e.children.length === 1)`), 'łącznik między kartami miał zniknąć'); assert(await js(`!!document.querySelector('.stacja.pracuje [title="Ma teraz zadanie"]') && document.querySelector('#zespol p').textContent === 'Gotowe etapy: 2 z 4' && !!document.getElementById('zmienSklad')`));
    assert.match(await js(`document.querySelector('.stacja.pracuje').innerText`), /pracuje\s+Poprawia gra\.js\s+przeczytano gra\.js\s+kliknięto/i); await zrzut('panel-postep');
    // Pod myszą zmienia się i zwykła karta, i karta pracującego, a pierścień fokusu mieści się w panelu.
    for (const n of [3, 2]) {
      const wyglad = () => js(`(c => c.backgroundColor + c.boxShadow)(getComputedStyle(document.querySelectorAll('.stacja .agent')[${n}]))`), bez = await wyglad(), [x, y] = await js(`(b => [(b.left + b.right) / 2, (b.top + b.bottom) / 2].map(Math.round))(document.querySelectorAll('.stacja .agent')[${n}].getBoundingClientRect())`);
      w.webContents.sendInputEvent({ type: 'mouseMove', x, y }); await czekaj(`(c => c.backgroundColor + c.boxShadow)(getComputedStyle(document.querySelectorAll('.stacja .agent')[${n}])) !== ${JSON.stringify(bez)}`, 5000); if (n === 3) await zrzut('panel-karta-pod-mysza'); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await spij(100);
    }
    assert(await js(`(() => { const p = document.querySelector('#zespol').parentElement.getBoundingClientRect(); return [...document.querySelectorAll('.stacja .agent')].every(e => { const b = e.getBoundingClientRect(); return b.left - 4 >= p.left && b.right + 4 <= p.right; }); })()`), 'panel ucina pierścień fokusu karty');
    await klik('#karta-pliki'); await czekaj(`document.getElementById('pliki') && ${PIGULKA} === 'false,false,true'`, 3000); assert.deepEqual(await podpisy(), ['', '', 'Pliki']);
    assert.deepEqual(await podIkonami('#karta-pliki i', '#karta-podglad svg', '#karta-postep svg'), [true, true], 'pigułka zakładek zakrywa ikonę');
    await klik('#karta-podglad'); await czekaj(`document.getElementById('podgladPanel') && ${PIGULKA} === 'true,false,false'`, 3000); assert.deepEqual(await podpisy(), ['Podgląd', '', '']);
    await klik('#podgladPanel [aria-pressed]', 1); await czekaj(`document.querySelector('#podgladPanel [aria-label=Telefon] i')`, 3000); assert.deepEqual(await podIkonami('#podgladPanel [aria-label=Telefon] i', '#podgladPanel [aria-label=Komputer] svg'), [true], 'pigułka szerokości w panelu zakrywa ikonę'); await klik('#podgladPanel [aria-pressed]', 0);
    await klik('#karta-postep'); await spij(300); await klik('.stacja .agent', 1); await czekaj(`document.getElementById('profil')`, 3000); await klik('#czat-zespol');
    // Ciasno: dziesięciu agentów, najdłuższe imię, najwęższy panel, wszystkie rozmiary. Róg z przyciskami Windows (146 × 52 punkty okna) zostaje wolny.
    const rog = zoom => js(`[...document.querySelectorAll('button, a, input, textarea, [role=tab], [role=separator]')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth - ${146 / zoom} + .5 && b.top < ${52 / zoom}; }).map(e => e.id || e.className)`);
    const wPanelu = () => js(`(() => { const p = document.getElementById('panel').getBoundingClientRect(); return [...document.querySelectorAll('#zespol *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < p.left || b.right > p.right); }).length; })()`);
    const ciasno = async (gdzie, zoom, naglowekMa) => {
      await stan(DZIESIEC.with(2, 'budowniczy').with(1, 'programista')); await klik('#czat-zespol');
      for (const k of ['podglad', 'pliki', 'postep']) { await klik(`#karta-${k}`); await czekaj(`document.querySelector('#karta-${k} i')?.style.transform === 'none'`, 5000); assert.deepEqual(await rog(zoom), [], `${k} pod przyciskami okna, ${gdzie}`); }
      assert.equal(await naglowek(), naglowekMa, gdzie); assert.deepEqual(await przepelnienie(), [], gdzie); assert.equal(await wPanelu(), 0, `coś wystaje z panelu, ${gdzie}`);
      assert(await js(`(l => { l.scrollTop = 1e6; const ok = l.scrollTop > 0 && document.getElementById('zmienSklad').getBoundingClientRect().bottom <= l.getBoundingClientRect().bottom; l.scrollTop = 0; return ok; })(document.querySelector('#zespol').parentElement)`), `lista agentów się nie przewija, ${gdzie}`);
      await zrzut(`panel-10-${gdzie}`);
    };
    await przesun(await szerokosc('#panel') - 320); assert.equal(await szerokosc('#panel'), 320); await ciasno('320', 1, '64,true,136px,32'); await przesun(-120);
    await rozmiar(1120, 860, 1); assert.deepEqual(await podpisy(), ['', 'Postęp', ''], 'podpis przy oknie 1120'); await ciasno('1120', 1, '64,true,136px,32');
    for (const zoom of [1, 1.15, 1.3]) { await rozmiar(900, 580, zoom); await czekaj(`document.getElementById('listwa')`, 5000); await spij(300); await ciasno(`900-${zoom}`, zoom, `${zoom === 1 ? 64 : 52},true,136px,32`); }
    w.setMinimumSize(900, 400); await rozmiar(1360, 540, 1); await czekaj(`!document.getElementById('listwa')`, 5000); await ciasno('niskie', 1, '52,true,136px,32'); w.setMinimumSize(900, 580);
    await rozmiar(1360, 860, 1); await klik('#zwinPanel'); await spij(300); assert.deepEqual(await js(`[...document.querySelectorAll('#listwa button')].map(b => b.getBoundingClientRect().width).concat(document.getElementById('listwa').getBoundingClientRect().width)`), [36, 36, 36, 60]); await stan(CZTERECH);
  };

  // 6b. Kto nie zaczął w tej rundzie, czeka wszędzie: w zakładce Postęp, w lewym pasku i na karcie agenta. Pasek sztafety sprawdza blok 3.
  const runda = async () => {
    w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await drugaRunda(); await klik('#listwa-postep'); await czekaj(`document.querySelectorAll('.stacja').length === 4`, 3000);
    const postep = () => js(`[...document.querySelectorAll('.stacja')].map(e => [...e.querySelector('.agent').innerText.split('\\n').filter(x => x.trim()), e.querySelector('.blip').dataset.mina, e.querySelector('.stan svg') ? 'ptaszek' : '-', e.querySelector('.agent').getAttribute('aria-label').split('.')[0]].join('|').replace(/\\d+ s/, 'N s'))`);
    const lewy = () => js(`[...document.querySelectorAll('.czat-a')].map(e => [e.querySelector('small').textContent, e.querySelector('.blip').dataset.mina, e.querySelector('.text-dobrze') ? 'ptaszek' : '-', e.getAttribute('aria-label').split('.')[0], e.getAttribute('aria-description')].join('|'))`);
    assert.deepEqual((await postep()).map(x => x.replace('1 min N s', '1 min 1 s')), ['Planista|Praca oddana|1 min 1 s|Claude Opus|gotowe|ptaszek|Planista, gotowe', 'Programista|pracuje|Poprawia gra.js|N s|Claude Opus|pisze|-|Programista, pracuje', 'Grafik|czeka|Czeka na zadanie|czeka|-|Grafik, czeka', 'Tester|czeka|Czeka na zadanie|czeka|-|Tester, czeka']);
    assert.deepEqual(await lewy(), ['Praca oddana|gotowe|ptaszek|Planista, gotowe|Praca oddana', 'Poprawia gra.js|pisze|-|Programista, pracuje|Poprawia gra.js', 'Czeka na zadanie|czeka|-|Grafik, czeka|Czeka na zadanie', 'Czeka na zadanie|czeka|-|Tester, czeka|Czeka na zadanie']); await zrzut('runda-2');
    const karta = async k => { await klik(`.czat-a[data-k=${k}]`); await czekaj(`document.querySelector('#profil.ag-${k}')`, 3000); return js(`[...document.querySelectorAll('#profil dt')].map(d => d.textContent + ': ' + d.nextElementSibling.textContent).join(', ') + ', ' + document.querySelector('#profil .blip').dataset.mina + ', ' + document.querySelector('#srodek header .blip').dataset.mina`); };
    assert.equal(await karta('grafik'), 'Teraz: Czeka na zadanie, Model: Claude Opus, czeka, czeka'); assert.equal(await karta('planista'), 'Teraz: Praca oddana, Czas pracy: 1 min 1 s, Model: Claude Opus, gotowe, gotowe');
    // Słowo „gotowe” na karcie w Postępie ma tylko ten, kogo etap jest zaliczony, inaczej karty kłócą się z licznikiem nad nimi.
    // Poprawki po Testerze to wciąż ta sama runda: silnik cofa `zrobione`, ale Grafik i Tester już pracowali, więc zachowują zdanie i czas. Planista po oddaniu zadania ma w silniku „czeka”, a okno mówi, że jest gotowy.
    const skonczyl = (...teraz) => ({ stan: 'skończył', teraz, czas: 61000 }), pracuje = { stan: 'pracuje', teraz: ['poprawia', 'gra.js'], od: Date.now() - 5000, czas: 0 }, planista = { stan: 'czeka', teraz: ['oddalZadanie', 'programista'], czas: 61000 };
    const pasek = () => js(`[...document.querySelectorAll('#sztafeta .przystanek')].map(p => [p.classList.contains('czeka'), p.querySelector('.blip').dataset.mina, p.getAttribute('aria-label').split('.')[0]].join('|'))`), poprawki = async o => { await klik('#czat-zespol'); await stan(CZTERECH, { poprawka: true, czat: null, ...o }); };
    const PO_GRAFIKU = 'Praca przekazana Testerowi', PO_TESTERZE = 'Poprawka odesłana Programiście', PLANISTA = 'Zadanie przekazane Programiście';
    await poprawki({ ma: 'programista', zrobione: ['planista'], agenci: { planista, programista: pracuje, grafik: skonczyl('oddalPrace', 'tester'), tester: skonczyl('odeslal', 'programista') } });
    assert.deepEqual((await postep()).map(x => x.replace('1 min N s', '1 min 1 s')), [`Planista|${PLANISTA}|1 min 1 s|Claude Opus|gotowe|ptaszek|Planista, gotowe`, 'Programista|pracuje|Poprawia gra.js|N s|Claude Opus|pisze|-|Programista, pracuje', `Grafik|${PO_GRAFIKU}|1 min 1 s|Claude Opus|gotowe|-|Grafik, ${PO_GRAFIKU}`, `Tester|${PO_TESTERZE}|1 min 1 s|Claude Sonnet|gotowe|-|Tester, ${PO_TESTERZE}`], 'Programista poprawia'); assert.equal(await js(`document.querySelector('#zespol p').textContent`), 'Gotowe etapy: 1 z 4');
    assert.deepEqual(await lewy(), [`${PLANISTA}|gotowe|ptaszek|Planista, gotowe|${PLANISTA}`, 'Poprawia gra.js|pisze|-|Programista, pracuje|Poprawia gra.js', `${PO_GRAFIKU}|gotowe|-|Grafik, gotowe|${PO_GRAFIKU}`, `${PO_TESTERZE}|gotowe|-|Tester, gotowe|${PO_TESTERZE}`]);
    assert.deepEqual(await pasek(), ['false|gotowe|Planista, gotowe', 'false|pisze|Programista, pracuje', 'false|gotowe|Grafik, gotowe', 'false|gotowe|Tester, gotowe']); await zrzut('poprawki'); assert.match(await karta('planista'), /, gotowe, gotowe$/, 'mina Planisty na jego karcie'); assert.equal(await karta('grafik'), `Teraz: ${PO_GRAFIKU}, Czas pracy: 1 min 1 s, Model: Claude Opus, gotowe, gotowe`);
    await poprawki({ ma: 'tester', zrobione: ['planista', 'programista'], agenci: { planista, programista: skonczyl('oddalPrace', 'tester'), grafik: skonczyl('oddalPrace', 'tester'), tester: pracuje } });
    assert.deepEqual(await pasek(), ['false|gotowe|Planista, gotowe', 'false|gotowe|Programista, gotowe', 'false|gotowe|Grafik, gotowe', 'false|pisze|Tester, pracuje'], 'Tester sprawdza ponownie'); assert.match((await postep())[2], /^Grafik\|Praca przekazana Testerowi\|1 min/);
    // Po prośbie wprost do Programisty w rundzie są tylko on i Tester. Grafik nie bierze w niej udziału, więc na nic nie czeka: zostaje przy tym, co zrobił wcześniej.
    await poprawki({ czat: 'programista', ma: 'programista', zrobione: ['planista'], agenci: { planista, programista: pracuje, grafik: skonczyl('oddalPrace', 'tester'), tester: skonczyl('odeslal', 'programista') } });
    assert.deepEqual(await pasek(), ['false|gotowe|Planista, gotowe', 'false|pisze|Programista, pracuje', 'false|gotowe|Grafik, gotowe', 'false|gotowe|Tester, gotowe'], 'poprawki po prośbie wprost'); assert.deepEqual((await postep()).slice(2).map(x => x.replace('1 min N s', '1 min 1 s')), [`Grafik|${PO_GRAFIKU}|1 min 1 s|Claude Opus|gotowe|-|Grafik, ${PO_GRAFIKU}`, `Tester|${PO_TESTERZE}|1 min 1 s|Claude Sonnet|gotowe|-|Tester, ${PO_TESTERZE}`]);
    // Zanim Tester zacznie, czeka, choć pamięta poprzednią rundę. Tak samo agent spoza rundy, który jeszcze nic nie robił.
    await poprawki({ poprawka: false, czat: 'programista', ma: 'programista', zrobione: ['planista'], agenci: { planista, programista: pracuje, grafik: { stan: 'czeka', teraz: ['czekaZadanie'], czas: 0 }, tester: skonczyl('zatwierdzil') } });
    assert.deepEqual((await pasek()).slice(2), ['true|czeka|Grafik, czeka', 'true|czeka|Tester, czeka'], 'prośba wprost, przed Testerem');
    // Gdy wszystko jest skończone i nic nie trwa, każdy dalej jest gotowy i ma swój czas. Agent, którego nie ma już w zespole, nie czeka na zadanie.
    await stan(CZTERECH, { faza: 'wolne', ma: null, zrobione: CZTERECH, agenci: Object.fromEntries(CZTERECH.map(k => [k, { stan: 'skończył', teraz: ['oddal'], czas: 61000 }])) });
    assert((await postep()).every(x => /Praca oddana\|1 min .* s\|Claude \w+\|gotowe\|ptaszek/.test(x)), JSON.stringify(await postep())); assert((await lewy()).every(x => x.startsWith('Praca oddana|gotowe|ptaszek'))); assert.equal(await karta('grafik'), 'Teraz: Praca oddana, Czas pracy: 1 min 1 s, Model: Claude Opus, gotowe, gotowe');
    await stan(['planista', 'programista'], { ma: 'programista', zrobione: ['planista'], agenci: Object.fromEntries(CZTERECH.map(k => [k, { stan: 'skończył', teraz: ['oddal'], czas: 61000 }])) }); assert.match(await js(`document.getElementById('profil').innerText`), /Praca oddana/, 'agent spoza zespołu');
    // Planista w projekcie bez zespołu nie ma sztafety, więc zostaje taki, jak mówi silnik, razem z czasem.
    await klik('#czat-zespol'); await stan(['planista'], { faza: 'wolne', ma: null, zrobione: [], agenci: { planista: { stan: 'czeka', teraz: ['czeka'], czas: 61000 } } }); assert.match(await js(`document.querySelector('.stacja').innerText`), /Czeka na Twoją wiadomość\s+1 min 1 s/);
    await stan(['planista'], { faza: 'wolne', ma: null, zrobione: [], agenci: { planista: skonczyl('odpowiedzial') } }); assert.match((await postep())[0], /^Planista\|gotowe\|Odpowiedź wysłana\|1 min .*\|Planista, gotowe$/, 'jedyny agent dalej ma słowo „gotowe”');
    await stan(CZTERECH); await klik('#zwinPanel'); await spij(300);
  };

  // 6c. Zrzuty trzech zakładek w obu motywach, z prawdziwymi plikami w folderze projektu.
  const zakladki = async () => {
    const f = path.join(process.argv.find(a => a.startsWith('--korzen=')).slice(9), 'projekty', id); fs.mkdirSync(path.join(f, 'obrazki'), { recursive: true });
    fs.writeFileSync(path.join(f, 'index.html'), '<!doctype html><meta charset="utf-8"><title>Kot w porcie</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#f4d7a6;font:700 64px system-ui;color:#2b2140">Kot w porcie</body>'); fs.writeFileSync(path.join(f, 'gra.js'), '// gra\n'.repeat(200)); fs.writeFileSync(path.join(f, 'styl.css'), 'body{}'); fs.writeFileSync(path.join(f, 'obrazki', 'szalik.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#e0452b"/></svg>');
    wpis({ id: 'z1', t: 'przekazanie', od: 'programista', do: 'grafik', tytul: 'Rudy kot', opis: 'Kot ma nowy kolor.', punkty: [], pliki: [{ plik: 'gra.js', jak: 'zmieniony' }, { plik: 'obrazki/szalik.svg', jak: 'nowy' }] }); wpis({ id: 'z2', t: 'kroki', kto: 'grafik', lista: [['czyta', 'gra.js'], ['klika', 'Graj'], ['ekran']], teraz: ['poprawia', 'rysunki.js'], trwa: true });
    await rozmiar(1440, 900, 1); await klik('#listwa-pliki'); await czekaj(`document.querySelectorAll('#pliki li').length === 4`, 5000);
    for (const motyw of ['dark', 'light']) {
      nativeTheme.themeSource = motyw; await spij(400);
      await klik('#karta-pliki'); await czekaj(`document.querySelectorAll('#pliki li').length === 4`, 5000); await spij(300); assert.deepEqual(await js(`[...document.querySelectorAll('#pliki .plakietka')].map(e => e.textContent)`), ['nowy', 'zmieniony'].sort((a, b) => b.localeCompare(a))); await zrzut(`zakladka-pliki-${motyw}`);
      await klik('#karta-podglad'); await czekaj(`document.querySelector('#podgladPanel iframe')`, 5000); await spij(900);
      assert.deepEqual(await js(`(() => { const r = document.querySelector('#podgladPanel iframe').parentElement, b = r.getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return [getComputedStyle(r).borderTopLeftRadius, Math.round(b.left - p.left), Math.round(p.right - b.right), Math.round(p.bottom - b.bottom)]; })()`), ['18px', 16, 16, 16], 'rama podglądu'); await zrzut(`zakladka-podglad-${motyw}`);
      await klik('#karta-postep'); await czekaj(`document.getElementById('zespol')`, 3000); await spij(300); await zrzut(`zakladka-postep-${motyw}`);
    }
    nativeTheme.themeSource = 'dark'; await rozmiar(1360, 860, 1); await klik('#zwinPanel'); await spij(300);
  };

  // 7. Najmniejsze okno i największy tekst, oba motywy: rozmowa ma co najmniej połowę wyspy, lewy pasek zostaje, nic nie wystaje.
  const motyw = async m => { nativeTheme.themeSource = m; await czekaj(`matchMedia('(prefers-color-scheme:${m})').matches`, 5000); await klatki(); await spij(150); };
  const ciasne = async () => {
    for (const m of ['dark', 'light']) { await motyw(m); for (const zoom of [1, 1.15, 1.3]) {
      const gdzie = `900×580, ${m}, tekst ${zoom}`; await rozmiar(900, 580, zoom); await stan(DZIESIEC); await czekaj(`${ZMIERZONE} && ${DOL} && ${NAD}`, 5000);
      const [wyspa, wolne, bok] = await js(`[document.getElementById('srodek').clientHeight, document.getElementById('formularz').getBoundingClientRect().top - document.getElementById('lista').getBoundingClientRect().top, document.getElementById('projekty').getBoundingClientRect().width]`);
      console.log(`${gdzie}: rozmowa ${Math.round(wolne)} z ${wyspa}, lewy pasek ${Math.round(bok)}`);
      assert(wolne >= wyspa / 2, `rozmowa ma ${Math.round(wolne)} z ${wyspa} punktów, ${gdzie}`); assert(bok >= 200, `lewy pasek ma ${bok}, ${gdzie}`); assert.deepEqual(await przepelnienie(), [], gdzie); assert(await wolnyRog(), `coś klikalnego pod przyciskami okna, ${gdzie}`);
      await zrzut(`ciasno-${m}-${zoom}`);
    } }
    await rozmiar(1360, 860, 1); await stan(CZTERECH); assert.equal(await js(`getComputedStyle(document.body).backgroundColor`), 'rgb(239, 237, 243)'); await zrzut('jasny'); await motyw('dark');
  };

  // 8. Dawny agent: ma nazwę zamiast klucza i nie traci znaku stanu pod myszą, bo ołówka u niego nie ma.
  const dawny = async () => {
    await stan(DZIESIEC, { zrobione: ['planista', 'budowniczy', 'w-a'] });
    const znak = async k => { const [x, y] = await js(`(e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + 60, (b.top + b.bottom) / 2].map(Math.round); })(document.querySelector('.czat-a[data-k=${k}]'))`); w.webContents.sendInputEvent({ type: 'mouseMove', x, y }); await czekaj(`document.querySelector('.czat-a[data-k=${k}]').matches(':hover')`, 5000); return js(`getComputedStyle(document.querySelector('.czat-a[data-k=${k}] .text-dobrze')).visibility`); };
    assert.equal(await znak('planista'), 'hidden', 'ołówek zachodzi na znak stanu'); assert.equal(await znak('w-a'), 'visible', 'znak stanu dawnego agenta znika pod myszą');
    await klik('.czat-a[data-k=w-a]'); await czekaj(`document.querySelector('#profil.ag-w-a')`, 3000); await js(`document.querySelector('.czat-a[data-k=w-a]').focus()`); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await czekaj(`!document.querySelector('.czat-a:hover')`, 5000);
    assert.equal(await js(`getComputedStyle(document.querySelector('.czat-a[data-k=w-a] .text-dobrze')).visibility`), 'visible', 'znak stanu dawnego agenta znika przy fokusie');
    assert.equal(await js(`document.getElementById('lista').getAttribute('aria-label')`), 'Otwórz rozmowę: Dawny agent'); await klik('#czat-zespol');
    wpis({ id: 'o1', t: 'prywatnie', kto: 'w-a', tekst: 'Dodaj muzykę' }); await czekaj(`document.querySelector('[data-id=o1]')`, 3000); assert.match(await js(`document.querySelector('[data-id=o1]').innerText`), /^\s*Napisano Dawnemu agentowi:/);
    await stan(DZIESIEC, { agenci: { planista: { stan: 'skończył', teraz: ['oddalPrace', 'w-a'], czas: 61000 } } }); assert.equal(await js(`document.querySelector('.czat-a[data-k=planista] small').textContent`), 'Praca przekazana Dawnemu agentowi');
  };
  // 9. Propozycja zespołu: wyłączony agent ma przygaszoną twarz, a imię i opis zostają czytelne. Kontrast liczony razem z przezroczystością.
  const propozycja = async () => {
    wpis({ id: 'q1', t: 'zespol', kto: 'planista', plan: ['Mała gra', 'Runda trwa minutę'], etapy: [{ rola: 'programista' }, { rola: 'grafik', opcja: true, wlaczona: false }, { rola: 'tester', opcja: true, wlaczona: false }] });
    await czekaj(`document.querySelector('[data-id=q1] .lacze')`, 3000); await klik('[data-id=q1] .lacze'); await czekaj(`document.querySelectorAll('[data-id=q1] .sklad li').length === 4`, 3000);
    const kontrasty = () => js(`(() => { const rgb = c => c.match(/[\\d.]+/g).map(Number), J = c => c.slice(0, 3).map(x => x / 255).map(x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0), karta = document.querySelector('[data-id=q1] .karta'), tlo = rgb(getComputedStyle(karta).backgroundColor);
      return [...karta.querySelectorAll('.sklad li')].flatMap(li => [...li.querySelectorAll('b, .text-cichy')].map(e => { let a = 1; for (let x = e; x !== karta; x = x.parentElement) a *= getComputedStyle(x).opacity; const [p, q] = [J(rgb(getComputedStyle(e).color).slice(0, 3).map((c, i) => c * a + tlo[i] * (1 - a))), J(tlo)].sort((m, n) => n - m); return [e.textContent.slice(0, 24), Number(((p + .05) / (q + .05)).toFixed(2))]; })); })()`);
    for (const m of ['dark', 'light']) { await motyw(m); const k = await kontrasty(); console.log('propozycja', m, k.map(x => x.join(' ')).join(', ')); assert.equal(k.length, 8); assert.deepEqual(k.filter(([, x]) => x < 4.5), [], `nieczytelny wyłączony agent, ${m}`); await zrzut(`propozycja-${m}`); }
    assert.deepEqual(await js(`[...document.querySelectorAll('[data-id=q1] .sklad li')].map(li => getComputedStyle(li.querySelector('.blip').parentElement).opacity)`), ['1', '1', '0.45', '0.45'], 'twarz wyłączonego agenta'); await motyw('dark');
  };
  // 10. Ukryte pola radio w ustawieniach: fokus z klawiatury przewija treść działu, a nie całe okno.
  const radia = async () => {
    await rozmiar(900, 580, 1.3); await klik('#pokazUstawienia'); await czekaj(`document.getElementById('ustawienia')`, 3000); const zle = [];
    for (const d of ['ogolne', 'wyglad', 'zespol', 'agent']) {
      await klik(`#ustawienia [data-dzial=${d === 'agent' ? 'zespol' : d}]`); if (d === 'agent') { await klik('#agenci [data-k=grafik]'); await czekaj(`document.getElementById('agent')`, 3000); } await spij(200);
      zle.push(...await js(`(() => { const radia = [...document.querySelectorAll('#ustawienia [type=radio]')], poza = radia.filter(e => e.offsetParent !== e.closest('label')).map(e => '${d}: ' + e.name + ' ' + e.value + ' leży poza etykietą');
        for (const e of [...radia, ...radia.toReversed()]) { e.focus({ focusVisible: true }); for (const x of document.querySelectorAll('html, body, #korzen, #okno, #srodek, #ustawienia, #ustawienia > div')) if (x.scrollTop || x.scrollLeft) { poza.push('${d}: ' + e.name + ' ' + e.value + ' przesuwa ' + (x.id || x.tagName) + ' o ' + x.scrollTop); x.scrollTop = x.scrollLeft = 0; } } return poza; })()`));
    }
    assert.deepEqual(zle, []); await klik('#zamknijUstawienia'); await czekaj(`!document.getElementById('ustawienia')`, 3000); await rozmiar(1360, 860, 1);
  };

  // 11. Przeciąganie okna. Windows bierze pod uwagę tylko prostokąty widocznych elementów w ich kolejności, a nie to, co leży na wierzchu: nagłówek rozmowy zabiera kliknięcia wszystkiemu nad nim, co samo nie ma no-drag. klik() i elementFromPoint tego nie widzą.
  const przeciaganie = async () => {
    const REGION = `const reg = e => { const s = getComputedStyle(e); return s.getPropertyValue('-webkit-app-region') || s.getPropertyValue('app-region'); }, obszary = [...document.querySelectorAll('body *')].filter(e => !e.ownerSVGElement && getComputedStyle(e).visibility === 'visible' && !['inline', 'contents'].includes(getComputedStyle(e).display)).map(e => [reg(e), e.getBoundingClientRect()]).filter(([r]) => r === 'drag' || r === 'no-drag'), przeciaga = (x, y) => obszary.reduce((d, [r, b]) => (x >= b.left && x < b.right && y >= b.top && y < b.bottom ? r === 'drag' : d), false), siatka = b => [.04, .27, .5, .73, .96].flatMap(i => [.04, .27, .5, .73, .96].map(j => [b.left + b.width * i, b.top + b.height * j]));`;
    const sprawdz = async (gdzie, wierzch, uchwyt) => {
      const [regiony, martwe, wolne] = await js(`(() => { ${REGION} const zle = [...document.querySelectorAll('button, a, input, textarea, iframe, [role=tab], [role=menuitem], [role=separator]')].map(e => [e, siatka(e.getBoundingClientRect()).filter(([x, y]) => { const z = document.elementFromPoint(x, y); return z && (z === e || e.contains(z)) && przeciaga(x, y); }).length]).filter(([, n]) => n);
        const h = document.querySelector(${JSON.stringify(uchwyt)}); return [${JSON.stringify(wierzch)}.map(s => reg(document.querySelector(s))), zle.map(([e, n]) => (e.id || e.getAttribute('aria-label') || e.innerText || e.tagName) + ' ' + n + '/25'), siatka(h.getBoundingClientRect()).filter(([x, y]) => !document.elementFromPoint(x, y)?.closest('button, a, input, [role=dialog]:not(#ustawienia)') && przeciaga(x, y)).length]; })()`);
      console.log(`${gdzie}: martwe [${martwe.join(', ')}], za nagłówek ${wolne}/25`); assert.deepEqual(martwe, [], `martwe kliknięcia, ${gdzie}`); assert.deepEqual(regiony, wierzch.map(() => 'no-drag'), `brak no-drag, ${gdzie}`); assert(wolne >= 5, `nie ma za co przeciągnąć okna, ${gdzie}`);
    };
    const f = path.join(process.argv.find(a => a.startsWith('--korzen=')).slice(9), 'projekty', id); fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, 'index.html'), '<!doctype html><title>x</title><h1>Kot w porcie</h1>');
    const esc = async znika => { for (const type of ['keyDown', 'keyUp']) w.webContents.sendInputEvent({ type, keyCode: 'Escape' }); await czekaj(`!document.querySelector('${znika}')`, 3000); await spij(200); };
    await sprawdz('rozmowa', [], '#srodek header'); await menu(0); await spij(200); await sprawdz('menu projektu', ['#menu'], '#srodek header'); await esc('#menu');
    await klik('#pokazUstawienia'); await czekaj(`document.getElementById('ustawienia')`, 3000); await klik('#ustawienia [data-dzial=zespol]'); await spij(200); await klik('#agenci [data-k=grafik]'); await czekaj(`document.getElementById('wrocAgenci')`, 3000); await sprawdz('ustawienia agenta', ['#ustawienia'], '#ustawienia > div > header'); await klik('#zamknijUstawienia'); await czekaj(`!document.getElementById('ustawienia')`, 3000);
    await klik('#listwa-postep'); await czekaj(`document.getElementById('uchwyt')`, 3000); await spij(300); await sprawdz('panel obok', ['#panel', '#uchwyt'], '#panel header'); await klik('#zwinPanel'); await czekaj(`!document.getElementById('panel')`, 3000);
    await rozmiar(1000, 700, 1); await klik('#listwa-podglad'); await czekaj(`document.querySelector('#podgladPanel iframe')`, 5000); await spij(300); await sprawdz('panel nałożony', ['#panel'], '#panel header');
    await klik('#podgladPanel [aria-label="Powiększ"]'); await czekaj(`document.querySelector('#podglad iframe')`, 5000); await spij(400); await sprawdz('podgląd na całe okno', ['#podglad'], '#podglad > header'); await klik('#telefon'); await czekaj(`document.querySelector('#telefon i')`, 3000); assert.deepEqual(await podIkonami('#telefon i', '#komputer svg'), [true], 'pigułka szerokości w podglądzie zakrywa ikonę'); await klik('#wroc'); await czekaj(`!document.getElementById('podglad')`, 3000);
    await rozmiar(900, 580, 1); await stan(DZIESIEC, { faza: 'wolne', ma: null, zrobione: DZIESIEC }); await klik('#karta-postep'); await czekaj(`document.querySelector('#zmienSklad:enabled')`, 3000); await klik('#zmienSklad'); await czekaj(`document.querySelector('[role=dialog]')`, 3000); await spij(300); await sprawdz('Zmień zespół', ['[role=dialog]'], '#srodek header'); await esc('[role=dialog]');
    await klik('#zwinPanel'); await rozmiar(1360, 860, 1); await klik('#pokazUstawienia'); await czekaj(`document.getElementById('ustawienia')`, 3000); await klik('#ustawienia [data-dzial=o]'); await spij(200); await klik('#pokazWstep'); await czekaj(`document.getElementById('dalej')`, 3000); await spij(300); await sprawdz('wstęp', [], '#wstep'); await klik('#dalej'); await czekaj(`document.getElementById('zaczynajmy')`, 20000); await spij(300); await sprawdz('wstęp, krok 2', [], '#wstep'); await klik('#zaczynajmy'); await czekaj(`!document.getElementById('wstep')`, 3000);
  };
  // 12. „Nowy projekt” i przyciski Windows. Jasny motyw: przycisk biały jak wyspa, a przyciski okna czytelne także pod zasłoną otwartego okienka.
  const przyciski = async () => {
    const belki = [], prawdziwa = w.setTitleBarOverlay; w.setTitleBarOverlay = b => { belki.push(b); return prawdziwa.call(w, b); };
    const nowy = async () => { await spij(300); return js(`(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.borderTopLeftRadius, s.height].join('|'); })(document.getElementById('nowy'))`); }, mysza = async (type, o = {}) => { const [l, g, p, d] = await prost('#nowy'); w.webContents.sendInputEvent({ type, x: (l + p) >> 1, y: (g + d) >> 1, ...o }); };
    for (const [m, spokojny, symbol] of [['light', 'rgb(255, 255, 255)|999px|38px', '#1b1a1f'], ['dark', 'rgba(255, 255, 255, 0.055)|999px|38px', '#a9a6ae']]) {
      await motyw(m); assert.equal(await nowy(), spokojny, `„Nowy projekt”, ${m}`); assert.equal(belki.at(-1)?.symbolColor, symbol, `przyciski Windows, ${m}`);
      await mysza('mouseMove'); await czekaj(`document.querySelector('#nowy:hover')`, 5000); const pod = await nowy(); await mysza('mouseDown', { button: 'left', clickCount: 1 }); const wcisniety = await nowy(); await zrzut(`nowy-wcisniety-${m}`); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640, modifiers: ['leftButtonDown'] }); w.webContents.sendInputEvent({ type: 'mouseUp', x: 640, y: 640, button: 'left', clickCount: 1 }); await czekaj(`!document.querySelector('#nowy:hover')`, 5000);
      console.log('nowy', m, spokojny, pod, wcisniety); assert.notEqual(pod, spokojny, `stan pod myszą, ${m}`); if (m === 'light') assert.notEqual(wcisniety, pod, 'stan wciśnięty');
    }
    delete w.setTitleBarOverlay;
  };

  const CZESCI = [[uklad, lewyPasek, sztafeta, adresaci], [dymki, kartaAgenta, pole, poleInne, runda, zakladki], [poleMale], [trybPaska, panel], [ciasne, dawny, propozycja, radia, przeciaganie, przyciski]], nr = process.argv.find(a => a.startsWith('--czesc='))?.slice(8);
  assert(nr === undefined || CZESCI[nr - 1], `nie ma części ${nr}`);
  for (const blok of nr === undefined ? CZESCI.flat() : CZESCI[nr - 1]) { const od = Date.now(); await stan(CZTERECH); await blok(); console.log(`OK ${blok.name}, ${Math.round((Date.now() - od) / 1000)} s`); }
};
