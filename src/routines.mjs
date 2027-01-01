// Rutyny: wiadomość, która sama wychodzi do zespołu w wybrane dni o stałej porze. Działają tylko przy otwartej aplikacji.
export const MAKS_RUTYN = 10, NA_CZAS = 10 * 60 * 1000;     // po dziesięciu minutach spóźnienia pytamy, czy jeszcze uruchomić
const GODZINA = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Zostawia tylko poprawną rutynę. `od`: od kiedy obowiązuje, żeby nie nadrabiała terminów sprzed dodania. */
export function oczyscRutyne(r, teraz = Date.now()) {
  const tekst = String(r?.tekst ?? '').replace(/[\x00-\x09\x0b-\x1f]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 2000), dni = [...new Set((Array.isArray(r?.dni) ? r.dni : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  if (!tekst || !dni.length || !GODZINA.test(r.godzina)) return null;
  return { id: /^r[a-z0-9]{6}$/.test(r.id) ? r.id : `r${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`, tekst, dni, godzina: r.godzina, wlaczona: r.wlaczona !== false, od: Number.isFinite(r.od) ? r.od : teraz, ostatnio: Number.isFinite(r.ostatnio) ? r.ostatnio : 0 };
}
/** Termin w dniu odległym o `przesun` dni. Liczony z kalendarza, więc zmiana czasu go nie przesuwa. */
const termin = (r, teraz, przesun) => { const d = new Date(teraz), [g, m] = r.godzina.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + przesun, g, m); };
function szukaj(r, teraz, krok, pasuje) { for (let i = 0; i <= 7; i++) { const t = termin(r, teraz, i * krok); if (r.dni.includes(t.getDay()) && pasuje(t.getTime())) return t.getTime(); } return null; }
export const ostatniTermin = (r, teraz) => szukaj(r, teraz, -1, t => t <= teraz);
export const nastepnyTermin = (r, teraz) => szukaj(r, teraz, 1, t => t > teraz);
/** Rutyny, na które przyszła pora. Z kilku opuszczonych terminów liczy się tylko ostatni. */
export const doZrobienia = (rutyny, teraz) => (rutyny ?? []).filter(r => r.wlaczona).flatMap(r => { const t = ostatniTermin(r, teraz); return t === null || t <= (r.ostatnio || 0) || t < r.od ? [] : [{ r, termin: t, spozniona: teraz - t > NA_CZAS }]; });
