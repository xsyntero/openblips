// Prawa kolumna: zwijany panel z zakładkami. Podgląd projektu, postęp zespołu i pliki.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronRight, ExternalLink, File, FileArchive, FileCode2, FileText, FolderOpen, Maximize2, Monitor, MonitorPlay, Music, PanelRightClose, RotateCw, Smartphone, UsersRound } from 'lucide-react';
import { uzyj, ustaw, ustawPanel, pokazKarte, otworzCzat, otworzUstawienia, zmienSklad, podglad, wPrzegladarce, pliki as otworzFolder, zip, plikiProjektu, pokazPlik, adresPodgladu } from '../dane.js';
import { czynnosc, duza, lokal, T } from '../teksty.js';
import { clsx, Czas, Imie, Okienko, Podpowiedz, Twarz, ZnakKroku } from './podstawy.jsx';

const ostatnieKroki = (wpisy, k) => wpisy.findLast(w => w.t === 'kroki' && w.kto === k);
/** Twarz albo imię agenta jako przycisk do rozmowy z nim. Przed pierwszym projektem pokazuje, kto jest w zespole. */
export const Czat = ({ k, children, className }) => { const nazwa = uzyj(s => s.role[k].nazwa), nowy = uzyj(s => s.aktywny === null), t = nowy ? T.poznaj : T.pokazWatek(nazwa); return <button type="button" className={className} aria-label={t} title={t} onClick={() => (nowy ? pokazKarte('postep') : otworzCzat(k))}>{children}</button>; };

function Stacja({ k, s, dalej, poznaj }) {
  const r = uzyj(x => x.role[k]), wpisy = uzyj(x => x.wpisy), a = s.agenci[k] ?? { stan: 'czeka', teraz: r.opis };
  const czynny = a.stan === 'pracuje' || a.stan === 'pyta', ma = s.ma === k, po = s.zrobione.includes(k) && !ma, kr = czynny ? ostatnieKroki(wpisy, k) : null, ostatnie = kr?.trwa ? kr.lista.slice(-3) : [];
  return <li className={clsx(`stacja ag-${k} relative`, ma && 'ma', po && 'po')}>
    {dalej && <span className="absolute top-[62px] -bottom-3 left-[33px] w-[3px] overflow-hidden rounded-full bg-linia"><motion.i className="block size-full origin-top rounded-full bg-a" initial={false} animate={{ scaleY: po ? 1 : 0 }} transition={{ duration: .7, ease: [.3, .7, .2, 1] }} /></span>}
    <button type="button" className={clsx('agent group grid w-full grid-cols-[46px_minmax(0,1fr)] gap-x-3.5 rounded-2xl p-3 text-left transition-colors', czynny ? 'bg-uniesione shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]' : 'hover:bg-dotyk')} aria-label={poznaj ? `${r.nazwa}. ${T.edytujAgenta}` : T.kartaAgenta(r.nazwa, T.stan[a.stan])} onClick={() => (poznaj ? otworzUstawienia('zespol', k) : otworzCzat(k))}>
      <span className="relative">
        <Twarz k={k} stan={a.stan} teraz={a.teraz} size={46} znak className={clsx(!poznaj && !czynny && !po && a.stan === 'czeka' && k !== 'planista' && 'opacity-45 saturate-50')} />
        {ma && <motion.span layoutId="paleczka" transition={{ type: 'spring', stiffness: 130, damping: 18 }} title={T.maZadanie} className="absolute -top-2.5 -left-2.5 z-10 grid h-6 w-5 place-items-center rounded-[5px] bg-pelny text-na-pelnym shadow-[0_2px_8px_rgb(0_0_0/.35)]"><FileText size={13} strokeWidth={2.4} /></motion.span>}
      </span>
      <span className="min-w-0">
        <span className="flex items-baseline gap-2"><Imie k={k} className="text-[15px]" /><span className={clsx('stan ml-auto text-[12.5px]', a.stan === 'pyta' ? 'rounded-full bg-pelny px-2 font-semibold text-na-pelnym' : a.stan === 'pracuje' ? 'font-semibold text-at' : a.stan === 'skończył' ? 'text-dobrze' : 'text-cichy')}>{poznaj ? '' : po ? <Check size={17} strokeWidth={2.6} className="translate-y-0.5 text-dobrze" /> : T.stan[a.stan]}</span><ChevronRight size={15} className="self-center text-cichy opacity-0 transition-opacity group-hover:opacity-100" /></span>
        <span className={clsx('block text-[13.5px] leading-snug', czynny ? 'text-tekst' : 'text-cichy', !poznaj && !czynny && 'truncate')}>{poznaj ? r.opis : duza(czynnosc(a.teraz))}</span>
        {ostatnie.length > 0 && <span className="mt-2 grid gap-1 border-t border-linia pt-2">{ostatnie.map((t, i) => <span key={kr.lista.length - ostatnie.length + i} className="wjazd flex items-center gap-2 text-[13px] text-cichy"><ZnakKroku t={t} className="flex-none" /><span className="truncate">{czynnosc(t, true)}</span></span>)}</span>}
        {!poznaj && (czynny || po || a.czas > 900) && <span className="mt-1 flex gap-4 text-[12.5px] text-cichy"><Czas a={a} /><span>{r.model}</span></span>}
      </span>
    </button>
  </li>;
}

