// Praca na gotowym projekcie: druga wiadomość po zakończeniu ma od razu dać zmianę, bez pytań i bez nowego zespołu.
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij }) => {
  await napisz('Zrób bardzo prostą stronę: wizytówka fryzjerki Oli, tylko nazwa, godziny otwarcia i przycisk, który pokazuje numer telefonu. Bez dodatkowych sekcji.');
  await czekaj(`document.querySelector('.karta form') || [...document.querySelectorAll('.karta .guzik')].some(b => b.textContent === 'Zaczynamy')`, 90000);
  if (await js(`!!document.querySelector('.karta form')`)) { await zrzut('pytania'); await klik('.karta form button[type=submit]'); }
  const start = `[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy')`;
  await czekaj(start, 90000); await klik('.karta .lacze'); await js(`${start}.closest('li').querySelector('input[type=checkbox][aria-label=Tester]').click()`); await spij(200); await js(`${start}.click()`);
  await czekaj(`document.querySelector('.przekazanie')`, 90000); await napisz('I jeszcze dopisz, że w niedzielę zamknięte');
  await spij(1000); await zrzut('dopisek-w-trakcie');
  await czekaj(`document.querySelector('.final')`, 600000); await spij(1500); await zrzut('po-pierwszym');
  await faza('wolne'); await spij(800); await zrzut('po-dopisku');
  const ile = await js(`document.querySelectorAll('.final').length`);
  await napisz('Zmień kolor przycisku na ciemnozielony i dopisz pod godzinami: Zapraszam bez zapisów');
  await czekaj(`document.querySelectorAll('.final').length > ${ile}`, 300000); await faza('wolne'); await spij(800); await zrzut('po-zmianie');
  console.log('PRZEKAZAŃ:', await js(`document.querySelectorAll('.przekazanie').length`), 'SKŁAD:', await js(`document.querySelectorAll('.czat-a').length`));
};
