// Agenci po zmianach użytkownika: gotowe role z zestawy.mjs, poprawki do nich i agenci dodani własnoręcznie.
// W ustawieniach zapisujemy tylko to, co różni się od zaleceń, więc nowa wersja aplikacji może zalecenia ulepszyć.
import { ROLE, MODELE, WLASNY, polecenie } from './zestawy.mjs';
import { KOLORY, GLOWY, WYGLAD_ROLI, WYSILKI } from './wyglad.mjs';
import { GOTOWE } from './umiejetnosci.mjs';

/** Ile limitu może zużywać zespół: rola → [model, wysiłek]. „zalecany" bierze wartości z zestawy.mjs. */
export const TRYBY = {
  oszczedny: { planista: ['sonnet', 'low'], budowniczy: ['sonnet', 'medium'], programista: ['sonnet', 'medium'], grafik: ['sonnet', 'low'], tester: ['sonnet', 'low'], badacz: ['sonnet', 'low'], analityk: ['sonnet', 'medium'], dzwiekowiec: ['sonnet', 'low'], redaktor: ['sonnet', 'low'], tlumacz: ['sonnet', 'low'], wlasny: ['sonnet', 'low'] },
  zalecany: null,
  dokladny: { planista: ['opus', 'medium'], budowniczy: ['opus', 'high'], programista: ['opus', 'high'], grafik: ['opus', 'high'], tester: ['opus', 'medium'], badacz: ['opus', 'medium'], analityk: ['opus', 'high'], dzwiekowiec: ['opus', 'high'], redaktor: ['opus', 'medium'], tlumacz: ['opus', 'high'], wlasny: ['opus', 'high'] },
};
export const MAKS_WLASNYCH = 6;
const linia = (t, ile) => String(t ?? '').replace(/[\s\x00-\x1f]+/g, ' ').trim().slice(0, ile), akapit = (t, ile) => String(t ?? '').replace(/\r/g, '').replace(/[\x00-\x09\x0b-\x1f]/g, ' ').trim().slice(0, ile);

/** Zostawia tylko znane pola z dozwolonymi wartościami. Pusta wartość albo null oznacza „jak w zaleceniach". */
function oczysc(z, wlasny) {
  const w = {}, z_listy = (pole, lista) => { if (pole in z) w[pole] = lista.includes(z[pole]) ? z[pole] : null; };
  if ('nazwa' in z) w.nazwa = linia(z.nazwa, 24) || null;
  if ('wskazowki' in z) w.wskazowki = akapit(z.wskazowki, 2000) || null;
  z_listy('kolor', Object.keys(KOLORY)); z_listy('glowa', GLOWY); z_listy('model', Object.keys(MODELE)); z_listy('wysilek', WYSILKI);
  if ('umiejetnosci' in z) w.umiejetnosci = Array.isArray(z.umiejetnosci) ? [...new Set(z.umiejetnosci.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 60) : null;
  if (wlasny) { if ('opis' in z) w.opis = akapit(z.opis, 1000) || null; if ('zawsze' in z) w.zawsze = z.zawsze === true; }
  return w;
}
const takieSame = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every(x => b.includes(x)) : a === b);

export class Agenci {
  /** `u` to obiekt ustawień: czytamy i zmieniamy `u.agenci` i `u.tryb`. `zapisz` woła się po każdej zmianie. */
  constructor(u, zapisz = () => {}, { skille = () => Object.keys(GOTOWE) } = {}) {
    this.u = u; this.zapisz = zapisz; this.skille = skille;     // `skille`: które skille są teraz w aplikacji
    const stare = u.agenci && typeof u.agenci === 'object' ? u.agenci : {}; u.agenci = {};
    // Plik ustawień mógł ktoś zmienić ręcznie, więc przechodzi przez to samo sito co okno.
    for (const [k, a] of Object.entries(stare)) if (a && typeof a === 'object' && (ROLE[k] || (/^w-[a-z0-9]{1,16}$/.test(k) && a.nazwa && a.opis))) u.agenci[k] = { ...this.bezPustych(k, oczysc(a, !ROLE[k])), ...(a.usuniety && !ROLE[k] && { usuniety: true }) };
    if (!(u.tryb in TRYBY)) u.tryb = 'zalecany';
  }
  zalecane(k) { const [model, wysilek] = TRYBY[this.u.tryb]?.[ROLE[k] ? k : 'wlasny'] ?? [ROLE[k]?.model ?? WLASNY.model, ROLE[k]?.effort ?? WLASNY.effort]; return { model, wysilek, umiejetnosci: (ROLE[k] ?? WLASNY).umiejetnosci, ...(WYGLAD_ROLI[k] ?? { kolor: 'fiolet', glowa: 'kapsula' }) }; }
  bezPustych(k, a) { const z = this.zalecane(k); return Object.fromEntries(Object.entries(a).filter(([p, v]) => v !== null && v !== undefined && (!ROLE[k] || !takieSame(v, z[p])))); }

