// Szukanie w projektach: w nazwach i w tym, co napisano w rozmowach. Nie patrzy na wielkość liter ani na ogonki.
const OGONKI = /[̀-ͯ]/g;
/** Litera po literze, żeby miejsca w tekście zostały te same. */
export const prosto = t => [...String(t ?? '')].map(z => { const p = z.toLowerCase().replace('ł', 'l').normalize('NFD').replace(OGONKI, ''); return p.length === z.length ? p : z; }).join('');
const jednaLinia = t => String(t ?? '').replace(/\s+/g, ' ');
/** Kawałek rozmowy z szukanym słowem, od najnowszej wiadomości. Null, gdy go nie ma. */
export function fragment(wpisy, szukane) {
  const q = prosto(jednaLinia(szukane).trim()); if (q.length < 2) return null;
  for (const w of [...wpisy].reverse()) {
    if (!['ja', 'wiad', 'final', 'przekazanie'].includes(w.t)) continue;
    for (const t of [w.tekst, w.tytul, w.skrot].map(jednaLinia)) { const i = prosto(t).indexOf(q); if (i < 0) continue; const od = i < 28 ? 0 : t.lastIndexOf(' ', i - 18) + 1, tnij = t.slice(od, od + 110); return `${od ? '…' : ''}${tnij}${od + 110 < t.length ? '…' : ''}`; }
  }
  return null;
}
