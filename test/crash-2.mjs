// Po awarii: projekty wróciły, Wznów kończy budowę, drugi projekt pyta ponownie. Potem zwykłe zamknięcie okna w trakcie pracy.
export default async ({ w, js, zrzut, czekaj, klik, faza, spij }) => {
  const lista = () => js(`[...document.querySelectorAll('.wiersz-p')].map(b => b.innerText.replace(/\\n/g, ' | '))`), otworz = t => js(`[...document.querySelectorAll('.wiersz-p')].find(b => /${t}/i.test(b.dataset.id)).click()`);
  console.log('PO POWROCIE', await lista()); await otworz('wizyt'); await spij(400); await zrzut('po-powrocie');
  await klik('#stop'); await spij(500); await otworz('odlicz'); await spij(400); await klik('#stop');
  await czekaj(`document.querySelector('.karta form')`, 60000); await zrzut('drugi-pyta-znowu');
  await otworz('wizyt'); await czekaj(`document.querySelector('.final')`, 400000); await faza('wolne'); await spij(500); await zrzut('dokonczone'); console.log('NA KONIEC', await lista());
  w.close(); await spij(3000);
};
