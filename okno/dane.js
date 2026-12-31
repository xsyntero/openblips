// Stan okna i rozmowa z głównym procesem. Komponenty tylko czytają stan i wywołują akcje.
import { useSyncExternalStore } from 'react';
import { T, ustawJezyk } from './teksty.js';
import { przygotuj } from './zdjecia.js';
const api = window.zespol, sluchacze = new Set(), szkice = new Map(), usuwane = new Set();
let s = { gotowe: false, role: {}, modele: {}, jezyk: null, wersja: '', ustawieniaOtwarte: false, przeszkoda: null, sprawdza: false, projekty: {}, aktywny: null, wpisy: [], stan: null, mysli: null, nieczytane: {}, archiwum: [], archiwumOtwarte: false, toast: null, podglad: null, watek: null, panel: true, edytowany: null, swieze: null, nowaWersja: null, zdjecia: [], powiadomienia: true };
const ustaw = z => { s = { ...s, ...(typeof z === 'function' ? z(s) : z) }; sluchacze.forEach(f => f()); };
const sub = f => { sluchacze.add(f); return () => sluchacze.delete(f); };
export const uzyj = f => useSyncExternalStore(sub, () => f(s));
export { ustaw };
const pole = () => document.getElementById('pole');
export const fokus = () => requestAnimationFrame(() => pole()?.focus());