/** Sztafeta: kto jest w zespole i kto trzyma teraz zadanie. */
function Postep() {
  const s = uzyj(x => x.stan), role = uzyj(x => x.role), nowy = uzyj(x => x.aktywny === null), [zmiana, setZmiana] = useState(false), sklad = nowy ? Object.keys(role).filter(k => !role[k].usuniety) : s.sklad, gotowe = sklad.filter(k => s.zrobione.includes(k) && s.ma !== k).length;
  return <div id="zespol" className="px-3 pb-4">
    <h2 className="px-3 pb-3 text-[15px] font-semibold tracking-[-.01em]">{nowy ? T.poznaj : T.zespolProjektu}</h2>
    {!nowy && s.sklad.length > 1 && <div className="px-3 pb-3"><div className="flex gap-1" aria-hidden="true">{sklad.map(k => <i key={k} className={`ag-${k} h-1.5 flex-1 overflow-hidden rounded-full bg-linia`}><motion.i className="block size-full origin-left rounded-full bg-a" initial={false} animate={{ scaleX: s.zrobione.includes(k) && s.ma !== k ? 1 : s.ma === k ? .45 : 0 }} transition={{ duration: .6 }} /></i>)}</div><p className="mt-2 text-[13px] text-cichy">{gotowe === sklad.length ? T.etapyWszystkie : T.etapy(gotowe, sklad.length)}</p></div>}
    {nowy && <p className="px-3 pb-3 text-[13.5px] text-cichy">{T.wybierzeZNich}</p>}
    <ul className="grid gap-1.5">{sklad.map((k, i) => <Stacja key={k} k={k} s={s} poznaj={nowy} dalej={!nowy && i < sklad.length - 1} />)}</ul>
    {!nowy && s.sklad.length === 1 && <p className="px-3 pt-3 text-[13.5px] text-cichy">{T.dobierzeReszte}</p>}
    {!nowy && s.sklad.length > 1 && <div className="px-3 pt-4"><button type="button" id="zmienSklad" className="guzik maly" disabled={s.faza !== 'wolne'} title={s.faza !== 'wolne' ? T.niePoczasPracy : undefined} onClick={() => setZmiana(true)}><UsersRound size={15} />{T.zmienSklad}</button><Okienko id="sklad" open={zmiana} onOpenChange={setZmiana} tytul={T.zmienSklad} opis={T.zmienSkladOpis}><ZmianaSkladu koniec={() => setZmiana(false)} /></Okienko></div>}
  </div>;
}

/** Kto pracuje przy tym projekcie. Planista i ten, kto buduje, zostają zawsze. */
function ZmianaSkladu({ koniec }) {
  const s = uzyj(x => x.stan), role = uzyj(x => x.role), stali = s.sklad.slice(0, 2), doWyboru = Object.keys(role).filter(k => !stali.includes(k) && (s.sklad.includes(k) || (role[k].wlasny ? !role[k].usuniety : ['grafik', 'tester'].includes(k))));
  const przelacz = k => zmienSklad(s.sklad.includes(k) ? s.sklad.filter(x => x !== k) : [...s.sklad, k]);
  return <><ul className="mt-4 -mr-2 min-h-0 overflow-y-auto pr-2">{[...stali, ...doWyboru].map(k => { const staly = stali.includes(k), jest = s.sklad.includes(k); return <li key={k}><label className={clsx('flex items-center gap-3.5 rounded-2xl p-2', !staly && 'cursor-pointer hover:bg-dotyk')}><Twarz k={k} size={38} className={clsx(!jest && 'opacity-45 saturate-50')} /><span className="min-w-0 flex-1"><Imie k={k} /><span className="line-clamp-2 text-[13.5px] leading-snug text-cichy">{role[k].opis}</span></span>{staly ? <span className="text-[13px] text-cichy">{T.zawszeWZespole}</span> : <input type="checkbox" value={k} className="size-[18px] flex-none accent-[var(--pelny)]" checked={jest} onChange={() => przelacz(k)} />}</label></li>; })}</ul>
    <button type="button" className="guzik glowny mt-4 self-end" onClick={koniec}>{T.gotoweOk}</button></>;
}

