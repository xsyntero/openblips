// Dwa zespoły naraz, przełączanie, a potem nagłe zamknięcie bez pożegnania (jak awaria komputera).
import { app } from 'electron';
export default async ({ js, zrzut, czekaj, napisz, klik, spij }) => {
  await napisz('Bardzo prosta wizytówka szewca Jana: nazwa i godziny otwarcia. Nic więcej.');
  await czekaj(`document.querySelector('.wiersz-p')`, 5000); await klik('#nowy'); await spij(300);
  await napisz('Bardzo prosta strona: odliczanie dni do wakacji. Nic więcej.'); await spij(800);
  console.log('PROJEKTY', await js(`document.querySelectorAll('.wiersz-p').length`));
  await czekaj(`[...document.querySelectorAll('.wiersz-p small')].filter(x => /odpowiedź/.test(x.textContent)).length === 2`, 60000); await zrzut('oba-pytaja');
  const otworz = tekst => js(`[...document.querySelectorAll('.wiersz-p')].find(b => /${tekst}/i.test(b.dataset.id)).click()`), start = `[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy')`;
  await otworz('wizyt'); await spij(400);
  if (await js(`!!document.querySelector('.karta form')`)) await klik('.karta form button[type=submit]');
  await czekaj(start, 60000); await js(`${start}.click()`); await czekaj(`document.querySelector('.przekazanie')`, 60000); await czekaj(`document.querySelector('.kroki .biezacy')`, 60000);
  await zrzut('przed-awaria'); await spij(700);
  console.log('AWARIA'); app.exit(1); await spij(5000);
};