const NOWY = () => ({ faza: 'wolne', nazwa: null, sklad: ['planista'], agenci: { planista: { stan: 'czeka', teraz: ['czeka'] } }, ma: null, zrobione: [] });
const bez = (o, k) => { const { [k]: _, ...r } = o; return r; };
/** Zapamiętuje niewysłany tekst i zdjęcia starego projektu i wstawia te z nowego. */
function przelacz(id, reszta) {
  const szkic = szkice.get(id); if (pole()) { szkice.set(s.aktywny, { tekst: pole().value, zdjecia: s.zdjecia }); pole().value = szkic?.tekst ?? ''; }
  ustaw({ aktywny: id, zdjecia: szkic?.zdjecia ?? [], podglad: null, watek: null, mysli: null, swieze: null, ...reszta }); fokus();
}
let proba = 0;
export async function otworz(id) {
  const ta = ++proba, r = await api.otworz(id); if (!r || ta !== proba) return;
  przelacz(id, { wpisy: r.wpisy, stan: r.stan, mysli: r.mysli, nieczytane: bez(s.nieczytane, id) });
}
export function nowy() { proba++; przelacz(null, { wpisy: [], stan: NOWY() }); }
let tworzy = false;
export async function napisz(t, cel) {
  const zdjecia = cel ? [] : s.zdjecia, d = { zdjecia: zdjecia.map(({ nazwa, dane, szer, wys, mini }) => ({ nazwa, dane, szer, wys, mini })), cel };
  if (s.aktywny) { if (!cel) ustaw({ zdjecia: [] }); return void api.napisz(s.aktywny, t, d); }
  if (tworzy) return; tworzy = true; ustaw({ zdjecia: [] });
  try { const id = await api.utworz(t); await otworz(id); szkice.delete(null); api.napisz(id, t, d); } catch { if (pole()) pole().value = t; ustaw({ zdjecia }); } finally { tworzy = false; }
}
/** Zdjęcia do następnej wiadomości. Pliki, których nie da się otworzyć, zgłasza po nazwie. */
export async function dodajZdjecia(pliki) {
  const gdzie = s.aktywny; let zly = null;
  for (const p of pliki) {
    if (s.aktywny !== gdzie) return; if (s.zdjecia.length >= 8) { powiadom(T.zaDuzo); break; }
    try { const z = await przygotuj(p); if (s.aktywny === gdzie) ustaw({ zdjecia: [...s.zdjecia, z] }); } catch { zly ??= p.name; }
  }
  if (zly !== null) powiadom(T.zlyPlik(zly)); fokus();
}
export const usunZdjecie = id => { ustaw({ zdjecia: s.zdjecia.filter(z => z.id !== id) }); fokus(); };
export const wskaz = () => api.wskaz(s.aktywny), nieWskazuj = () => api.nieWskazuj(s.aktywny);
export async function wrocDoWersji(nr) { const r = await api.wersja(s.aktywny, nr); if (!r.ok) powiadom(T.wersjaZajeta); }
export async function zip(id) { const r = await api.zip(id ?? s.aktywny); if (r !== null) powiadom(r ? T.zipGotowy : T.zipBlad); }
export async function zmienPowiadomienia(v) { ustaw({ powiadomienia: await api.powiadomienia(v) }); }
export const odpowiedz = (w, o) => api.odpowiedz(s.aktywny, w, o);
export const stopWznow = () => (s.stan.faza === 'praca' ? api.stop(s.aktywny) : api.wznow(s.aktywny));
export function nazwij(id, n) { ustaw({ edytowany: null }); n = n.trim(); if (n && n !== s.projekty[id]?.nazwa) { ustaw({ projekty: { ...s.projekty, [id]: { ...s.projekty[id], nazwa: n } } }); api.nazwij(id, n); } }
export const pliki = id => api.folder(id ?? s.aktywny), wPrzegladarce = () => api.wPrzegladarce(s.aktywny), zaloguj = () => api.zaloguj(), pobierzClaude = () => api.pobierzClaude(), aktualizuj = () => api.aktualizuj();
let zegar;
export function powiadom(tekst, cofnij) { clearTimeout(zegar); ustaw({ toast: { tekst, cofnij } }); zegar = setTimeout(() => ustaw({ toast: null }), 15000); }
export async function podglad() { const adres = await api.podglad(s.aktywny); if (adres) ustaw({ podglad: adres }); else powiadom(T.brakPlikow); }
export const poKolei = p => Object.values(p).sort((a, b) => b.zmieniono - a.zmieniono);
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
    return ustaw({ projekty: { ...s.projekty, [id]: d }, ...(nowe && { nieczytane: { ...s.nieczytane, [id]: true } }) });
  }
  if (typ === 'aktualizacja') return ustaw({ nowaWersja: d });
  if (typ === 'pokaz') return void (id !== s.aktywny && otworz(id));
  if (id !== s.aktywny) return;
  if (typ === 'wpis') { const i = s.wpisy.findIndex(x => x.id === d.id); ustaw({ wpisy: i < 0 ? [...s.wpisy, d] : s.wpisy.with(i, d), swieze: d.id }); }
  else if (typ === 'stan') ustaw({ stan: d }); else if (typ === 'mysli') ustaw({ mysli: d });
});
/** Nazwy i opisy agentów są w słowniku, model podaje główny proces. */
function przyjmijJezyk(jezyk, modele = s.modele) { ustawJezyk(jezyk); ustaw({ jezyk, modele, role: Object.fromEntries(Object.entries(T.role).map(([k, r]) => [k, { ...r, model: modele[k] }])) }); }
/** Zmiana języka rysuje okno od nowa, więc niewysłany tekst trzeba przenieść. */
export async function zmienJezyk(wybor) { const t = pole()?.value, j = await api.jezyk(wybor); przyjmijJezyk(j); requestAnimationFrame(() => { if (pole() && t) pole().value = t; }); }
export async function start() {
  ustaw({ sprawdza: true }); const r = await api.start(); przyjmijJezyk(r.jezyk, r.modele);
  ustaw({ gotowe: true, nowaWersja: r.nowaWersja, powiadomienia: r.powiadomienia, sprawdza: false, wersja: r.wersja, przeszkoda: r.claude.ok ? null : r.claude.powod, projekty: Object.fromEntries(r.projekty.map(p => [p.id, p])) });
  const ost = poKolei(s.projekty)[0]; if (ost) await otworz(ost.id); else nowy(); odswiezArchiwum();
}
