// Prawdziwy Claude w trybie oszczędnym: praca przerwana zamknięciem okna albo nagłym końcem programu, ponowne otwarcie i „Wznów”. Dwa uruchomienia na tym samym korzeniu:
// --etap=1 [--awaria] (pusty korzeń, przerywa budowę w trakcie), potem --etap=2 (wznawia i czeka na wynik).
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { app, nativeTheme } from 'electron';
const opcja = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), sek = ms => `${(ms / 1000).toFixed(1)} s`;
export default async ({ w, js, zrzut, czekaj, napisz, klik, spij }) => {
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); const k = opcja('korzen'), r = path.join(k, 'rozmowy'), zapis = () => JSON.parse(fs.readFileSync(path.join(r, fs.readdirSync(r).find(n => n.endsWith('.json'))), 'utf8')), notes = path.join(k, 'przed.json');
  const minelo = a => (a.czas ?? 0) + (a.od ? Date.now() - a.od : 0);
  if (opcja('etap') === '1') {
    await js(`(async () => { await window.zespol.ustaw('powitane', true); await window.zespol.ustaw('startSam', true); await window.zespol.ustaw('pytania', 'wcale'); await window.zespol.tryb('oszczedny'); })()`); await js('location.reload()'); await spij(900); await czekaj(`document.querySelector('.pusto')`, 20000);
    await napisz('Prosta strona wizytówka: Zakład szewski Jan Dratwa, godziny otwarcia od wtorku do piątku 9:00 - 16:30, krótki opis i trzy usługi z cenami. Jedna strona, nic więcej.');
    for (let i = 0; ; i++) { assert(i < 300, 'budowa nie ruszyła'); await spij(400); const d = fs.existsSync(r) && fs.readdirSync(r).some(n => n.endsWith('.json')) ? zapis() : null, a = d?.stan.agenci.budowniczy; if (a?.stan === 'pracuje' && a.od && minelo(a) > 12000 && d.sesje.budowniczy) break; }
    await zrzut('w-trakcie'); const d = zapis(), a = d.stan.agenci.budowniczy, teraz = minelo(a); fs.writeFileSync(notes, JSON.stringify({ czas: teraz, sesja: d.sesje.budowniczy, kiedy: Date.now() })); console.log('przerywam po', sek(teraz), 'pracy Budowniczego, sesja', d.sesje.budowniczy.slice(0, 8), process.argv.includes('--awaria') ? 'NAGŁY KONIEC' : 'zamknięcie okna');
    if (process.argv.includes('--awaria')) app.exit(1); else w.close(); await spij(5000); return;
  }
  const p = JSON.parse(fs.readFileSync(notes, 'utf8')), d0 = zapis(); console.log('zamknięte przez', sek(Date.now() - p.kiedy), '| zapisana faza:', d0.stan.faza, '| czas do przerwania:', sek(p.czas));
  await js(`document.querySelector('.wiersz-p')?.click()`); await spij(800); assert(await js(`['Wznów', 'Resume'].includes(document.getElementById('stopTekst').textContent) && !document.getElementById('stop').hidden`), 'nie ma przycisku Wznów'); await zrzut('po-otwarciu');
  const panel = () => js(`[...document.querySelectorAll('.tabular-nums')].map(x => x.innerText).join(' | ')`); console.log('w oknie przed Wznów:', await panel());
  const t = Date.now(); await klik('#stop'); await spij(6000); const wTrakcie = zapis().stan.agenci.budowniczy, teraz = minelo(wTrakcie); console.log('6 s po Wznów:', sek(teraz), wTrakcie.stan, '| w oknie:', await panel()); await zrzut('po-wznow');
  assert(teraz > p.czas - 1500, `czas cofnął się z ${sek(p.czas)} do ${sek(teraz)}`); assert(teraz < p.czas + (Date.now() - t) + 2000, `doliczony czas z zamkniętą aplikacją: ${sek(teraz)}`);
  await czekaj(`(document.querySelector('.final') && document.getElementById('stop').hidden) || document.querySelector('.wpisy > li .blad')`, 300000); await spij(1000); await zrzut('koniec');
  const d = zapis(), a = d.stan.agenci.budowniczy; console.log(`[${sek(Date.now() - t)}] droga:`, d.wpisy.filter(x => x.t === 'przekazanie').map(x => `${x.od}→${x.do}${x.poprawka ? '(poprawka)' : ''} ${x.praca ? sek(x.praca.trwalo) : ''}`).join(', ')); console.log('czas Budowniczego na koniec:', sek(a.czas), '| ta sama sesja Claude:', d.sesje.budowniczy === p.sesja, '| wpisy:', d.wpisy.map(x => x.t).join(','));
  assert(!d.wpisy.some(x => x.t === 'blad'), JSON.stringify(d.wpisy.find(x => x.t === 'blad'))); assert(a.czas >= p.czas - 1500); const html = fs.readFileSync(path.join(k, 'projekty', fs.readdirSync(path.join(k, 'projekty'))[0], 'index.html'), 'utf8'); for (const x of ['Dratwa', '9:00', '16:30']) assert(html.includes(x), `na stronie brakuje: ${x}`);
};
