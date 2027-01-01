// Agenci po zmianach użytkownika: gotowe role z zestawy.mjs, poprawki do nich i agenci dodani własnoręcznie.
// W ustawieniach zapisujemy tylko to, co różni się od zaleceń, więc nowa wersja aplikacji może zalecenia ulepszyć.
// Kolejność, od najważniejszego: zmiana agenta w projekcie, zmiana całego zespołu w projekcie („*”), ustawienia agenta, model dla całego zespołu, tryb pracy.
import { ROLE, WLASNY, DOBRANY, polecenie } from './zestawy.mjs';
import { KOLORY, GLOWY, WYGLAD_ROLI, WYSILKI } from './wyglad.mjs';
import { GOTOWE } from './umiejetnosci.mjs';
import { poprawny } from './modele.mjs';

/** Ile limitu może zużywać zespół: rola → [model, wysiłek]. „zalecany" bierze wartości z zestawy.mjs. */
export const TRYBY = {
  oszczedny: { planista: ['sonnet', 'low'], budowniczy: ['sonnet', 'medium'], programista: ['sonnet', 'medium'], narzedziowiec: ['sonnet', 'medium'], grafik: ['sonnet', 'low'], tester: ['sonnet', 'low'], badacz: ['sonnet', 'low'], analityk: ['sonnet', 'medium'], dzwiekowiec: ['sonnet', 'low'], redaktor: ['sonnet', 'low'], tlumacz: ['sonnet', 'low'], wlasny: ['sonnet', 'low'] },
  zalecany: null,
  dokladny: { planista: ['opus', 'medium'], budowniczy: ['opus', 'high'], programista: ['opus', 'high'], narzedziowiec: ['opus', 'high'], grafik: ['opus', 'high'], tester: ['opus', 'medium'], badacz: ['opus', 'medium'], analityk: ['opus', 'high'], dzwiekowiec: ['opus', 'high'], redaktor: ['opus', 'medium'], tlumacz: ['opus', 'high'], wlasny: ['opus', 'high'] },
};
export const MAKS_WLASNYCH = 6, MAKS_NOTATEK = 40;
const SIEC = ['WebSearch', 'WebFetch'], POLECENIA = ['PowerShell'];
const linia = (t, ile) => String(t ?? '').replace(/[\s\x00-\x1f]+/g, ' ').trim().slice(0, ile), akapit = (t, ile) => String(t ?? '').replace(/\r/g, '').replace(/[\x00-\x09\x0b-\x1f]/g, ' ').trim().slice(0, ile);

/** Zostawia tylko znane pola z dozwolonymi wartościami. Pusta wartość albo null oznacza „jak w zaleceniach". */
function oczysc(z, wlasny) {
  const w = {}, z_listy = (pole, lista) => { if (pole in z) w[pole] = lista.includes(z[pole]) ? z[pole] : null; }, tak_nie = pole => { if (pole in z) w[pole] = typeof z[pole] === 'boolean' ? z[pole] : null; };
  if ('nazwa' in z) w.nazwa = linia(z.nazwa, 24) || null;
  if ('wskazowki' in z) w.wskazowki = akapit(z.wskazowki, 2000) || null;
  if ('instrukcja' in z) w.instrukcja = akapit(z.instrukcja, 8000) || null;
  if ('model' in z) w.model = poprawny(z.model) ? z.model : null;
  z_listy('kolor', Object.keys(KOLORY)); z_listy('glowa', GLOWY); z_listy('wysilek', WYSILKI); tak_nie('siec'); tak_nie('polecenia');
  if ('umiejetnosci' in z) w.umiejetnosci = Array.isArray(z.umiejetnosci) ? [...new Set(z.umiejetnosci.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 60) : null;
  if (wlasny) { if ('opis' in z) w.opis = akapit(z.opis, 4000) || null; if ('zawsze' in z) w.zawsze = z.zawsze === true; }
  return w;
}
const nowyNumer = () => `n${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`;
const takieSame = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every(x => b.includes(x)) : a === b);
const niepuste = a => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== null && v !== undefined));
/** Agent dobrany tylko do jednego projektu. Nie ma go w ustawieniach. */
export const TYLKO_TU = /^p-[a-z0-9]{1,16}$/;

