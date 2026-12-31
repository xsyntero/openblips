// Zrzuty kolejnych rozmów z listy, bez wysyłania czegokolwiek do Claude.
export default async ({ js, zrzut, klik, spij }) => {
  const ile = await js(`document.querySelectorAll('.wiersz-p').length`);
  for (let i = 0; i < Math.min(ile, 4); i++) { await klik('.wiersz-p', i); await spij(400); await zrzut(`rozmowa-${i}`); console.log(await js(`document.getElementById('nazwa').textContent + ' ' + document.querySelectorAll('.wpisy > li').length`)); }
};
