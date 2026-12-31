// Teksty w wybranym języku i małe pomocnicze funkcje. Same słowa są w src/jezyki.mjs.
import { JEZYKI } from '../src/jezyki.mjs';
/** Bieżący słownik. Po zmianie języka okno rysuje się od nowa, więc zawsze czytaj T w chwili rysowania. */
export let T = JEZYKI.en, lokal = 'en-GB';
export function ustawJezyk({ jezyk, lokal: l }) { T = JEZYKI[jezyk]; lokal = l; document.documentElement.lang = jezyk; }

export const godzina = t => new Date(t).toLocaleTimeString(lokal, { hour: 'numeric', minute: '2-digit' });
/** Dzień i godzina, gdy sama data nie wystarczy. */
export const chwila = t => { const k = kiedy(t), g = godzina(t); return k === g ? g : `${k}, ${g}`; };
export const kiedy = t => { const d = new Date(t), dni = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return dni <= 0 ? godzina(t) : dni === 1 ? T.wczoraj : d.toLocaleDateString(lokal, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
export const duza = t => (t ? t[0].toUpperCase() + t.slice(1) : t);
export const dlugo = ms => { const x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? `${x} s` : `${Math.floor(x / 60)} min ${x % 60} s`; };
/** Kod czynności z silnika → zdanie. Stare rozmowy mają w tym miejscu gotowy tekst. */
export const czynnosc = (x, zrobione = false) => { if (!Array.isArray(x)) return x ?? ''; const [k, ...a] = x; return T.krok[k] ? T.krok[k](...a)[zrobione ? 1 : 0] : T.teraz[k]?.(...a.map(ktoTo)) ?? ''; };
/** Imiona agentów do zdań: klucz roli → { nazwa, komu }. */
let imiona = {}; export const ustawImiona = i => { imiona = i; }; export const ktoTo = k => imiona[k] ?? { nazwa: k };
export const opisProjektu = (p, role) => (p.pyta ? T.czekaNaOdp : p.faza === 'praca' ? T.pracuje(role[p.kto]?.nazwa) : T.fazy[p.faza] ?? (p.gotowy ? T.gotowy : T.czekaNaWiad));
export const opisStanu = (s, role) => { const k = s.sklad.find(x => ['pracuje', 'pyta'].includes(s.agenci[x]?.stan)); return s.faza === 'praca' && k ? (s.agenci[k].stan === 'pyta' ? T.czekaNaCiebie : T.pracuje(role[k].nazwa)) : T.fazy[s.faza] ?? (s.sklad.length > 1 && s.sklad.every(x => s.zrobione.includes(x)) ? T.gotowe : T.czekaNaWiad); };
