// Gra: odpowiedź własnymi słowami, Stop w trakcie budowy, Wznów, potem do końca.
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij }) => {
  await napisz('Chcę małą grę o kocie, który zbiera ryby w porcie');
  await czekaj(`document.querySelector('.karta form')`, 120000);
  await napisz('Wybierz wszystko za mnie, ma być prosto i szybko');
  await czekaj(`[...document.querySelectorAll('.karta .guzik')].some(b => b.textContent === 'Zaczynamy')`, 120000); await spij(500); await zrzut('zespol-gra');
  await klik('.karta .lacze'); await spij(300); await zrzut('zmien');
  await js(`[...document.querySelectorAll('.karta .guzik')].find(b => b.textContent === 'Zaczynamy').click()`);
  await czekaj(`document.querySelector('.stacja:nth-of-type(2)')?.classList.contains('ma') && document.querySelector('.przekazanie')`, 180000);
  await spij(6000); await klik('#stop'); await faza('stop'); await spij(400); await zrzut('stop');
  const przed = await js(`document.querySelectorAll('.wpisy > li').length`); await spij(4000);
  console.log('PO STOPIE NIC NOWEGO:', przed === await js(`document.querySelectorAll('.wpisy > li').length`));
  await klik('#stop'); await spij(1500); await zrzut('wznowione');
  let bylo = '';
  for (;;) {
    const teraz = await js(`document.querySelectorAll('.przekazanie').length + '|' + document.getElementById('stop').hidden + '|' + document.getElementById('stopTekst').textContent`);
    if (teraz !== bylo) { bylo = teraz; await spij(1200); await zrzut('etap'); if (teraz.includes('|true|') || teraz.endsWith('Wznów')) break; }
    await spij(1000);
  }
  if (await js(`!!document.querySelector('.final .guzik')`)) { await klik('.final .guzik'); await spij(2500); await zrzut('podglad'); }
};
