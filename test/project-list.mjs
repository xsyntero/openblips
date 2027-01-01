// Lista projektów w oknie, bez Claude. Rozmowy przygotowuje test/project-list-data.mjs.
export default async ({ w, js, zrzut, spij, klik }) => {
  const t = k => js(k), wiersze = () => js(`[...document.querySelectorAll('.wiersz-p')].map(b => b.innerText.replace(/\\n/g, ' | ') + (b.getAttribute('aria-current') ? ' <-' : '') + (b.querySelector('i') ? ' *' : ''))`);
  console.log('start', await wiersze()); await zrzut('lista');
  await t(`document.getElementById('pole').value = 'szkic pierwszego'`);
  await klik('.wiersz-p', 1); await spij(300); console.log('po kliknięciu', (await wiersze()).slice(0, 3), await t(`document.getElementById('nazwa').textContent + ' / wpisów ' + document.querySelectorAll('.wpisy > li').length + ' / pole „' + document.getElementById('pole').value + '”'`));
  const id = await t(`document.querySelectorAll('.wiersz-p')[0].dataset.id`), s = (typ, d) => w.webContents.send('zdarzenie', typ, d, id);
  s('wpis', { id: 'obcy', t: 'info', czas: 1, tekst: 'Z INNEGO PROJEKTU' }); s('projekt', { id, nazwa: 'Pierwszy', faza: 'praca', kto: 'planista', pyta: true, zmieniono: Date.now() }); await spij(200);
  console.log('w tle', (await wiersze())[0], 'przeciek:', await t(`document.body.innerText.includes('Z INNEGO PROJEKTU')`)); await zrzut('w-tle');
  await klik('.wiersz-p', 0); await spij(300); console.log('powrót', (await wiersze())[0], await t(`document.getElementById('pole').value`));
  await klik('#nowy'); await spij(300); console.log('nowy', await t(`document.getElementById('nazwa').textContent + ' / ' + !!document.querySelector('.pusto') + ' / zaznaczonych ' + document.querySelectorAll('[aria-current=true]').length`)); await zrzut('nowy');
  await t(`(() => { const b = [...document.querySelectorAll('.wiersz-p')]; b[2].click(); b[3].click(); b[4].click(); })()`); await spij(400); console.log('szybkie klikanie', await t(`document.querySelector('[aria-current=true]').dataset.id === document.querySelectorAll('.wiersz-p')[4].dataset.id`), await t(`document.querySelectorAll('.wpisy > li').length`));
};
