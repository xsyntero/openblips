// Prawdziwy projekt z Claude w dowolnym języku: --prosba="…" przed --ukryte (bez niej wznawia przerwany). Wypisuje wszystko, co powiedzieli agenci, i robi zrzuty do opisu aplikacji.
import { nativeTheme } from 'electron';
export default async ({ w, js, zrzut, czekaj, napisz, klik, spij }) => {
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); await spij(300);
  const prosba = process.argv.find(a => a.startsWith('--prosba='))?.slice(9), start = `document.querySelector('.karta .sklad') && [...document.querySelectorAll('.karta .guzik.glowny')].at(-1)`;
  // Bez --prosba wznawia przerwany projekt z podanego korzenia.
  if (prosba) {
    await napisz(prosba); await czekaj(`${start} || document.querySelector('.karta form')`, 120000);
    if (await js(`!!document.querySelector('.karta form')`)) { await spij(400); await zrzut('pytania'); await klik('.karta fieldset:first-of-type input', 0); await klik('.karta form button[type=submit]'); }
    await czekaj(start, 120000); await spij(500); await zrzut('zespol'); await js(`${start}.click()`);
    await czekaj(`document.querySelector('.kroki .biezacy')`, 420000); await spij(25000); await zrzut('praca');
  } else { await klik('.wiersz-p'); await spij(800); await zrzut('przerwany'); console.log('wznawia:', await js(`document.querySelector('#stop').innerText`)); await klik('#stop'); }
  await czekaj(`document.querySelector('.final') || document.querySelector('.wpisy > li .blad')`, 900000); await spij(1500); await zrzut('wynik');
  console.log(await js(`[...document.querySelectorAll('.wpisy > li')].map(l => l.dataset.t + ': ' + l.innerText.replace(/\\s*\\n\\s*/g, ' | ')).join('\\n')`));
  await js(`[...document.querySelectorAll('.final .guzik.glowny')].at(-1).click()`); await spij(2500); await zrzut('podglad'); await klik('#telefon'); await spij(900); await zrzut('telefon'); await klik('#wroc');
};
