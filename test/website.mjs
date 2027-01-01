// Pełny przebieg: strona. Klika jak użytkownik i robi zrzut przy każdej zmianie etapu.
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij }) => {
  await napisz('Zrób prostą stronę dla pizzerii z formularzem zamówień');
  await spij(2500); await zrzut('planista-mysli');
  await czekaj(`document.querySelector('.karta form')`, 120000); await spij(400); await zrzut('pytania');
  await klik('.karta fieldset:first-of-type input', 0);
  await klik('.karta form button[type=submit]');
  await czekaj(`[...document.querySelectorAll('.karta .guzik')].some(b => b.textContent === 'Zaczynamy')`, 120000); await spij(400); await zrzut('zespol');
  await klik('.karta .lacze'); await spij(200); await zrzut('zespol-zmien');
  await js(`[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy').click()`);
  let bylo = '';
  for (;;) {
    const teraz = await js(`document.querySelectorAll('.przekazanie').length + '|' + document.getElementById('stop').hidden + '|' + document.getElementById('stopTekst').textContent`);
    if (teraz !== bylo) { bylo = teraz; await spij(700); await zrzut('etap'); if (teraz.includes('|true|') || teraz.endsWith('Wznów')) break; await spij(20000); if (await js(`!!document.querySelector('.kroki .biezacy')`)) await zrzut('praca'); }
    await spij(1000);
  }
  if (await js(`!!document.querySelector('.final .guzik')`)) {
    await klik('.final .guzik'); await spij(2500); await zrzut('podglad');
    await klik('#telefon'); await spij(1000); await zrzut('podglad-telefon'); await klik('#wroc');
  }
};