/** Zmienia się, gdy ktoś zapisał pliki, więc podgląd i lista plików wiedzą, kiedy zajrzeć na dysk. */
const uzyjZmiany = () => uzyj(s => { const k = s.wpisy.findLast(w => w.t === 'kroki'), z = s.wpisy.findLast(w => w.pliki?.length || w.t === 'final' || w.t === 'wersja'); return `${z?.id ?? ''}:${k?.id ?? ''}:${k?.lista.length ?? 0}`; });
const PRZELACZ = 'relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium';

/** Działający projekt obok rozmowy. Widok komputera jest pomniejszony, żeby strona wyglądała jak na dużym ekranie. */
function PodgladWPanelu() {
  const aktywny = uzyj(s => s.aktywny), duzy = uzyj(s => !!s.podglad), zapis = uzyj(s => s.wpisy.findLast(w => w.pliki?.length || w.t === 'final' || w.t === 'wersja')?.id ?? null), [adres, setAdres] = useState(null), [tel, setTel] = useState(false), [nr, setNr] = useState(0), pole = useRef(), [rozm, setRozm] = useState(null);
  useEffect(() => { setAdres(null); }, [aktywny]);
  useEffect(() => { let zywy = true; if (aktywny) adresPodgladu().then(a => { if (zywy) { setAdres(a); setNr(n => n + 1); } }); return () => { zywy = false; }; }, [aktywny, zapis]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setRozm({ w: e.contentRect.width, h: e.contentRect.height })); o.observe(pole.current); return () => o.disconnect(); }, []);
  const baza = tel ? 390 : 1280, skala = rozm ? Math.min(1, rozm.w / baza) : 1, wys = rozm ? (tel ? Math.min(844 * skala, rozm.h) : rozm.h) : 0;
  return <div id="podgladPanel" className="flex h-full flex-col">
    <div className="flex flex-none items-center gap-1 px-3 pb-2.5">
      <div className="flex rounded-full bg-dotyk p-0.5" role="group" aria-label={T.szerokosc}>{[[false, Monitor, T.komputer], [true, Smartphone, T.telefon]].map(([v, Z, t]) => <button key={t} type="button" aria-pressed={tel === v} aria-label={t} title={t} className={PRZELACZ} onClick={() => setTel(v)}>{tel === v && <motion.i layoutId="szerPanel" className="absolute inset-0 rounded-full bg-najwyzej shadow-[inset_0_0_0_1px_var(--linia-mocna)]" />}<Z size={14} className="relative" /><span className="relative hidden @[420px]:inline">{t}</span></button>)}</div>
      <span className="ml-auto flex">{[[T.odswiez, RotateCw, () => setNr(nr + 1)], [T.wPrzegladarce, ExternalLink, wPrzegladarce], [T.powieksz, Maximize2, podglad]].map(([t, Z, fn]) => <Podpowiedz key={t} t={t}><button type="button" className="kolko" aria-label={t} disabled={!adres} onClick={fn}><Z size={16} /></button></Podpowiedz>)}</span>
    </div>
    <div ref={pole} className="mx-3 mb-3 grid min-h-0 flex-1 place-items-start justify-center">
      {adres && rozm && !duzy ? <div className={clsx('relative overflow-hidden bg-white', tel ? 'rounded-[22px] shadow-[0_0_0_5px_var(--najwyzej)]' : 'rounded-xl shadow-[0_0_0_1px_var(--linia-mocna)]')} style={{ width: Math.floor(baza * skala), height: wys }}>
        <iframe key={nr} title={T.podgladProjektu} src={adres} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className="absolute top-0 left-0 origin-top-left border-0" style={{ width: baza, height: Math.ceil(wys / skala), transform: `scale(${skala})` }} />
      </div> : !adres && <p className="mt-16 grid max-w-[28ch] justify-items-center gap-3 self-start text-center text-cichy"><MonitorPlay size={28} strokeWidth={1.6} />{T.brakPodgladu}</p>}
    </div>
  </div>;
}