export class Agenci {
  /** `u` to obiekt ustawień: czytamy i zmieniamy `u.agenci`, `u.tryb`, `u.modelZespolu` i `u.pamiec`. `zapisz` woła się po każdej zmianie. `skille` i `modele` mówią, co jest teraz dostępne (null: jeszcze nie wiadomo). */
  constructor(u, zapisz = () => {}, { skille = () => Object.keys(GOTOWE), modele = () => null } = {}) {
    Object.assign(this, { u, zapisz, skille, modele });
    const stare = u.agenci && typeof u.agenci === 'object' ? u.agenci : {}; u.agenci = {};
    if (!(u.tryb in TRYBY)) u.tryb = 'zalecany'; if (!poprawny(u.modelZespolu)) u.modelZespolu = null;
    // Plik ustawień mógł ktoś zmienić ręcznie, więc przechodzi przez to samo sito co okno.
    for (const [k, a] of Object.entries(stare)) if (a && typeof a === 'object' && (ROLE[k] || (/^w-[a-z0-9]{1,16}$/.test(k) && a.nazwa && a.opis))) { const n = { ...this.bezPustych(k, oczysc(a, !ROLE[k])), ...(a.usuniety && !ROLE[k] && { usuniety: true }) }; if (Object.keys(n).length) u.agenci[k] = n; }
    const pamiec = u.pamiec && typeof u.pamiec === 'object' ? u.pamiec : {}; u.pamiec = {};
    for (const [k, l] of Object.entries(pamiec)) if ((ROLE[k] || u.agenci[k]) && Array.isArray(l)) { const d = l.filter(x => x && typeof x === 'object' && linia(x.tekst, 300)).slice(-MAKS_NOTATEK).map(x => ({ id: /^n[a-z0-9]{4,12}$/.test(x.id) ? x.id : nowyNumer(), tekst: linia(x.tekst, 300), skad: linia(x.skad, 60), czas: Number(x.czas) || 0 })); if (d.length) u.pamiec[k] = d; }
  }
  /** Zapisuje na stałe coś, co użytkownik ustalił. `zamiast` to numer notatki, którą nowa zastępuje. Zwraca notatkę albo null. */
  zapamietaj(k, tekst, skad = '', zamiast = null) {
    const t = linia(tekst, 300); if (!t || !(ROLE[k] || (this.u.agenci[k] && !this.u.agenci[k].usuniety))) return null;
    const l = (this.u.pamiec[k] ?? []).filter(x => x.id !== zamiast), jest = l.find(x => x.tekst.toLowerCase() === t.toLowerCase()); if (jest) { this.u.pamiec[k] = l; this.zapisz(); return jest; }
    const n = { id: nowyNumer(), tekst: t, skad: linia(skad, 60), czas: Date.now() }; this.u.pamiec[k] = [...l, n].slice(-MAKS_NOTATEK); this.zapisz(); return n;
  }
  zapomnij(k, id) { const l = this.u.pamiec[k]; if (!l?.some(x => x.id === id)) return false; const n = l.filter(x => x.id !== id); if (n.length) this.u.pamiec[k] = n; else delete this.u.pamiec[k]; this.zapisz(); return true; }
  /** Model z listy konta. Gdy konto go już nie ma, wraca null, czyli „weź następny”. */
  jest(id) { const l = this.modele(); return id && (!l || l.includes(id)) ? id : null; }
  zalecane(k) { const baza = ROLE[k] ?? (TYLKO_TU.test(k) ? DOBRANY : WLASNY), [model, wysilek] = TRYBY[this.u.tryb]?.[ROLE[k] ? k : 'wlasny'] ?? [baza.model, baza.effort]; return { model: this.jest(this.u.modelZespolu) ?? model, wysilek, umiejetnosci: baza.umiejetnosci, instrukcja: ROLE[k]?.instrukcja, siec: baza.narzedzia.includes(SIEC[0]), polecenia: baza.narzedzia.includes(POLECENIA[0]), ...(WYGLAD_ROLI[k] ?? { kolor: 'fiolet', glowa: 'kapsula' }) }; }
  bezPustych(k, a) { const z = this.zalecane(k); return Object.fromEntries(Object.entries(niepuste(a)).filter(([p, v]) => !ROLE[k] || !takieSame(v, z[p]))); }

