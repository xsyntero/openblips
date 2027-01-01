// Najpierw podmień numery sesji w zapisie na nieistniejące.
// Wczytany projekt bez sesji agentów: czy zespół pamięta rozmowę i potrafi zmienić gotową stronę.
export default async ({ js, zrzut, czekaj, napisz, faza, spij }) => {
  await js(`[...document.querySelectorAll('.wiersz-p')].find(b => /pizz/i.test(b.textContent)).click()`); await spij(400);
  await napisz('Bez zmian w projekcie, tylko odpowiedz: o co mnie pytałeś na początku i co wybrałem w sprawie nastroju?'); await spij(1000); await faza('wolne');
  console.log('PAMIĘĆ:', await js(`[...document.querySelectorAll('li[data-t=wiad] .czytaj')].at(-1).innerText`));
  const n = await js(`document.querySelectorAll('.final').length`);
  await napisz('Zmień opłatę za dostawę na 12 zł'); await czekaj(`document.querySelectorAll('.final').length > ${n}`, 300000); await faza('wolne'); await spij(500); await zrzut('po-zmianie');
};
