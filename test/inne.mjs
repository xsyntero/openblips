// Projekt spoza zestawów: uczciwe ostrzeżenie na karcie, zespół ogólny i działający wynik.
export default async ({ js, zrzut, czekaj, napisz, klik, spij }) => {
  const start = `[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy')`;
  await napisz('Potrzebuję kalkulatora, który liczy, ile farby kupić na pokój. Prosto, bez pytań.');
  await czekaj(`${start} || document.querySelector('.karta form')`, 120000); if (await js(`!!document.querySelector('.karta form')`)) await klik('.karta form button[type=submit]');
  await czekaj(start, 120000); await spij(500); await zrzut('karta'); console.log('UWAGA NA KARCIE:', await js(`document.querySelector('.karta .uwaga')?.textContent ?? 'brak'`));
  await js(`${start}.click()`); await czekaj(`document.querySelector('.final') || document.querySelector('.wpisy > li.blad')`, 600000); await spij(800); await zrzut('koniec');
  console.log('PRZEKAZANIA:', await js(`[...document.querySelectorAll('.przekazanie .kto p')].map(x => x.textContent).join(' / ')`)); console.log('WYNIK:', await js(`document.querySelector('.final')?.innerText`));
  await klik('.final .guzik'); await spij(1500); await zrzut('podglad');
};