  /** Zmiany zapisane w projekcie przechodzą przez to samo sito. Klucz „*” to model i wysiłek całego zespołu. */
  oczyscProjekt(zmiany) {
    const w = {}; for (const [k, a] of Object.entries(zmiany && typeof zmiany === 'object' ? zmiany : {})) {
      if (!a || typeof a !== 'object') continue; const tu = TYLKO_TU.test(k); if (k !== '*' && !tu && !ROLE[k] && !this.u.agenci[k]) continue;
      let c = niepuste(oczysc(a, !ROLE[k])); if (k === '*') c = niepuste({ model: c.model, wysilek: c.wysilek }); if (tu && (!c.nazwa || !c.opis)) continue; if (Object.keys(c).length) w[k] = c;
    } return w;
  }
  /** Pełne role dla silnika, w kolejności pracy. Tester jest zawsze ostatni. Usunięci zostają, bo starsze projekty wciąż ich mają. */
  role(zmiany = {}) {
    const sa = this.skille(), { model, wysilek } = zmiany['*'] ?? {}, rola = k => {
      const a = { ...this.u.agenci[k], ...(model && { model }), ...(wysilek && { wysilek }), ...zmiany[k] }, z = this.zalecane(k), g = ROLE[k], baza = g ?? (TYLKO_TU.test(k) ? DOBRANY : WLASNY);
      const moze = (pole, lista) => (k !== 'planista' && (a[pole] ?? z[pole]) ? lista : []), narzedzia = k === 'planista' ? baza.narzedzia : [...baza.narzedzia.filter(n => !SIEC.includes(n) && !POLECENIA.includes(n)), ...(this.u.internet === false ? [] : moze('siec', SIEC)), ...moze('polecenia', POLECENIA)];
      return { ...baza, prompt: polecenie(baza, a.instrukcja ?? (g ? g.instrukcja : WLASNY.instrukcja(a.nazwa, a.opis))), narzedzia, nazwa: a.nazwa ?? baza.nazwa, wlasnaNazwa: a.nazwa, model: this.jest(a.model) ?? z.model, effort: a.wysilek ?? z.wysilek, wskazowki: a.wskazowki, umiejetnosci: sa.filter(x => (a.umiejetnosci ?? z.umiejetnosci).includes(x)), wlasny: !g, opis: a.opis, zawsze: a.zawsze === true, usuniety: a.usuniety === true, tylkoTu: TYLKO_TU.test(k), notatki: this.u.pamiec[k] ?? [] };
    };
    // Agenci ułożeni do projektu budują go, więc idą zaraz po tych, którzy przygotowują materiały.
    const gotowi = Object.keys(ROLE).filter(k => k !== 'tester'), ile = gotowi.findIndex(k => k !== 'planista' && !ROLE[k].przygotowuje);
    return Object.fromEntries([...gotowi.slice(0, ile), ...Object.keys(zmiany).filter(k => TYLKO_TU.test(k)), ...gotowi.slice(ile), ...Object.keys(this.u.agenci).filter(k => !ROLE[k]), 'tester'].map(k => [k, rola(k)]));
  }
  /** To samo dla okna, bez poleceń. */
  dlaOkna(zmiany = {}) {
    return Object.fromEntries(Object.entries(this.role(zmiany)).map(([k, r]) => { const a = { ...this.u.agenci[k], ...zmiany[k] }, z = this.zalecane(k);
      return [k, { nazwa: a.nazwa ?? null, opis: a.opis ?? null, kolor: a.kolor ?? z.kolor, glowa: a.glowa ?? z.glowa, model: r.model, wysilek: r.effort, wskazowki: a.wskazowki ?? '', notatki: r.notatki, umiejetnosci: r.umiejetnosci, wlasny: r.wlasny, zawsze: r.zawsze, usuniety: r.usuniety, dodatkowa: !!r.dodatkowa, przygotowuje: !!r.przygotowuje, tylkoTu: r.tylkoTu, siec: r.narzedzia.includes(SIEC[0]), polecenia: r.narzedzia.includes(POLECENIA[0]), zmieniony: !r.wlasny && !!this.u.agenci[k], wlasne: Object.keys(this.u.agenci[k] ?? {}), wProjekcie: Object.keys(zmiany[k] ?? {}), zalecany: { model: z.model, umiejetnosci: this.skille().filter(x => z.umiejetnosci.includes(x)) } }]; }));
  }
  /** Instrukcja do pokazania i zmiany oraz zasady, których zmienić nie można. */
  instrukcja(k, zmiany = {}) { const r = this.role(zmiany)[k]; if (!r) return null; const a = { ...this.u.agenci[k], ...zmiany[k] }, zalecana = ROLE[k]?.instrukcja ?? WLASNY.instrukcja(a.nazwa, a.opis); return { tresc: a.instrukcja ?? zalecana, zalecana, zasady: (ROLE[k] ?? (TYLKO_TU.test(k) ? DOBRANY : WLASNY)).zasady.join('\n\n'), zmieniona: !!a.instrukcja }; }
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
  /** Zespół z kopii ustawień. Własni agenci, których w kopii nie ma, zostają. */
  wczytaj({ agenci, tryb, modelZespolu, pamiec = this.u.pamiec }) { const moi = Object.fromEntries(Object.entries(this.u.agenci).filter(([k]) => !ROLE[k])); Object.assign(this.u, { agenci: { ...moi, ...agenci }, tryb, modelZespolu, pamiec }); new Agenci(this.u, () => {}, this); this.zapisz(); }
  /** Tryb ustawia model i wysiłek całemu zespołowi, także tym, których wcześniej zmieniono ręcznie. */
  tryb(t) { if (!(t in TRYBY)) return false; this.u.tryb = t; this.u.modelZespolu = null; for (const [k, a] of Object.entries(this.u.agenci)) { delete a.model; delete a.wysilek; if (!Object.keys(a).length) delete this.u.agenci[k]; } this.zapisz(); return true; }
  /** Jeden model dla wszystkich, poza tymi, którzy mają ustawiony własny. Null wraca do trybu pracy. */
  model(id) { if (id !== null && !poprawny(id)) return false; this.u.modelZespolu = id; this.zapisz(); return true; }
}
