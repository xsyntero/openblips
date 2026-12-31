// Zamknięcie okna w trakcie pracy: pyta, „Zostaję" nie przerywa, „Zamknij" zapisuje pracę do wznowienia. Uruchom z --widoczne zamiast --ukryte.
import { dialog } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ w, czekaj, napisz, spij, js }) => {
  let odp = 1, pytania = []; dialog.showMessageBoxSync = (_o, d) => { pytania.push(d.message); return odp; };
  await napisz('Strona dla kawiarni Mokka'); await czekaj(`!document.getElementById('stop').hidden`, 20000); await spij(1500);
  w.close(); await spij(500); console.log('Zostaję → okno:', !w.isDestroyed(), 'faza:', await js(`document.getElementById('stopTekst').textContent`), pytania);
  const k = process.argv.find(a => a.startsWith('--korzen=')).slice(9);
  process.on('exit', () => { const r = path.join(k, 'rozmowy'), d = JSON.parse(fs.readFileSync(path.join(r, fs.readdirSync(r)[0]), 'utf8')); console.log('Zamknij → zapisana faza:', d.stan.faza, 'krok:', !!d.krok, 'pytań:', pytania.length); });
  odp = 0; w.close(); await spij(3000);
};
