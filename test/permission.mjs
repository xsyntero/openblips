// Zgoda na wyjście poza folder projektu: najpierw odmowa, potem pozwolenie. Na końcu nowy projekt.
import path from 'node:path';
export default async ({ js, zrzut, czekaj, napisz, klik, faza, spij }) => {
  const prosba = `Bez pytań i bez budowania czegokolwiek: przeczytaj plik ${path.join(import.meta.dirname, '..', 'package.json').replaceAll('\\', '/')} i odpisz mi tylko, jaką wersję ma electron.`;
  await napisz(prosba);
  await czekaj(`document.querySelector('.zgoda:not(.po)')`, 60000); await spij(500); await zrzut('zgoda');
  await klik('.zgoda .guzik', 1); await faza('wolne'); await spij(500); await zrzut('odmowa');
  console.log('ODMOWA:', await js(`[...document.querySelectorAll('li[data-t=wiad] .czytaj')].map(x => x.innerText).join(' | ')`));
  await napisz('Teraz pozwalam. Spróbuj jeszcze raz.');
  await czekaj(`document.querySelector('.zgoda:not(.po)')`, 60000); await klik('.zgoda:not(.po) .guzik', 0); await faza('wolne'); await spij(500); await zrzut('zgoda-dana');
  console.log('ZGODA:', await js(`[...document.querySelectorAll('li[data-t=wiad] .czytaj')].at(-1).innerText`));
  await klik('#nowy'); await spij(300); await zrzut('nowy-projekt');
};
