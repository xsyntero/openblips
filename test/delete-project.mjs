// Usunięcie projektu, gdy zespół właśnie buduje, potem Cofnij i Wznów.
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij, menu }) => {
  await napisz('Bardzo prosta wizytówka kwiaciarni Mak: nazwa i godziny otwarcia. Nic więcej, bez pytań.');
  const start = `[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy')`;
  await czekaj(`${start} || document.querySelector('.karta form')`, 60000); if (await js(`!!document.querySelector('.karta form')`)) await klik('.karta form button[type=submit]');
  await czekaj(start, 60000); await menu(0, 'mNazwa'); await js(`(() => { const p = document.querySelector('.nazwa-pole'); p.value = 'Moje kwiaty'; p.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); })()`);
  await js(`${start}.click()`); await czekaj(`document.querySelector('.kroki .biezacy')`, 90000); await spij(1500);
  const t = Date.now(); await menu(0, 'mUsun'); await czekaj(`document.getElementById('powiadom')`, 20000);
  console.log('USUNIĘTY W TRAKCIE PRACY', Date.now() - t, 'ms:', await js(`document.getElementById('powiadom').textContent`)); await spij(1500);
  await klik('#cofnij'); await czekaj(`document.querySelector('.wiersz-p')`, 5000); await spij(300); console.log('COFNIĘTY', await js(`document.querySelector('.wiersz-p').innerText.replace(/\\n/g, ' | ')`));
  await klik('#stop'); await czekaj(`document.querySelector('.final')`, 300000); await faza('wolne'); await spij(500); await zrzut('koniec'); console.log('NAZWA', await js(`document.getElementById('nazwa').textContent`));
};
