// Zmiana nazwy i usuwanie z listy, bez Claude. Dane: test/project-list-data.mjs.
export default async ({ w, js, zrzut, spij, klik, menu }) => {
  const wiersze = () => js(`[...document.querySelectorAll('.wiersz-p b')].slice(0, 4).map(b => b.textContent)`);
  const wpisz = (t, k) => js(`(() => { const p = document.querySelector('.nazwa-pole'); p.value = ${JSON.stringify(t)}; p.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true, cancelable: true })); })()`), naglowek = () => js(`document.getElementById('nazwa').textContent`);
  await menu(1); await spij(200); await zrzut('menu'); await js(`document.getElementById('menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await spij(300); console.log('Escape zamyka menu:', await js(`!document.getElementById('menu')`));
  await menu(0, 'mNazwa'); await spij(100); await zrzut('edycja');
  w.webContents.send('zdarzenie', 'projekt', { id: 'p1', nazwa: 'Drugi projekt', faza: 'wolne', kto: null, pyta: false, zmieniono: Date.now() - 5e6 }, 'p1'); await spij(100);
  console.log('pole przetrwało odświeżenie:', await js(`!!document.querySelector('.nazwa-pole')`));
  await wpisz('  Moja   nowa nazwa ', 'Enter'); await spij(300); console.log('Enter', await wiersze(), await naglowek());
  await menu(0, 'mNazwa'); await wpisz('Nie zapisuj', 'Escape'); await spij(200); await menu(0, 'mNazwa'); await wpisz('   ', 'Enter'); await spij(200); console.log('Escape i puste', (await wiersze())[0]);
  await menu(0, 'mNazwa'); await wpisz('<img src=x onerror=alert(1)>', 'Enter'); await spij(300); console.log('znaki HTML', (await wiersze())[0], await js(`document.querySelectorAll('#projekty img').length`)); await menu(0, 'mNazwa'); await wpisz('Moja nowa nazwa', 'Enter'); await spij(200);
  const n = await js(`document.querySelectorAll('.wiersz-p').length`); await menu(0, 'mUsun'); await spij(900); console.log('usunięty', n, '→', await js(`document.querySelectorAll('.wiersz-p').length`), await wiersze(), 'otwarty:', await naglowek()); await zrzut('usuniety');
  await klik('#cofnij'); await spij(900); console.log('cofnięty', await wiersze(), 'otwarty:', await naglowek(), await js(`document.querySelectorAll('.wpisy > li').length`));
  for (let i = await js(`document.querySelectorAll('.wiersz-p').length`); i > 0; i--) { await menu(0, 'mUsun'); await spij(350); }
  await spij(500); console.log('wszystkie usunięte:', await js(`document.querySelectorAll('.wiersz-p').length + ' ' + !!document.querySelector('.pusto')`)); await zrzut('pusto');
  await klik('#pokazArchiwum'); await spij(400); console.log('w archiwum:', await js(`document.querySelectorAll('#archiwumLista li').length`)); await zrzut('archiwum');
  const pierwszy = await js(`document.querySelector('#archiwumLista b').textContent`); await klik('#archiwumLista button'); await spij(900); console.log('przywrócony z archiwum:', pierwszy, '→', await wiersze(), 'otwarty:', await naglowek(), 'zostało:', await js(`document.querySelectorAll('#archiwumLista li').length`));
};