  /** Pełne role dla silnika, w kolejności pracy. Tester jest zawsze ostatni. Usunięci zostają, bo starsze projekty wciąż ich mają. */
  role() {
    const sa = this.skille(), rola = k => { const a = this.u.agenci[k] ?? {}, z = this.zalecane(k), baza = ROLE[k] ?? { ...WLASNY, prompt: polecenie(WLASNY, WLASNY.instrukcja(a.nazwa, a.opis)) }; return { ...baza, nazwa: a.nazwa ?? baza.nazwa, wlasnaNazwa: a.nazwa, model: a.model ?? z.model, effort: a.wysilek ?? z.wysilek, wskazowki: a.wskazowki, umiejetnosci: sa.filter(x => (a.umiejetnosci ?? z.umiejetnosci).includes(x)), wlasny: !ROLE[k], opis: a.opis, zawsze: a.zawsze === true, usuniety: a.usuniety === true }; };
    const { tester: _, ...przed } = ROLE;
    return Object.fromEntries([...Object.keys(przed), ...Object.keys(this.u.agenci).filter(k => !ROLE[k]), 'tester'].map(k => [k, rola(k)]));
  }
  /** To samo dla okna, bez poleceń. */
  dlaOkna() {
    return Object.fromEntries(Object.entries(this.role()).map(([k, r]) => { const a = this.u.agenci[k] ?? {}, z = this.zalecane(k);
      return [k, { nazwa: a.nazwa ?? null, opis: a.opis ?? null, kolor: a.kolor ?? z.kolor, glowa: a.glowa ?? z.glowa, model: r.model, wysilek: r.effort, wskazowki: a.wskazowki ?? '', umiejetnosci: r.umiejetnosci, wlasny: r.wlasny, zawsze: r.zawsze, usuniety: r.usuniety, dodatkowa: !!r.dodatkowa, przygotowuje: !!r.przygotowuje, siec: r.narzedzia.includes('WebFetch'), zmieniony: !r.wlasny && Object.keys(a).length > 0 }]; }));
  }
  zmien(k, zmiana) {
    const jest = this.u.agenci[k]; if (!ROLE[k] && (!jest || jest.usuniety)) return false;
    const c = oczysc(zmiana ?? {}, !ROLE[k]); if (!ROLE[k]) for (const p of ['nazwa', 'opis']) if (p in c && !c[p]) delete c[p];     // własny agent musi mieć nazwę i zajęcie
    const n = this.bezPustych(k, { ...jest, ...c }); if (Object.keys(n).length) this.u.agenci[k] = n; else delete this.u.agenci[k];
    this.zapisz(); return true;
  }
  dodaj(dane) {
    const a = oczysc(dane ?? {}, true); if (!a.nazwa || !a.opis || Object.entries(this.u.agenci).filter(([k, x]) => !ROLE[k] && !x.usuniety).length >= MAKS_WLASNYCH) return null;
    let k; do k = `w-${Math.random().toString(36).slice(2, 8)}`; while (this.u.agenci[k]);
    this.u.agenci[k] = this.bezPustych(k, a); this.zapisz(); return k;
  }
  /** Własny agent znika z list, ale projekty, które go mają, dalej wiedzą, kto to jest. */
  usun(k) { const a = this.u.agenci[k]; if (!a || ROLE[k]) return false; a.usuniety = true; this.zapisz(); return true; }
  cofnij(k) { const a = this.u.agenci[k]; if (!a?.usuniety) return false; delete a.usuniety; this.zapisz(); return true; }
  przywroc(k) { if (!ROLE[k]) return false; delete this.u.agenci[k]; this.zapisz(); return true; }
  /** Tryb ustawia model i wysiłek całemu zespołowi, także tym, których wcześniej zmieniono ręcznie. */
  tryb(t) { if (!(t in TRYBY)) return false; this.u.tryb = t; for (const [k, a] of Object.entries(this.u.agenci)) { delete a.model; delete a.wysilek; if (!Object.keys(a).length) delete this.u.agenci[k]; } this.zapisz(); return true; }
}
