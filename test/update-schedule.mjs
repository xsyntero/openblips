// Kiedy działająca aplikacja pyta o nową wersję: node test/update-schedule.mjs. Bez sieci i bez czekania, zegar jest udawany.
import assert from 'node:assert/strict';
import { rytm } from '../src/update-schedule.mjs';
const MIN = 60_000;
function proba(wynik = () => true) {
  let czas = 1_000_000, zegar = null; const pytania = [];
  const r = rytm({ sprawdz: async () => { pytania.push(czas / MIN); return wynik(pytania.length); }, teraz: () => czas, powtarzaj: (fn, ms) => { zegar = { fn, ms, nast: czas + ms }; } });
  const min = async n => { const cel = czas + n * MIN; while (zegar && zegar.nast <= cel) { czas = zegar.nast; zegar.nast += zegar.ms; zegar.fn(); await null; await null; } czas = cel; };
  return { r, min, ile: () => pytania.length, spokoj: () => new Promise(setImmediate) };
}
{ const p = proba(); await p.spokoj(); assert.equal(p.ile(), 1); await p.min(29); assert.equal(p.ile(), 1); await p.min(2); assert.equal(p.ile(), 2); await p.min(120); assert.equal(p.ile(), 6); console.log('OK pyta przy starcie, potem co pół godziny, gdy okno jest cały czas otwarte'); }
{ const p = proba(); await p.spokoj(); await p.min(12); p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 2); console.log('OK pyta od razu po powrocie do okna'); }
{ const p = proba(); await p.spokoj(); await p.min(5); for (let i = 0; i < 20; i++) p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 1); await p.min(6); for (let i = 0; i < 20; i++) p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 2); console.log('OK przełączanie okien nie zasypuje serwera pytaniami'); }
{ const p = proba(n => n > 1); await p.spokoj(); p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 1); await p.min(1); p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 2); await p.min(1); p.r.okazja(); await p.spokoj(); assert.equal(p.ile(), 2); console.log('OK po nieudanym pytaniu (brak internetu) próbuje znów po chwili'); }