const OBRAZY = /\.(png|jpe?g|webp|gif|svg|avif|ico)$/i, KOD = /\.(html?|css|m?js|json)$/i, DZWIEK = /\.(mp3|wav|ogg)$/i;
const rozmiar = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toLocaleString(lokal, { maximumFractionDigits: n < 10240 ? 1 : 0 })} KB` : `${(n / 1048576).toLocaleString(lokal, { maximumFractionDigits: 1 })} MB`);
/** Co leży w folderze projektu. Kliknięcie pokazuje plik w Eksploratorze. */
function Pliki() {
  const aktywny = uzyj(s => s.aktywny), zmiana = uzyjZmiany(), ostatnie = uzyj(s => s.wpisy.findLast(w => w.pliki?.length)?.pliki), [d, setD] = useState(null);
  useEffect(() => { setD(null); }, [aktywny]);
  useEffect(() => { let zywy = true; if (aktywny) plikiProjektu().then(x => { if (zywy) setD(x); }); return () => { zywy = false; }; }, [aktywny, zmiana]);
  const jak = Object.fromEntries((ostatnie ?? []).map(p => [p.plik, p.jak])), grupy = new Map();
  for (const p of d?.pliki ?? []) { const i = p.sciezka.lastIndexOf('/'), f = i < 0 ? '' : p.sciezka.slice(0, i); grupy.set(f, [...(grupy.get(f) ?? []), { ...p, nazwa: p.sciezka.slice(i + 1) }]); }
  if (!d?.pliki.length) return <p id="pliki" className="mx-auto mt-16 grid max-w-[28ch] justify-items-center gap-3 px-4 text-center text-cichy"><FolderOpen size={28} strokeWidth={1.6} />{d ? T.brakPlikowP : ''}</p>;
  return <div id="pliki" className="flex h-full flex-col">
    <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">{[...grupy].map(([f, lista]) => <section key={f}>{f && <h3 className="flex items-center gap-2 px-2.5 pt-3 pb-1 text-[13px] text-cichy"><FolderOpen size={14} />{f}</h3>}
      <ul>{lista.map(p => { const Z = KOD.test(p.nazwa) ? FileCode2 : DZWIEK.test(p.nazwa) ? Music : /\.(txt|md)$/i.test(p.nazwa) ? FileText : File; return <li key={p.sciezka}><button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left hover:bg-dotyk" title={T.pokazWFolderze(p.nazwa)} onClick={() => pokazPlik(p.sciezka)}>
        {OBRAZY.test(p.nazwa) ? <img src={`${d.adres}${p.sciezka.split('/').map(encodeURIComponent).join('/')}?v=${Math.round(p.zmieniono)}`} alt="" loading="lazy" className="size-7 flex-none rounded-md bg-dotyk object-cover" /> : <span className="grid size-7 flex-none place-items-center rounded-md bg-dotyk text-cichy"><Z size={15} /></span>}
        <span className="min-w-0 flex-1 truncate">{p.nazwa}</span>{jak[p.sciezka] && <span className={clsx('flex-none rounded-full px-2 py-px text-[12px]', jak[p.sciezka] === 'nowy' ? 'bg-[color-mix(in_srgb,var(--dobrze)_16%,transparent)] text-dobrze' : 'bg-dotyk text-cichy')}>{T.plikJak[jak[p.sciezka]]}</span>}<span className="w-16 flex-none text-right text-[12.5px] text-cichy tabular-nums">{rozmiar(p.rozmiar)}</span></button></li>; })}</ul></section>)}</div>
    <footer className="flex flex-none flex-wrap items-center gap-2 border-t border-linia px-4 py-3"><span className="mr-auto text-[13px] text-cichy">{T.ilePlikow(d.pliki.length)}</span><button type="button" className="guzik maly" onClick={() => otworzFolder()}><FolderOpen size={15} />{T.otworzFolder}</button><button type="button" className="guzik maly" onClick={() => zip()}><FileArchive size={15} />{T.zapiszZip}</button></footer>
  </div>;
}

const KARTY = [['podglad', MonitorPlay], ['postep', UsersRound], ['pliki', FolderOpen]];
/** Przed pierwszą wiadomością nie ma jeszcze podglądu ani plików, więc zostaje sam zespół. */
const uzyjKart = () => { const nowy = uzyj(s => s.aktywny === null), karta = uzyj(s => s.karta); return nowy ? [KARTY.slice(1, 2), 'postep'] : [KARTY, karta]; };
/** Zwinięty panel: wąski pasek z trzema przyciskami. Kropka przy zespole ma kolor tego, kto teraz pracuje. */
export function Listwa() {
  const pracuje = uzyj(s => (s.stan?.faza === 'praca' ? s.stan.ma ?? 'planista' : null)), [karty] = uzyjKart();
  return <nav id="listwa" aria-label={T.panelProjektu} className="flex min-h-0 flex-col items-center gap-1 border-l border-linia pt-[60px]">
    {karty.map(([k, Z]) => <Podpowiedz key={k} t={T.karty[k]} side="left"><button type="button" id={`listwa-${k}`} className="kolko relative size-9!" aria-label={T.karty[k]} onClick={() => pokazKarte(k)}><Z size={18} />{k === 'postep' && pracuje && <i className={`ag-${pracuje} absolute top-1.5 right-1.5 size-2 rounded-full bg-a shadow-[0_0_0_2px_var(--okno)]`} />}</button></Podpowiedz>)}
  </nav>;
}
/** Krawędź panelu, za którą można go poszerzyć myszą albo strzałkami. */
function Uchwyt() {
  const na = sz => ustaw({ szerPanelu: Math.round(Math.min(Math.max(sz, 320), Math.max(320, innerWidth - 672))) }), szer = uzyj(s => s.szerPanelu);
  const ciagnij = e => { e.preventDefault(); const u = e.currentTarget, ruch = x => na(innerWidth - x.clientX), koniec = () => { u.removeEventListener('pointermove', ruch); u.removeEventListener('pointerup', koniec); u.removeEventListener('pointercancel', koniec); ustawPanel({}); };
    u.setPointerCapture(e.pointerId); u.addEventListener('pointermove', ruch); u.addEventListener('pointerup', koniec); u.addEventListener('pointercancel', koniec); };
  return <div id="uchwyt" role="separator" aria-orientation="vertical" aria-label={T.szerPanelu} aria-valuenow={szer} tabIndex={0} className="trzymaj absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize transition-colors hover:bg-linia-mocna focus-visible:bg-linia-mocna active:bg-linia-mocna" onPointerDown={ciagnij} onKeyDown={e => { const o = { ArrowLeft: 32, ArrowRight: -32 }[e.key]; if (o) { e.preventDefault(); na(szer + o); ustawPanel({}); } }} />;
}
export function Panel({ nakladka = false }) {
  const [karty, karta] = uzyjKart();
  return <aside id="panel" className="@container relative flex h-full min-h-0 flex-col border-l border-linia bg-okno">
    {!nakladka && <Uchwyt />}
    <header className="ciagnij flex h-13 flex-none items-center gap-1.5 pr-[146px] pl-2.5">
      <Podpowiedz t={T.zwinPanel}><button type="button" id="zwinPanel" className="kolko trzymaj" aria-label={T.zwinPanel} title="Ctrl + B" onClick={() => ustawPanel({ panel: false })}><PanelRightClose size={17} /></button></Podpowiedz>
      <div role="tablist" aria-label={T.panelProjektu} className="trzymaj flex rounded-full bg-dotyk p-0.5">{karty.map(([k, Z]) => <button key={k} type="button" role="tab" id={`karta-${k}`} aria-selected={karta === k} aria-label={T.karty[k]} title={T.karty[k]} className={clsx('flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13.5px] font-medium transition-colors', karta === k ? 'bg-najwyzej text-tekst shadow-[inset_0_0_0_1px_var(--linia-mocna)]' : 'text-cichy hover:text-tekst')} onClick={() => ustawPanel({ karta: k })}><Z size={15} /><span className={clsx(karta !== k && 'hidden @[500px]:inline')}>{T.karty[k]}</span></button>)}</div>
    </header>
    <div role="tabpanel" aria-labelledby={`karta-${karta}`} className="min-h-0 flex-1">{karta === 'podglad' ? <PodgladWPanelu /> : karta === 'pliki' ? <Pliki /> : <div className="h-full overflow-x-hidden overflow-y-auto pt-2"><Postep /></div>}</div>
  </aside>;
}
