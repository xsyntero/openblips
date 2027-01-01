// Kiedy pytać o nową wersję: przy starcie, co pół godziny i gdy użytkownik wraca do okna. Działająca aplikacja ma się o niej dowiedzieć bez ponownego otwierania.
const MIN = 60_000, CO_ILE = 30 * MIN, ODSTEP = 10 * MIN, PO_BLEDZIE = MIN / 4;
/** `sprawdz` zwraca obietnicę: true, gdy serwer odpowiedział. `okazja()` pyta tylko wtedy, gdy ostatnie pytanie było dość dawno. */
export function rytm({ sprawdz, teraz = Date.now, powtarzaj = (fn, ms) => setInterval(fn, ms).unref() }) {
  let nastepne = 0;
  const pytaj = async () => { nastepne = teraz() + ODSTEP; if (!await sprawdz()) nastepne = teraz() + PO_BLEDZIE; };
  pytaj(); powtarzaj(pytaj, CO_ILE);
  return { okazja: () => { if (teraz() >= nastepne) pytaj(); } };
}
