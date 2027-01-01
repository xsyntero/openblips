// Stan okna i rozmowa z głównym procesem. Komponenty tylko czytają stan i wywołują akcje.
import { useSyncExternalStore } from 'react';
import { MotionGlobalConfig } from 'motion/react';
import { T, ustawJezyk, ustawImiona, ustawZegar } from './text.js';
import { KOLORY } from '../src/appearance.mjs';
import { nazwaModelu } from '../src/model-names.mjs';
import { przygotuj } from './photos.js';
import { poKolei } from './order.js';
const api = window.zespol, sluchacze = new Set(), szkice = new Map(), usuwane = new Set();
/** Panel po prawej pamięta, czy był otwarty, którą zakładkę pokazywał i jak był szeroki. */
const PANEL = (() => { try { const d = JSON.parse(localStorage.getItem('panel')) ?? {}; return { panel: d.panel === true, karta: ['podglad', 'postep', 'pliki'].includes(d.karta) ? d.karta : 'postep', szerPanelu: Number.isFinite(d.szerPanelu) ? d.szerPanelu : 440 }; } catch { return { panel: false, karta: 'postep', szerPanelu: 440 }; } })();
let s = { gotowe: false, role: {}, agenci: {}, agenciP: {}, modele: [], skille: [], jezyk: null, wersja: '', folder: '', ustawienia: {}, dzial: null, agent: null, zakres: 'wszedzie', wstep: false, claude: { ok: true }, sprawdza: false, projekty: {}, aktywny: null, wpisy: [], stan: null, mysli: null, nieczytane: {}, archiwum: [], archiwumOtwarte: false, toast: null, rutynyProjektu: null, spoznione: [], podglad: null, czat: null, ...PANEL, edytowany: null, swieze: null, nowaWersja: null, akt: null, aktNa: null, aktSkad: null, aktPozniej: false, zaktualizowano: null, zdjecia: [] };
const ustaw = z => { s = { ...s, ...(typeof z === 'function' ? z(s) : z) }; sluchacze.forEach(f => f()); };
const sub = f => { sluchacze.add(f); return () => sluchacze.delete(f); };
export const uzyj = f => useSyncExternalStore(sub, () => f(s));
export { ustaw };
/** Czy zasłona aktualizacji leży teraz na oknie (dla skrótów klawiszowych). */
export const uzyjAkt = () => s.akt === 'trwa' || s.akt === 'gotowe';
const pole = () => document.getElementById('pole');
export const fokus = () => requestAnimationFrame(() => pole()?.focus());

