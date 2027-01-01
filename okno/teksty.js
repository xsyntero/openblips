// Teksty w wybranym języku i małe pomocnicze funkcje. Same słowa są w src/jezyki.mjs.
import { JEZYKI } from '../src/jezyki.mjs';
/** Bieżący słownik. Po zmianie języka okno rysuje się od nowa, więc zawsze czytaj T w chwili rysowania. */
export let T = JEZYKI.en, lokal = 'en-GB';
export function ustawJezyk({ jezyk, lokal: l }) { T = JEZYKI[jezyk]; lokal = l; document.documentElement.lang = jezyk; }

/** Format godziny z ustawień: 'auto' zostawia ten, którego używa Windows. */
let zegar = 'auto'; export const ustawZegar = z => { zegar = z; };
/** Data i godzina w języku okna, z wybranym zegarem. */
export const termin = (t, opcje) => new Date(t).toLocaleString(lokal, { ...opcje, hour: 'numeric', minute: '2-digit', ...(zegar !== 'auto' && { hourCycle: zegar === '12' ? 'h12' : 'h23' }) });
export const godzina = t => termin(t, {});
/** Dzień i godzina, gdy sama data nie wystarczy. */
export const chwila = t => { const k = kiedy(t), g = godzina(t); return k === g ? g : `${k}, ${g}`; };
export const kiedy = t => { const d = new Date(t), dni = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return dni <= 0 ? godzina(t) : dni === 1 ? T.wczoraj : d.toLocaleDateString(lokal, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
export const duza = t => (t ? t[0].toUpperCase() + t.slice(1) : t);
export const dlugo = ms => { const x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? `${x} s` : `${Math.floor(x / 60)} min ${x % 60} s`; };
/** Kod czynności z silnika → zdanie. Stare rozmowy mają w tym miejscu gotowy tekst. */
export const czynnosc = (x, zrobione = false) => { if (!Array.isArray(x)) return x ?? ''; const [k, ...a] = x; return T.krok[k] ? T.krok[k](...a)[zrobione ? 1 : 0] : T.teraz[k]?.(...a.map(ktoTo)) ?? ''; };
/** Imiona agentów do zdań: klucz roli → { nazwa, komu }. Agent, którego nie ma już w ustawieniach, to „Dawny agent”, a nie jego klucz. */
let imiona = {}; export const ustawImiona = i => { imiona = i; }; export const ktoTo = k => imiona[k] ?? { nazwa: T.dawnyAgent, komu: T.dawnemuAgentowi };
export const opisProjektu = (p, role) => (p.pyta ? T.czekaNaOdp : p.faza === 'praca' ? T.pracuje(role[p.kto]?.nazwa) : T.fazy[p.faza] ?? (p.gotowy ? T.gotowy : T.czekaNaWiad));
/** Poprawki po Testerze. Silnik cofa `zrobione` chwilę przed tym, jak zapisze `poprawka`, a wtedy zadanie trzyma jeszcze Tester, który już skończył. */
const poprawki = s => !!s.poprawka || (s.ma === 'tester' && s.agenci.tester?.stan === 'skończył');
/** Czy agent zaczął już w tej rundzie. Po nowym zadaniu silnik pamięta jeszcze stany z poprzedniego, więc samo „skończył” (a w trakcie pracy „zatrzymany”) nie wystarcza. Poprawki po Testerze to wciąż ta sama runda, choć silnik cofa wtedy `zrobione`. Kto nie bierze udziału w rundzie, na nic nie czeka i wygląda tak, jak mówi silnik: jedyny agent projektu, ktoś spoza zespołu, a po prośbie wprost (`czat`) każdy poza adresatem i Testerem. */
export function zaczal(s, k) {
  const stan = s.agenci[k]?.stan ?? 'czeka';
  if (s.sklad.length < 2 || !s.sklad.includes(k) || s.zrobione.includes(k) || s.ma === k) return true;
  if (s.czat && ![s.czat, 'tester'].includes(k)) return stan !== 'czeka';
  return ['pracuje', 'pyta', s.faza !== 'praca' && 'zatrzymany'].includes(stan) || poprawki(s);
}
/** Stan agenta tak, jak ma go pokazać okno: kto nie zaczął w tej rundzie, czeka, bez czynności i czasu z poprzedniej. */
export const wRundzie = (s, k) => (zaczal(s, k) ? s.agenci[k] : { stan: 'czeka', teraz: [k === 'planista' ? 'czeka' : 'czekaZadanie'], czas: 0 });
/** Stan agenta dla miny i dla czytnika ekranu. Kto oddał swój etap, jest gotowy, także Planista, który ma wtedy w silniku „czeka”. */
export const stanAgenta = (s, k) => (s.zrobione.includes(k) && s.ma !== k ? 'skończył' : wRundzie(s, k)?.stan ?? 'czeka');
export const nazwaStanu = (s, k) => T.stan[stanAgenta(s, k)];
export const opisStanu = (s, role) => { const k = s.sklad.find(x => ['pracuje', 'pyta'].includes(s.agenci[x]?.stan)); return s.faza === 'praca' && k ? (s.agenci[k].stan === 'pyta' ? T.czekaNaCiebie : T.pracuje(role[k].nazwa)) : T.fazy[s.faza] ?? (s.sklad.length > 1 && s.sklad.every(x => s.zrobione.includes(x)) ? T.gotowe : T.czekaNaWiad); };
