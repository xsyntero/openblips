// Rozmowa wprost z agentem na prawdziwym Claude: pytanie bez zmian w plikach, potem mała zmiana, którą sprawdza Tester.
// Uruchom na korzeniu z gotową stroną, przy której pracują Budowniczy i Tester: --projekt="kawałek nazwy" przed --ukryte.
import assert from 'node:assert/strict';
const opcja = n => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1];
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij }) => {
  const nazwa = opcja('projekt'); if (nazwa) await js(`[...document.querySelectorAll('.wiersz-p')].find(b => b.textContent.includes(${JSON.stringify(nazwa)})).click()`);
  await czekaj(`document.querySelector('.czat-a[data-k=budowniczy]')`, 20000); const wZespole = await js(`document.querySelectorAll('.final').length`); await klik('.czat-a[data-k=budowniczy]'); await czekaj(`document.getElementById('profil')`, 5000); await spij(400); await zrzut('profil');
  const ostatni = () => js(`[...document.querySelectorAll('.wpisy > li[data-t]')].at(-1)?.dataset.t`), ile = s => js(`document.querySelectorAll(${JSON.stringify(s)}).length`), finaly = await ile('.final');
  // Pytanie: agent odpowiada sam, bez Planisty i bez Testera.
  await napisz('Jakiego koloru jest teraz tło nagłówka strony? Odpowiedz jednym zdaniem i niczego nie zmieniaj.');
  await czekaj(`(() => { const l = [...document.querySelectorAll('.wpisy > li[data-t]')]; return l.at(-1)?.dataset.t === 'wiad' && document.getElementById('stop').hidden; })()`, 240000); await spij(600); await zrzut('odpowiedz');
  console.log('ODPOWIEDŹ:', await js(`[...document.querySelectorAll('li[data-t=wiad] .czytaj')].at(-1).innerText`)); assert.equal(await ile('.final'), finaly, 'pytanie nie powinno kończyć się kartą wyniku');
  // Zmiana: Budowniczy poprawia, Tester sprawdza, wynik trafia do tej rozmowy.
  await napisz('Zmień kolor tła nagłówka strony na ciemnozielony, a napisy w nagłówku zostaw czytelne.');
  await czekaj(`document.querySelector('.kroki .biezacy')`, 120000); await spij(4000); await zrzut('praca');
  await czekaj(`document.querySelectorAll('.final').length > ${finaly}`, 600000); await faza('wolne'); await spij(1500); await zrzut('wynik');
  console.log('WYNIK:', await js(`[...document.querySelectorAll('.final')].at(-1).innerText`)); console.log('OSTATNI WPIS:', await ostatni());
  console.log('PRZEKAZANIA:', await js(`[...document.querySelectorAll('.przekazanie .kto')].slice(-2).map(x => x.innerText).join(' / ')`), '| PLIKI:', await js(`[...document.querySelectorAll('.przekazanie .pliki li')].slice(-4).map(x => x.innerText.replace(/\\n/g, ' ')).join(', ')`));
  await klik('#czat-zespol'); await spij(600); await js(`document.getElementById('lista').scrollTop = 1e6`); await spij(300); await zrzut('zespol'); assert.equal(await ile('.prywatnie'), 2, 'w rozmowie zespołu powinny zostać dwa ślady'); assert.equal(await ile('.final'), wZespole + 1);
  await klik('#listwa-pliki'); await czekaj(`document.querySelector('#pliki li')`, 5000); await spij(500); await zrzut('pliki'); console.log('OK rozmowa wprost w oknie');
};