/** Zmiany agentów wybrane, zanim powstał projekt. Zostają, gdy użytkownik zajrzy po drodze do innego projektu. */
let zmianyNowego = {};
const NOWY = () => ({ zmiany: zmianyNowego, faza: 'wolne', nazwa: null, sklad: ['planista'], agenci: { planista: { stan: 'czeka', teraz: ['czeka'] } }, ma: null, zrobione: [] });
const bez = (o, k) => { const { [k]: _, ...r } = o; return r; };
/** Zapamiętuje niewysłany tekst i zdjęcia starego projektu i wstawia te z nowego. */
function przelacz(id, reszta) {
  const szkic = szkice.get(id); if (pole()) { szkice.set(s.aktywny, { tekst: pole().value, zdjecia: s.zdjecia }); pole().value = szkic?.tekst ?? ''; }
  ustaw({ aktywny: id, zdjecia: szkic?.zdjecia ?? [], podglad: null, czat: null, mysli: null, swieze: null, ...reszta }); fokus();
}
let proba = 0;
export async function otworz(id) {
  const ta = ++proba, r = await api.otworz(id); if (!r || ta !== proba) return;
  przelacz(id, { wpisy: r.wpisy, stan: r.stan, mysli: r.mysli, ...widok(r.agenci), nieczytane: bez(s.nieczytane, id) });
}
export function nowy() { proba++; przelacz(null, { wpisy: [], stan: NOWY(), ...widok(s.agenci) }); odswiezAgentowProjektu(); }
let tworzy = false;
export async function napisz(t, cel) {
  const zdjecia = cel ? [] : s.zdjecia, d = { zdjecia: zdjecia.filter(z => z.mini).map(({ nazwa, dane, szer, wys, mini }) => ({ nazwa, dane, szer, wys, mini })), pliki: zdjecia.filter(z => !z.mini).map(({ nazwa, dane }) => ({ nazwa, dane })), cel, czat: s.czat };
  if (s.aktywny) { if (!cel) ustaw({ zdjecia: [] }); return void api.napisz(s.aktywny, t, d); }
  if (tworzy) return; tworzy = true; ustaw({ zdjecia: [] });
  try { const id = await api.utworz(t, zmianyNowego); zmianyNowego = {}; await otworz(id); szkice.delete(null); api.napisz(id, t, d); } catch { if (pole()) pole().value = t; ustaw({ zdjecia }); } finally { tworzy = false; }
}
/** Zdjęcia i pliki do następnej wiadomości. Pliki, których nie da się otworzyć, zgłasza po nazwie. */
export async function dodajZdjecia(pliki) {
  const gdzie = s.aktywny; let zly = null;
  for (const p of pliki) {
    if (s.aktywny !== gdzie) return; if (s.zdjecia.length >= 8) { powiadom(T.zaDuzo); break; }
    try { const z = await przygotuj(p); if (s.aktywny === gdzie) ustaw({ zdjecia: [...s.zdjecia, z] }); } catch { zly ??= p.name; }
  }
  if (zly !== null) powiadom(T.zlyPlik(zly)); fokus();
}
export const usunZdjecie = id => { ustaw({ zdjecia: s.zdjecia.filter(z => z.id !== id) }); fokus(); };
/** Rozmowa z jednym agentem albo, dla null, rozmowa całego zespołu. */
export const otworzCzat = k => { ustaw({ czat: k }); fokus(); };
export function ustawPanel(z) { ustaw(z); try { localStorage.setItem('panel', JSON.stringify({ panel: s.panel, karta: s.karta, szerPanelu: s.szerPanelu })); } catch {} }
export const pokazKarte = karta => ustawPanel({ panel: true, karta });
export const plikiProjektu = () => api.plikiProjektu(s.aktywny), pokazPlik = p => api.pokazPlik(s.aktywny, p), adresPodgladu = () => api.podglad(s.aktywny);
export const wskaz = () => api.wskaz(s.aktywny), nieWskazuj = () => api.nieWskazuj(s.aktywny);
export async function wrocDoWersji(nr) { const r = await api.wersja(s.aktywny, nr); if (!r.ok) powiadom(T.wersjaZajeta); }
export async function zip(id) { const r = await api.zip(id ?? s.aktywny); if (r !== null) powiadom(r ? T.zipGotowy : T.zipBlad); }
/* ── ustawienia i agenci. Główny proces oddaje to, co naprawdę zapisał ── */
export async function zmienUstawienie(k, v) { ustaw({ ustawienia: { ...s.ustawienia, [k]: v } }); const w = await api.ustaw(k, v); ustaw({ ustawienia: { ...s.ustawienia, [k]: w } }); if (k === 'animacje') ruch(); if (k === 'zegar') ustawZegar(w); }
const TEST = new URLSearchParams(location.search).has('spokoj');
/** Bez animacji: w testach zawsze, u użytkownika według ustawienia. */
function ruch() { const bez = TEST || s.ustawienia.animacje === false; MotionGlobalConfig.skipAnimations = bez; document.documentElement.classList.toggle('spokoj', bez); }
const NIEZNANY = { get nazwa() { return T.dawnyAgent; }, get komu() { return T.dawnemuAgentowi; }, opis: '', umie: [], kolor: 'piasek', glowa: 'kapsula', wlasny: true, usuniety: true, model: '' };
/** Łączy słownik ze zmianami użytkownika. Kolory trafiają do arkusza jako klasy .ag-…, a projekt z nieznanym agentem i tak się rysuje. */
function zlozRole(agenci, modele = s.modele ?? []) {
  const role = Object.fromEntries(Object.entries(agenci).map(([k, a]) => { const t = T.role[k] ?? { umie: [] }; return [k, { ...t, ...a, nazwa: a.nazwa ?? t.nazwa, komu: a.nazwa ? null : t.komu, opis: a.opis ?? t.opis, modelId: a.model, model: nazwaModelu(a.model, modele) }]; }));
  let arkusz = document.getElementById('kolory'); if (!arkusz) { arkusz = document.createElement('style'); arkusz.id = 'kolory'; document.head.append(arkusz); }
  arkusz.textContent = Object.entries(role).map(([k, r]) => { const [a, jasny, ciemny] = KOLORY[r.kolor]; return `.ag-${k}{--a:${a};--at:light-dark(${jasny},${ciemny})}`; }).join('');
  ustawImiona(Object.fromEntries(Object.entries(role).map(([k, r]) => [k, { nazwa: r.nazwa, komu: r.komu }])));
  return new Proxy(role, { get: (o, k) => (typeof k === 'string' && !(k in o) ? NIEZNANY : o[k]) });
}
/** Agenci tak, jak pracują w otwartym projekcie: wzór z ustawień i zmiany zrobione tylko tu. */
const widok = agenciP => ({ agenciP, role: zlozRole(agenciP) });
/** Ustawienia to wzór dla wszystkich. Projekt ze swoimi zmianami musi się do nowego wzoru dopasować. */
async function odswiezAgentowProjektu() {
  if (!Object.keys(s.stan?.zmiany ?? {}).length) return; const gdzie = s.aktywny, a = await api.agenciProjektu(gdzie, zmianyNowego); if (a && s.aktywny === gdzie) ustaw(widok(a));
}
const przyjmijAgentow = agenci => { ustaw({ agenci, ...(!Object.keys(s.stan?.zmiany ?? {}).length ? widok(agenci) : {}) }); return odswiezAgentowProjektu(); };
/** Zmienia agenta albo cały zespół („*”) tylko w otwartym projekcie. Przed pierwszą wiadomością zmiana czeka w oknie. */
export async function zmienWProjekcie(k, z) {
  const id = s.aktywny; if (id) { const a = await api.zmienWProjekcie(id, k, z); if (a && s.aktywny === id) ustaw(widok(a)); return; }
  const n = { ...zmianyNowego }; if (z === null) delete n[k]; else n[k] = Object.fromEntries(Object.entries({ ...n[k], ...z }).filter(([, v]) => v !== null)); if (n[k] && !Object.keys(n[k]).length) delete n[k];
  zmianyNowego = n; ustaw({ stan: { ...s.stan, zmiany: n } }); const a = await api.agenciProjektu(null, n); if (a && s.aktywny === null) ustaw(widok(a));
}
/** Jeden model dla wszystkich agentów, we wszystkich projektach. Null: według trybu pracy. */
export async function zmienModelZespolu(m) { const r = await api.modelZespolu(m); ustaw({ ustawienia: { ...s.ustawienia, modelZespolu: r.modelZespolu } }); przyjmijAgentow(r.agenci); }
export const instrukcjaAgenta = (k, wProjekcie) => api.instrukcja(k, wProjekcie ? s.aktywny : null), trescSkilla = id => api.trescSkilla(id);
/** Kopiuje skill z folderu użytkownika i włącza go agentowi, z którego ekranu przyszedł. */
export async function dodajSkill(k) { const r = await api.dodajSkill(k); if (!r) return; ustaw({ skille: r.skille }); await przyjmijAgentow(r.agenci); powiadom(r.id ? T.skillDodany : T.skillBlad[r.powod] ?? T.skillBlad.blad); }
export async function usunSkill({ id, nazwa }) { const r = await api.usunSkill(id); ustaw({ skille: r.skille }); await przyjmijAgentow(r.agenci); powiadom(T.skillUsuniety(nazwa)); }
export async function zapiszKopie() { const r = await api.zapiszKopie(); if (r !== null) powiadom(r ? T.kopiaZapisana : T.kopiaBlad); }
export async function wczytajKopie() {
  const r = await api.wczytajKopie(); if (r === null) return; if (!r) return powiadom(T.kopiaZla);
  ustaw({ ustawienia: r.ustawienia, skille: r.skille }); ruch(); ustawZegar(r.ustawienia.zegar); przyjmijJezyk(r.jezyk, { agenci: r.agenci }); odswiezAgentowProjektu(); powiadom(T.kopiaWczytana);
}
export async function zapiszRozmowe(id) { const r = await api.zapiszRozmowe(id); if (r !== null) powiadom(r ? T.rozmowaZapisana : T.rozmowaBlad); }
export const zmienAgenta = async (k, z) => przyjmijAgentow(await api.zmienAgenta(k, z));
/** Agent ułożony do jednego projektu zostaje w zespole na stałe. */
export async function zachowajAgenta(d) { const r = await api.dodajAgenta(d); await przyjmijAgentow(r.agenci); if (r.k) powiadom(T.zachowanoAgenta(d.nazwa)); }
export async function dodajAgenta(d) { const r = await api.dodajAgenta(d); przyjmijAgentow(r.agenci); if (r.k) ustaw({ agent: null }); return r.k; }
/** Notatka znika z pamięci agenta. „Cofnij” zapisuje ją z powrotem. */
export async function zapomnij(k, n) { przyjmijAgentow(await api.zapomnij(k, n.id)); powiadom(T.zapomniane, async () => { ustaw({ toast: null }); przyjmijAgentow(await api.zapamietaj(k, n)); }); }
export async function usunAgenta(k) { const n = s.role[k].nazwa; ustaw({ agent: null }); przyjmijAgentow(await api.usunAgenta(k)); powiadom(T.agentUsuniety(n), async () => { ustaw({ toast: null }); przyjmijAgentow(await api.cofnijAgenta(k)); }); }
/** Zalecane ustawienia z możliwością cofnięcia, bo wskazówki mogły być długo pisane. */
export async function przywrocAgenta(k) { const { nazwa, kolor, glowa, model, wysilek, wskazowki, umiejetnosci, siec, polecenia } = s.agenci[k], i = await api.instrukcja(k), sieci = s.ustawienia.internet !== false; przyjmijAgentow(await api.przywrocAgenta(k)); powiadom(T.przywroconoAgenta(s.role[k].nazwa), async () => { ustaw({ toast: null }); await zmienAgenta(k, { nazwa, kolor, glowa, model, wysilek, wskazowki, umiejetnosci, polecenia, instrukcja: i.zmieniona ? i.tresc : null, ...(sieci && { siec }) }); }); }
export async function zmienTryb(t) { ustaw({ ustawienia: { ...s.ustawienia, tryb: t } }); const r = await api.tryb(t); przyjmijAgentow(r.agenci); ustaw({ ustawienia: { ...s.ustawienia, tryb: r.tryb, modelZespolu: r.modelZespolu } }); }
export const zmienSklad = lista => api.sklad(s.aktywny, lista);
/** `zakres`: czy ekran agenta zmienia go wszędzie, czy tylko w otwartym projekcie. */
export const otworzUstawienia = (dzial = 'ogolne', agent = null, zakres = 'wszedzie') => ustaw({ dzial, agent, zakres }), zamknijUstawienia = () => { ustaw({ dzial: null, agent: null, zakres: 'wszedzie' }); fokus(); };
export const sprawdzAktualizacje = () => api.sprawdzAktualizacje(), folderProjektow = () => api.folderProjektow(), strona = n => api.strona(n), zainstalujClaude = () => api.zainstalujClaude();
/** Pyta Claude Code, czy jest i czy ktoś jest zalogowany. */
export async function sprawdzClaude() { if (s.sprawdza) return s.claude.ok; ustaw({ sprawdza: true }); try { ustaw({ claude: await api.claude() }); } finally { ustaw({ sprawdza: false }); } return s.claude.ok; }
export function koniecWstepu() { ustaw({ wstep: false }); if (!s.ustawienia.powitane) zmienUstawienie('powitane', true); fokus(); }
export const odpowiedz = (w, o) => api.odpowiedz(s.aktywny, w, o);
export const stopWznow = () => (s.stan.faza === 'praca' ? api.stop(s.aktywny) : api.wznow(s.aktywny));
export function nazwij(id, n) { ustaw({ edytowany: null }); n = n.trim(); if (n && n !== s.projekty[id]?.nazwa) { ustaw({ projekty: { ...s.projekty, [id]: { ...s.projekty[id], nazwa: n } } }); api.nazwij(id, n); } }
export const pliki = id => api.folder(id ?? s.aktywny), wPrzegladarce = () => api.wPrzegladarce(s.aktywny), zaloguj = () => api.zaloguj();
/* ── aktualizacja. akt: null, 'czeka' (aż zespół skończy), 'trwa', 'gotowe'; w oknie zastępczym też 'dlugo' i 'recznie' ── */
const pracuje = () => Object.values(s.projekty).some(p => p.faza === 'praca');
export const narysowane = () => api.narysowane(), otworzAplikacje = () => api.otworzAplikacje(), nieCzekaj = () => ustaw({ akt: null });
export async function zaktualizuj(skad = null) {
  if (s.akt === 'trwa' || !s.nowaWersja) return; if (pracuje()) return ustaw({ akt: 'czeka', aktSkad: null, aktPozniej: false });
  if (pole()) szkice.set(s.aktywny, { tekst: pole().value, zdjecia: s.zdjecia });
  ustaw({ akt: 'trwa', aktNa: s.nowaWersja, aktSkad: skad, aktPozniej: false });
  const lista = [...szkice].filter(([, d]) => d.tekst || d.zdjecia?.length).map(([id, d]) => ({ id, tekst: d.tekst, zdjecia: d.zdjecia ?? [] }));
  await new Promise(r => setTimeout(r, TEST ? 0 : 1000));     // chwila, żeby zasłona zdążyła się rozlać
  const w = await api.aktualizuj({ aktywny: s.aktywny, szkice: lista }).catch(() => 'blad');
  if (w === 'praca') ustaw({ akt: 'czeka' }); else if (w !== 'trwa') { ustaw({ akt: null }); powiadom(T.akt.blad); }
}
export const pokazaneGotowe = () => { ustaw({ akt: null, dzial: null, zaktualizowano: s.aktNa }); fokus(); };
/** Okno zastępcze: tylko animacja, bez projektów. */
export async function startMostu() { const d = await api.most(); s = { ...s, ustawienia: d.ustawienia }; ruch(); przyjmijJezyk(d.jezyk, { modele: d.modele, agenci: d.agenci }); ustaw({ gotowe: true, akt: 'trwa', aktNa: d.na }); }
let zegar;
export function powiadom(tekst, cofnij) { clearTimeout(zegar); ustaw({ toast: { tekst, cofnij } }); zegar = setTimeout(() => ustaw({ toast: null }), 15000); }
export async function podglad() { const adres = await api.podglad(s.aktywny); if (adres) ustaw({ podglad: adres }); else powiadom(T.brakPlikow); }
/** Kopia folderu użytkownika jako nowy projekt. */
export async function otworzIstniejacy() { const r = await api.otworzFolder(); if (!r) return; if (!r.id) return powiadom(T.folderNie[r.powod] ?? T.folderNie.blad); ustaw({ toast: null }); await otworz(r.id); }
export const ustawRutyne = (id, r) => api.ustawRutyne(id, r);
export async function usunRutyne(id, r) { await api.usunRutyne(id, r.id); powiadom(T.rutynaUsunieta, async () => { ustaw({ toast: null }); await api.ustawRutyne(id, { ...r, id: undefined }); }); }
export async function uruchomRutyne({ projekt, id, termin }) { await api.uruchomRutyne(projekt, id, termin); if (projekt !== s.aktywny) await otworz(projekt); }
export const pominRutyne = ({ projekt, id, termin }) => api.pominRutyne(projekt, id, termin);
/** Przypięty projekt jest zawsze na górze listy. */
export function przypnij(id) { const p = s.projekty[id]; if (!p) return; ustaw({ projekty: { ...s.projekty, [id]: { ...p, przypiety: !p.przypiety } } }); api.przypnij(id, !p.przypiety); }
/** Projekty, w których rozmowie jest szukane słowo: id → kawałek tej rozmowy. */
export const szukajWRozmowach = q => api.szukaj(q);
export async function usun(id) {
  const p = s.projekty[id]; if (!p) return; const byl = id === s.aktywny;
  usuwane.add(id); ustaw({ projekty: bez(s.projekty, id), nieczytane: bez(s.nieczytane, id) });
  if (byl) { const n = poKolei(s.projekty)[0]; if (n) await otworz(n.id); else nowy(); }
  const r = await api.usun(id); usuwane.delete(id);
  if (!r.ok) { ustaw({ projekty: { ...s.projekty, [id]: { ...p, faza: p.faza === 'praca' ? 'stop' : p.faza, pyta: false } } }); return powiadom(r.powod === 'zajete' ? T.plikiZajete : T.nieUsunieto); }
  szkice.delete(id); powiadom(T.wArchiwum(p.nazwa), () => przywroc(r.archiwum)); odswiezArchiwum();
}
export async function przywroc(nazwa) {
  ustaw({ toast: null, archiwumOtwarte: false }); const w = await api.cofnij(nazwa); odswiezArchiwum();
  if (!w) return powiadom(T.nieCofnieto);
  ustaw({ projekty: { ...s.projekty, [w.id]: w } }); await otworz(w.id);
}
const odswiezArchiwum = async () => ustaw({ archiwum: await api.archiwum() });

api.sluchaj((typ, d, id) => {
  if (usuwane.has(id)) return;
  if (typ === 'projekt') {
    const byl = s.projekty[id], nowe = id !== s.aktywny && ((d.pyta && !byl?.pyta) || (d.faza !== 'praca' && byl?.faza === 'praca'));
    ustaw({ projekty: { ...s.projekty, [id]: d }, ...(nowe && { nieczytane: { ...s.nieczytane, [id]: true } }) });
    if (s.akt === 'czeka' && !pracuje()) setTimeout(() => { if (s.akt === 'czeka' && !pracuje()) { ustaw({ akt: null }); zaktualizuj(); } }, TEST ? 0 : 2500); return;
  }
  if (typ === 'spoznione') return ustaw({ spoznione: d });
  if (typ === 'aktualizacja') return ustaw({ nowaWersja: d, aktPozniej: d === s.nowaWersja && s.aktPozniej });
  if (typ === 'most') return ustaw({ akt: d });
  if (typ === 'modele') return ustaw({ modele: d, role: zlozRole(s.agenciP, d) });
  if (typ === 'agenci') return void przyjmijAgentow(d);
  if (typ === 'limit') return ustaw({ ustawienia: { ...s.ustawienia, limit: d } });
  if (typ === 'pokaz') { if (s.dzial) zamknijUstawienia(); return void (id !== s.aktywny && otworz(id)); }
  if (id !== s.aktywny) return;
  if (typ === 'agenciProjektu') return ustaw(widok(d));
  if (typ === 'wpis') { const i = s.wpisy.findIndex(x => x.id === d.id); ustaw({ wpisy: i < 0 ? [...s.wpisy, d] : s.wpisy.with(i, d), swieze: d.id }); }
  else if (typ === 'stan') ustaw({ stan: d }); else if (typ === 'mysli') ustaw({ mysli: d });
});
function przyjmijJezyk(jezyk, z = {}) { ustawJezyk(jezyk); const agenci = z.agenci ?? s.agenci, agenciP = z.agenci ?? s.agenciP; ustaw({ ...z, jezyk, agenci, agenciP, role: zlozRole(agenciP, z.modele) }); }
/** Zmiana języka rysuje okno od nowa, więc niewysłany tekst trzeba przenieść. */
export async function zmienJezyk(wybor) { const t = pole()?.value, j = await api.jezyk(wybor); przyjmijJezyk(j); requestAnimationFrame(() => { if (pole() && t) pole().value = t; }); }
export async function start() {
  const [r, spoznione] = await Promise.all([api.start(), api.spoznione()]), projekty = Object.fromEntries(r.projekty.map(p => [p.id, p]));
  s = { ...s, ustawienia: r.ustawienia, skille: r.skille }; ruch(); ustawZegar(r.ustawienia.zegar); przyjmijJezyk(r.jezyk, { modele: r.modele, agenci: r.agenci });
  ustaw({ gotowe: true, spoznione, nowaWersja: r.nowaWersja, folder: r.folder, wersja: r.wersja, claude: r.claude, wstep: !r.ustawienia.powitane && !r.projekty.length, projekty, ...(r.powrot?.swieze && r.powrot.udana && { akt: 'gotowe', aktNa: r.wersja }) });
  for (const d of r.powrot?.szkice ?? []) szkice.set(d.id, { tekst: d.tekst, zdjecia: d.zdjecia.map((z, i) => ({ ...z, id: `p${i}` })) });
  const p = r.powrot, ost = p?.swieze ? s.projekty[p.aktywny] ?? (p.z && p.aktywny === null ? null : poKolei(s.projekty)[0]) : poKolei(s.projekty)[0]; if (ost) await otworz(ost.id); else nowy(); odswiezArchiwum();
  // Szkic wraca do pola dopiero wtedy, gdy pole już jest na ekranie.
  if (p?.szkice?.length) setTimeout(() => { const d = szkice.get(s.aktywny); if (d && pole() && !pole().value) { pole().value = d.tekst; ustaw({ zdjecia: d.zdjecia }); } }, 50);
  if (p?.swieze && !p.udana) { narysowane(); powiadom(T.akt.nieWyszla); }
}
