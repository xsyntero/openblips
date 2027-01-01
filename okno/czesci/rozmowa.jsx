// Środek: rozmowa zespołu albo rozmowa z jednym agentem.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, CalendarClock, FolderInput, ArrowRight, ArrowUp, Check, ChevronRight, CircleAlert, Clock, Files, FolderLock, FolderOpen, Gamepad2, History, FileText, MousePointerClick, PanelsTopLeft, Paperclip, PencilLine, Play, ShieldQuestion, Shuffle, Square, SquareCheckBig, X } from 'lucide-react';
import { uzyj, napisz, odpowiedz, podglad, stopWznow, zaloguj, fokus, dodajZdjecia, usunZdjecie, wrocDoWersji, otworzCzat, pokazKarte, otworzUstawienia, zapomnij, pokazPlik, otworzIstniejacy, pliki as otworzFolder } from '../dane.js';
import { czynnosc, dlugo, duza, ktoTo, godzina, chwila, stanAgenta, termin, wRundzie, T } from '../teksty.js';
import { clsx, Czas, Imie, JakPlik, PIGULKA, Podpowiedz, Twarz, ZnakKroku } from './podstawy.jsx';
import { Czat } from './zespol.jsx';
import { WyborModelu } from './model.jsx';

const doDolu = { fn: () => {} };
const swiezy = w => Date.now() - w.czas < 3000;
const Lista = ({ t, ok, zle, className = 'mt-2' }) => <ul className={clsx('grid gap-1.5', className)}>{t.map((x, i) => <li key={i} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">{ok ? <Check size={16} strokeWidth={2.6} className="mt-[3px] text-dobrze" /> : <i className={clsx('mt-[9px] ml-1 size-1.5 rounded-full', zle ? 'bg-zle' : 'bg-cichy')} />}<span>{x}</span></li>)}</ul>;
const KARTA = 'karta rounded-[22px] bg-uniesione p-5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]', RZAD = 'grid grid-cols-[44px_minmax(0,1fr)] gap-x-3';
/* Dymek agenta i okienka w jego środku. Okienko leży o poziom wyżej, więc odcina się od dymka w obu motywach.
   Tylko szeroki dymek mierzy swoją szerokość (@container): wąski ma szerokość treści, a taki pomiar by ją wyzerował. */
const DYMEK = 'dymek czytaj min-w-0 rounded-[8px_22px_22px_22px] bg-uniesione px-[18px] py-4 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]', KAFEL = 'kafel rounded-[14px] bg-najwyzej shadow-[inset_0_0_0_1px_var(--linia)] [--spod:var(--najwyzej)]';
/** Linijka nad dymkiem: imię w pigułce, a za nim to, co agent robi. Jest `relative`, żeby tekst dla czytnika ekranu nie wychodził poza przewijaną listę. */
const Podpis = ({ k, children, className }) => <p className={clsx('kto relative flex flex-wrap items-center gap-[7px] text-[13.5px] text-cichy', className)}><Czat k={k} className={`pigulka-a tlo-agenta ag-${k} inline-flex h-6 max-w-full items-center rounded-full px-2.5 hover:underline`}><Imie k={k} className="truncate" /></Czat>{children}</p>;
const Pracuje = ({ k, co = T.pracujeL, className }) => <Podpis k={k} className={className}><span>{co}</span><span className={`kropki ag-${k}`}><i /><i /><i /></span></Podpis>;
/** Wiadomość agenta: twarz, linijka z imieniem i godziną, dymek. `obok` to dalszy ciąg linijki (komu oddaje pracę), `pod` trafia pod dymek. */
const Dymek = ({ w, kto = w.kto, swietuje, obok, szeroki, klasa, pod, children }) => <><Czat k={kto} className="mt-0.5 self-start rounded-xl"><Twarz k={kto} stan="czeka" size={44} swietuje={swietuje} /></Czat>
  <div className="min-w-0"><Podpis k={kto} className="mb-[7px]">{obok}<time>{godzina(w.czas)}</time></Podpis>
    <div className={clsx(DYMEK, klasa, szeroki ? '@container w-full' : 'w-fit max-w-full')}>{children}</div>{pod}</div></>;
const Pusty = ({ k, children }) => <><span className="mt-0.5"><Twarz k={k} stan="pyta" size={44} /></span><div className="min-w-0">{children}</div></>;
const KrokiLista = ({ lista, className }) => <ul className={clsx('grid gap-1.5', className)}>{lista.map((x, i) => <li key={i} className="flex items-start gap-2.5"><ZnakKroku t={x} className="mt-[3px] flex-none text-cichy" />{duza(czynnosc(x, true))}</li>)}</ul>;
/** Ile trwała praca i z ilu kroków się składała. Kroki rozwijają się po kliknięciu. */
function Praca({ w, kroki }) {
  const n = kroki?.lista.length ?? w.ileKrokow ?? 0, opis = [w.trwalo > 900 && dlugo(w.trwalo), n > 0 && T.kroki(n)].filter(Boolean).join(' · ');
  if (!opis) return null;
  return kroki?.lista.length ? <details className="praca group mt-3 text-[13px]"><summary className="inline-flex items-center gap-1.5 text-cichy hover:text-tekst" onClick={() => doDolu.pusc?.()}><Clock size={13} />{opis}<ChevronRight size={13} className="transition-transform group-open:rotate-90" /></summary><KrokiLista lista={kroki.lista} className="mt-2 border-l-2 border-linia pl-3.5" /></details>
    : <p className="praca mt-3 flex items-center gap-1.5 text-[13px] text-cichy"><Clock size={13} />{opis}</p>;
}
/** Okienko z plikami, które agent utworzył albo zmienił. */
function ZmienionePliki({ pliki, className }) {
  const [caly, setCaly] = useState(false), widac = caly ? pliki : pliki.slice(0, 4);
  return <div className={clsx(KAFEL, 'pliki min-w-0 p-3.5', className)}><button type="button" className="mb-2 flex items-center gap-2 text-[13px] font-medium hover:underline" onClick={() => pokazKarte('pliki')}><Files size={14} className="text-cichy" />{T.zmienionePliki(pliki.length)}</button>
    <ul className="grid gap-1.5 text-[13.5px]">{widac.map(p => <li key={p.plik} className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate" title={p.plik}>{p.plik}</span><JakPlik jak={p.jak} /></li>)}</ul>
    {!caly && pliki.length > 4 && <button type="button" className="lacze mt-2 text-[13px]" onClick={() => { doDolu.pusc?.(); setCaly(true); }}>{T.jeszcze(pliki.length - 4)}</button>}</div>;
}
const Miniatura = ({ src, className }) => <button type="button" className={clsx(KAFEL, 'mini block overflow-hidden', className)} aria-label={T.karty.podglad} title={T.karty.podglad} onClick={() => pokazKarte('podglad')}><img src={src} alt={T.miniatura} className="aspect-[16/10] size-full object-cover object-top" /></button>;

/* Etykieta jest `relative`, bo inaczej ukryte pole radio leży poza przewijaną listą i fokus przesuwa całe okno. Margines mieści nad polem pisania całą pigułkę. */
function Pytania({ w }) {
  const [wyb, setWyb] = useState(() => w.pytania.map(() => 'za')), [wl, setWl] = useState({}), [poszlo, setPoszlo] = useState(false);
  if (w.odp !== undefined || w.przerwane) return <div className="karta po rounded-2xl border border-linia px-4 py-3 text-[13.5px]">{w.pytania.map((p, i) => <p key={i} className="flex flex-wrap justify-between gap-x-6 py-0.5"><span className="text-cichy">{p.pytanie}</span>{Array.isArray(w.odp) && <b className="font-medium">{w.odp[i] ?? T.wybierz}</b>}</p>)}</div>;
  const wyslij = e => { e.preventDefault(); setPoszlo(true); doDolu.fn(); odpowiedz(w.id, w.pytania.map((p, i) => (typeof wyb[i] === 'number' ? p.odpowiedzi[wyb[i]] : wyb[i] === 'inna' ? wl[i]?.trim() || null : null))); };
  return <div className={KARTA}><form onSubmit={wyslij} className="grid gap-5">{w.pytania.map((p, i) => <fieldset key={i} className="min-w-0"><legend className="mb-2.5 text-[15.5px] font-semibold">{p.pytanie}</legend>
    <div className="flex flex-wrap gap-2">{[...p.odpowiedzi.map((o, n) => [n, o]), ['za', T.wybierz], ['inna', T.inna]].map(([v, o]) => <label key={v} className="relative cursor-pointer"><input type="radio" className="peer sr-only scroll-mb-10" name={`${w.id}-${i}`} checked={wyb[i] === v} onChange={() => setWyb(x => x.with(i, v))} /><span className={PIGULKA}>{o}</span></label>)}</div>
    {wyb[i] === 'inna' && <input autoFocus maxLength={300} aria-label={T.wlasna(p.pytanie)} placeholder={T.twoja} className="mt-2.5 h-10 w-full rounded-xl bg-najwyzej px-3.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] outline-none focus:shadow-[inset_0_0_0_1.5px_var(--tekst)]" value={wl[i] ?? ''} onChange={e => setWl({ ...wl, [i]: e.target.value })} />}</fieldset>)}
    <button type="submit" className="guzik glowny justify-self-start" disabled={poszlo}>{T.dalej}</button></form></div>;
}
function KartaZespolu({ w }) {
  const role = uzyj(s => s.role), dostep = uzyj(s => (s.ustawienia.dostep === 'pytaj' ? 'pytaj' : 'pelny')), [zmiana, setZmiana] = useState(false), [poszlo, setPoszlo] = useState(false), [wyb, setWyb] = useState(() => w.etapy.filter(e => e.wlaczona).map(e => e.rola));
  if (w.przerwane || typeof w.odp === 'string') return <p className="text-[13.5px] text-cichy">{w.przerwane ? T.propozycjaPrzerwana : T.poprawiaPlan}</p>;
  if (w.odp) return <div className="karta po flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-linia px-4 py-3">{['planista', ...w.etapy.filter(e => !e.opcja || w.odp.includes(e.rola)).map(e => e.rola)].map(k => <span key={k} className="flex items-center gap-2 text-[13.5px]"><Twarz k={k} size={22} />{role[k].nazwa}</span>)}</div>;
  const widoczne = [{ rola: 'planista' }, ...w.etapy].filter(e => zmiana || !e.opcja || wyb.includes(e.rola));
  return <div className={KARTA}><h3 className="text-[19px] leading-snug font-semibold tracking-[-.01em]">{T.takiZespol}</h3>{w.typ === 'inne' && <p className="uwaga mt-1.5 text-cichy">{T.uwagaInne}</p>}
    <ol className="mt-3 grid gap-1.5">{w.plan.map((x, i) => <li key={i} className="grid grid-cols-[20px_minmax(0,1fr)] gap-1"><span className="text-cichy tabular-nums">{i + 1}.</span>{x}</li>)}</ol>
    <ul className="sklad mt-4 grid gap-1 border-t border-linia pt-3">{widoczne.map(e => { const wl = !e.opcja || wyb.includes(e.rola); return <li key={e.rola}><label className={clsx('flex items-center gap-3.5 rounded-2xl py-1.5', zmiana && e.opcja && 'cursor-pointer')}><Twarz k={e.rola} size={38} znak className={clsx(!wl && 'opacity-45 saturate-50')} /><span className="min-w-0 flex-1"><Imie k={e.rola} /><span className="block text-[13.5px] leading-snug text-cichy">{role[e.rola].opis}</span></span>{zmiana && e.opcja && <input type="checkbox" className="size-[18px] accent-[var(--pelny)]" aria-label={role[e.rola].nazwa} checked={wl} onChange={() => setWyb(x => (wl ? x.filter(y => y !== e.rola) : [...x, e.rola]))} />}</label></li>; })}</ul>
    <p className="dostep mt-3 flex flex-wrap items-center gap-x-2 border-t border-linia pt-3 text-[13px] text-cichy"><FolderLock size={15} className="flex-none" /><span>{T.kartaDostep[dostep]}</span><button type="button" className="lacze" onClick={() => otworzUstawienia('praca')}>{T.zmienDostep}</button></p>
    <div className="mt-4 flex items-center gap-5"><button type="button" className="guzik glowny" disabled={poszlo} onClick={() => { setPoszlo(true); doDolu.fn(); odpowiedz(w.id, wyb); }}>{T.zaczynamy}</button>{!zmiana && <button type="button" className="lacze" onClick={() => setZmiana(true)}>{T.zmienZespol}</button>}</div></div>;
}
/** Ktoś przekazuje pracę dalej. W dymku jest to, co oddaje: zadanie, opis zmian, pliki i miniatura. */
function Przekazanie({ w, kroki }) {
  const zadanie = w.od === 'planista', obok = <><span>{(w.poprawka ? T.odeslal : zadanie ? T.przekazal : T.oddal).trim()}</span><ArrowRight size={14} aria-hidden="true" className="flex-none" /><span className="sr-only">{T.doKogo}</span>
    <Czat k={w.do} className={`komu tlo-agenta ag-${w.do} inline-flex h-6 max-w-full items-center gap-1.5 rounded-full pr-2.5 pl-1 hover:underline`}><Twarz k={w.do} size={18} /><Imie k={w.do} className="truncate" /></Czat></>;
  return <Dymek w={w} kto={w.od} obok={obok} szeroki={zadanie || !!w.miniatura || w.pliki?.length > 0}>
    <h3 className="text-base leading-snug font-semibold">{w.tytul ?? T.doPoprawki(w.punkty.length)}</h3>{(w.skrot || w.opis) && <p className="mt-1 text-cichy">{w.skrot || w.opis}</p>}
    {w.punkty?.length > 0 && (w.poprawka ? <div className={`${KAFEL} mt-3 p-3.5`}><Lista t={w.punkty} zle className="" /></div> : <details className="group mt-2.5 text-[13.5px]"><summary className="inline-flex items-center gap-1.5 text-cichy hover:text-tekst"><ChevronRight size={14} className="transition-transform group-open:rotate-90" />{T.gotoweGdy(w.punkty.length)}</summary><Lista t={w.punkty} /></details>)}
    {(w.miniatura || w.pliki?.length > 0) && <div className="mt-3 grid items-start gap-2.5 @[460px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">{w.miniatura && <Miniatura src={w.miniatura} />}{w.pliki?.length > 0 && <ZmienionePliki pliki={w.pliki} className={clsx(!w.miniatura && '@[460px]:col-span-2')} />}</div>}
    <Praca w={w} kroki={kroki} />
  </Dymek>;
}
/** Praca w toku: ostatnie kroki i to, co agent robi w tej chwili. */
function KrokiNaZywo({ w }) {
  const ile = Math.max(0, w.lista.length - 3);
  return <><Czat k={w.kto} className="mt-0.5 self-start rounded-xl"><Twarz k={w.kto} stan="pracuje" teraz={w.teraz} size={44} /></Czat>
    <div className="min-w-0"><Pracuje k={w.kto} className="mb-[7px]" />
      <div className={clsx(DYMEK, 'w-fit max-w-full min-w-[min(300px,100%)] text-[13.5px]')}>
        {ile > 0 && <details className="group mb-2"><summary className="inline-flex items-center gap-1.5 text-[13px] text-cichy hover:text-tekst" onClick={() => doDolu.pusc?.()}><ChevronRight size={13} className="transition-transform group-open:rotate-90" />{T.wczesniejsze(ile)}</summary><KrokiLista lista={w.lista.slice(0, ile)} className="mt-2 text-cichy" /></details>}
        <KrokiLista lista={w.lista.slice(ile)} className="text-cichy" />
        <p className={clsx('flex items-start gap-2.5', w.lista.length > 0 && 'mt-1.5')}><ZnakKroku t={w.teraz} className="mt-[3px] flex-none text-at" /><span className="biezacy zywy">{duza(czynnosc(w.teraz)) || T.zaczyna}</span></p>
      </div></div></>;
}
const Kroki = ({ w }) => <details className="group ml-14 text-[13.5px]"><summary className="inline-flex max-w-full items-center gap-2 rounded-full py-1 text-cichy hover:text-tekst" onClick={() => doDolu.pusc?.()}><ChevronRight size={14} className="flex-none transition-transform group-open:rotate-90" /><span className="flex-none"><Imie k={w.kto} className="font-medium" />: {w.lista.length ? T.kroki(w.lista.length) : T.zaczyna}</span></summary>
  <KrokiLista lista={w.lista} className="mt-1.5 mb-1 ml-1.5 border-l-2 border-linia pl-4" /></details>;
const pogrub = t => t.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));
function Wiadomosc({ w, kroki }) {
  return <Dymek w={w} szeroki={w.punkty?.length > 0}><p className="whitespace-pre-line">{pogrub(w.tekst)}</p>
    {w.punkty?.length > 0 && <div className={`${KAFEL} mt-3 p-3.5`}><h4 className="text-[13px] font-medium">{w.ok ? T.sprawdzoneT : T.doPoprawy}</h4><Lista t={w.punkty} ok={w.ok} zle={!w.ok} /></div>}
    <Praca w={w} kroki={kroki} /></Dymek>;
}
const wstaw = t => { const p = document.getElementById('pole'); p.value = t; fokus(); };
/** Wynik pracy: co powstało, co sprawdzono, o czym warto wiedzieć. Każda rzecz w swoim okienku. */
function Final({ w, kroki }) {
  const ostatni = uzyj(s => s.stan.faza === 'wolne' && s.wpisy.at(-1)?.id === w.id), powrot = uzyj(s => s.stan.faza !== 'praca' && !!s.stan.wersje?.includes(w.id) && s.stan.obecna !== w.id);
  const obejrzyj = T.podglad[w.podglad] ?? (w.podglad || T.podglad.inne), [swiezo] = useState(() => swiezy(w)), [trwa, setTrwa] = useState(swiezo); useEffect(() => { if (trwa) { const t = setTimeout(() => setTrwa(false), 6000); return () => clearTimeout(t); } }, [trwa]);
  const zle = w.sprawdzone === false, sa = w.zrobione?.length > 0, uwagi = w.uwagi?.length > 0, folder = w.podglad === 'pliki';
  return <Dymek w={w} swietuje={trwa} szeroki klasa="final" pod={ostatni && w.nastepne?.length > 0 && <div className="nastepne mt-4"><p className="mb-2 text-[13.5px] text-cichy">{T.coDalej}</p><div className="flex flex-wrap gap-2">{w.nastepne.map(t => <button key={t} type="button" className={`${PIGULKA} text-left`} onClick={() => wstaw(t)}>{t}</button>)}</div></div>}>
    <p className="text-[16.5px] leading-snug font-medium">{w.tekst}</p>
    {w.miniatura && <button type="button" className={`${KAFEL} mt-3 block w-full overflow-hidden`} aria-label={obejrzyj} onClick={podglad}><img src={w.miniatura} alt={T.miniatura} className="aspect-[16/9] w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]" /></button>}
    {(sa || uwagi) && <div className={clsx('mt-2.5 grid items-start gap-2.5', sa && uwagi && '@[560px]:grid-cols-2')}>
      {sa && <section className={`${KAFEL} zrobione p-3.5`}><h4 className="text-[13px] font-medium">{w.sprawdzone ? T.sprawdzoneT : T.coZrobione}</h4><Lista t={w.zrobione} ok /></section>}
      {uwagi && <section className={`${KAFEL} uwagi p-3.5`}><h4 className="text-[13px] font-medium">{zle ? T.doPoprawy : T.wartoWiedziec}</h4><div className="text-[13.5px] text-cichy"><Lista t={w.uwagi} zle={zle} /></div></section>}</div>}
    {w.pliki?.length > 0 && <ZmienionePliki pliki={w.pliki} className="mt-2.5" />}
    <Praca w={w} kroki={kroki} />
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="guzik glowny" onClick={folder ? () => otworzFolder() : podglad}>{folder ? <FolderOpen size={16} /> : <Play size={15} fill="currentColor" />}{obejrzyj}</button><button type="button" className="guzik" onClick={() => pokazKarte('pliki')}><Files size={16} />{T.pokazPliki}</button>{powrot && <button type="button" className="wersja guzik" onClick={() => wrocDoWersji(w.id)}><History size={16} />{T.wrocDoWersji}</button>}</div>
  </Dymek>;
}
/** Ślad w rozmowie zespołu po wiadomości napisanej wprost do agenta. */
const Prywatnie = ({ w }) => <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1"><Twarz k={w.kto} size={18} /><span>{T.napisano(ktoTo(w.kto))}</span><span className="max-w-[38ch] truncate text-tekst">{T.cytat(w.tekst)}</span><button type="button" className="lacze" onClick={() => otworzCzat(w.kto)}>{T.otworzRozmowe}</button></span>;
/** Wiadomość użytkownika: wskazane miejsce, zdjęcia i tekst. Leży na pełnym tle, więc cichszy tekst to przygaszony kolor dymka, a nie --cichy. */
const Moja = ({ w }) => <>{w.rutyna && <span className="rutyna mb-1 flex items-center gap-1.5 text-[13px] opacity-80"><CalendarClock size={14} className="flex-none" />{T.zRutyny}</span>}{w.cel !== undefined && <span className="mb-1 flex items-center gap-1.5 text-[13px] opacity-80"><MousePointerClick size={14} className="flex-none" />{T.wskazane(w.cel)}</span>}
  {w.zdjecia?.length > 0 && <span className={clsx('flex flex-wrap justify-end gap-1.5', w.tekst && 'mb-2')}>{w.zdjecia.map(z => (z.mini ? <img key={z.plik} src={z.mini} alt={T.zdjecie} title={z.plik} className="size-24 rounded-xl object-cover" /> : <span key={z.plik} className="text-[13px] opacity-80">{z.plik}</span>))}</span>}
  {w.zalaczone?.length > 0 && <span className={clsx('zalaczone flex flex-wrap justify-end gap-1.5', w.tekst && 'mb-2')}>{w.zalaczone.map(z => <button key={z.plik} type="button" title={T.pokazWFolderze(z.plik.split('/').pop())} className="flex max-w-full items-center gap-2 rounded-xl bg-[color-mix(in_srgb,var(--na-pelnym)_10%,transparent)] px-3 py-1.5 text-left text-[13px] hover:underline" onClick={() => pokazPlik(z.plik)}><FileText size={15} className="flex-none" /><span className="truncate">{z.plik.split('/').pop()}</span></button>)}</span>}{w.tekst}</>;
/** Początek projektu z istniejącego folderu. Do tego stanu można wrócić. */
function Zastane({ w }) { const powrot = uzyj(s => s.stan.faza !== 'praca' && !!s.stan.wersje?.includes(w.id) && s.stan.obecna !== w.id); return <>{T.skopiowano(w.ile, w.nazwa)}{w.pominiete > 0 && ` ${T.bezKluczy(w.pominiete)}`}{powrot && <button type="button" className="wersja lacze ml-2" onClick={() => wrocDoWersji(w.id)}>{T.wrocDoWersji}</button>}</>; }
/** Agent zapisał sobie coś na stałe. Od razu widać co, i jednym kliknięciem można to cofnąć. */
function Notatka({ w }) {
  const n = uzyj(s => s.agenci[w.dla]?.notatki?.find(x => x.id === w.nid || x.tekst === w.tekst));
  return <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1"><Twarz k={w.dla} size={18} /><span>{T.zapamietane(ktoTo(w.dla))}</span><span className={clsx('max-w-[60ch] text-pretty', n ? 'text-tekst' : 'line-through')}>{T.cytat(w.tekst)}</span>{n ? <button type="button" className="zapomnij lacze" onClick={() => zapomnij(w.dla, n)}>{T.zapomnij}</button> : <span>{T.juzNiePamieta}</span>}</span>;
}
function Powrot({ w }) {
  const mozna = uzyj(s => s.stan.faza !== 'praca' && s.wpisy.at(-1)?.id === w.id && !!s.stan.wersje?.includes(w.przed));
  return <><History size={14} className="mr-1.5 inline align-[-2px]" />{w.cofniete ? T.cofnietoPowrot : T.przywroconoWersje(chwila(w.z))}{mozna && <button type="button" className="cofnijWersje lacze ml-2" onClick={() => wrocDoWersji(w.przed)}>{T.cofnij}</button>}</>;
}
const Klopot = ({ Znak, tytul, children }) => <div className="blad flex gap-3.5 rounded-2xl bg-uniesione p-4 shadow-[inset_0_0_0_1px_var(--linia-mocna)]"><Znak size={20} className="mt-0.5 flex-none text-zle" /><div className="czytaj min-w-0"><b className="font-semibold">{tytul}</b><div className="text-cichy">{children}</div></div></div>;

const opisBledu = w => { const b = T.blad[w.kod]; return typeof b === 'function' ? b(ktoTo(w.arg)) : b ?? w.tekst; };
/** O co agent prosi. Zgoda, którą da się dać na całe zadanie, dotyczy plików w projekcie, a zwykła plików spoza niego. */
const oCoProsi = w => (w.stale && T.zgodyWProjekcie[w.czyn]) || (T.zgody[w.czyn] ?? w.co);
const RYSUJ = {
  ja: w => ['odemnie max-w-[82%] justify-self-end whitespace-pre-line czytaj rounded-[22px_22px_8px_22px] bg-pelny px-[18px] py-2.5 font-medium text-na-pelnym selection:bg-[color-mix(in_srgb,var(--na-pelnym)_22%,transparent)]', <Moja w={w} />],
  wersja: w => ['wtracie justify-self-center text-center text-[13px] text-cichy', <Powrot w={w} />],
  info: w => { const x = T.info[w.kod]; return ['wtracie justify-self-center text-center text-[13px] text-cichy text-balance', typeof x === 'function' ? x(ktoTo(w.kto)) : x ?? w.tekst]; },
  folder: w => ['wtracie folder justify-self-center text-center text-[13px] text-cichy text-balance', <Zastane w={w} />],
  notatka: w => ['wtracie notatka justify-self-center text-center text-[13px] text-cichy', <Notatka w={w} />],
  prywatnie: w => ['wtracie prywatnie justify-self-center text-center text-[13px] text-cichy', <Prywatnie w={w} />],
  wiad: (w, kroki) => [RZAD, <Wiadomosc w={w} kroki={kroki} />],
  kroki: w => (w.trwa ? [`kroki ${RZAD}`, <KrokiNaZywo w={w} />] : ['kroki', <Kroki w={w} />]),
  przekazanie: (w, kroki) => [`przekazanie ${RZAD}`, <Przekazanie w={w} kroki={kroki} />],
  pytania: w => (w.odp !== undefined || w.przerwane ? ['ml-14', <Pytania w={w} />] : [RZAD, <Pusty k={w.kto}><Pytania w={w} /></Pusty>]),
  zespol: w => (w.odp !== undefined || w.przerwane ? ['ml-14', <KartaZespolu w={w} />] : [RZAD, <Pusty k={w.kto}><KartaZespolu w={w} /></Pusty>]),
  zgoda: w => (w.przerwane || w.odp !== undefined ? ['zgoda po ml-14 text-[13.5px] text-cichy', `${w.odp === 'zadanie' ? T.pozwolonoNaZadanie : w.odp === true ? T.pozwolono : T.niePozwolono}: ${oCoProsi(w)} (${w.cel})`]
    : [`zgoda ${RZAD}`, <Pusty k={w.kto}><div className={KARTA}><p className="flex items-center gap-2 text-[13.5px] text-cichy"><ShieldQuestion size={16} /><span><Imie k={w.kto} />{T.prosiOZgode}</span></p><h3 className="mt-1.5 text-[17px] leading-snug font-semibold">{T.chce(oCoProsi(w))}</h3><p className={clsx('czytaj mt-1 text-cichy', w.czyn === 'PowerShell' && 'max-h-40 overflow-y-auto rounded-xl bg-najwyzej px-3.5 py-2.5 font-mono text-[13px] whitespace-pre-wrap shadow-[inset_0_0_0_1px_var(--linia)]')}>{w.cel}</p><div className="guziki mt-4 flex flex-wrap gap-2"><button type="button" className="guzik glowny" onClick={() => odpowiedz(w.id, true)}>{T.pozwol}</button>{w.stale && <button type="button" className="naZadanie guzik" onClick={() => odpowiedz(w.id, 'zadanie')}>{T.pozwolNaZadanie}</button>}<button type="button" className="guzik" onClick={() => odpowiedz(w.id, false)}>{T.niePozwalaj}</button></div></div></Pusty>]),
  final: (w, kroki) => [RZAD, <Final w={w} kroki={kroki} />],
  limit: w => { const k = w.kiedy ? new Date(w.kiedy < 1e12 ? w.kiedy * 1000 : w.kiedy) : null; return ['', <Klopot Znak={Clock} tytul={T.limitTytul}>{k ? T.odnowi(termin(k, { weekday: 'long' })) : ''}{T.limitOpis}</Klopot>]; },
  blad: w => ['', w.logowanie ? <Klopot Znak={CircleAlert} tytul={T.logowanieTytul}>{T.wylogowany}<div className="mt-3"><button type="button" className="guzik maly text-tekst" onClick={zaloguj}>{T.zaloguj}</button></div></Klopot> : <Klopot Znak={CircleAlert} tytul={T.przerwaneTytul}>{opisBledu(w)} {T.sprobuj}</Klopot>],
};
const Wpis = memo(function Wpis({ w, kroki }) { const [nowy] = useState(() => swiezy(w)), [kl, tresc] = RYSUJ[w.t](w, kroki); return <li data-id={w.id} data-t={w.t} className={clsx(kl, nowy && 'wjazd')}>{tresc}</li>; });

const Powitanie = () => { const role = uzyj(s => s.role), lista = Object.keys(role).filter(k => !role[k].usuniety); return <div className="pusto mx-auto w-full max-w-[620px] px-6 pb-7 text-center"><div className="mx-auto mb-6 flex flex-wrap justify-center gap-3" style={{ maxWidth: Math.ceil(lista.length / Math.ceil(lista.length / 9)) * 62 }}>{lista.map(k => <Czat key={k} k={k} className="rounded-2xl transition-transform hover:-translate-y-1"><Twarz k={k} stan="skończył" size={50} className="align-bottom" /></Czat>)}</div>
  <h2 className="text-[32px] leading-[1.15] font-semibold tracking-[-.025em] text-balance">{T.powitanie}</h2><p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] text-cichy text-pretty">{T.powitanieOpis}</p></div>; };
/** Pomysły na start: zawsze strona, gra i narzędzie. */
const RODZAJE = [PanelsTopLeft, Gamepad2, SquareCheckBig];
function Pomysly() {
  const [od, setOd] = useState(0);
  return <div id="pomysly" className="mb-auto flex flex-wrap justify-center gap-2 px-7 pb-10">{RODZAJE.map((Z, i) => { const t = T.pomysly[od + i]; return <button key={t} type="button" className="pomysl guzik wjazd" onClick={() => wstaw(t)}><Z size={16} className="text-cichy" />{t}</button>; })}<Podpowiedz t={T.innePomysly}><button type="button" id="innePomysly" className="kolko size-[38px]!" aria-label={T.innePomysly} onClick={() => setOd((od + 3) % T.pomysly.length)}><Shuffle size={17} /></button></Podpowiedz>
    <Podpowiedz t={T.otworzIstniejacyOpis}><button type="button" id="otworzIstniejacy" className="guzik" onClick={otworzIstniejacy}><FolderInput size={16} className="text-cichy" />{T.otworzIstniejacy}</button></Podpowiedz></div>;
}

/** Które wpisy należą do której rozmowy. Rozmowa z agentem to jego część pracy zespołu i to, co napisano mu wprost. */
const PRACA = ['przekazanie', 'kroki', 'wiad', 'zgoda'];
const wRozmowie = (w, czat) => (czat === null ? !w.czat || w.t === 'final'
  : czat === 'planista' ? !w.czat && (w.t !== 'prywatnie' && !PRACA.includes(w.t) || w.kto === 'planista' || w.od === 'planista')
  : w.czat === czat || ((PRACA.includes(w.t) || w.t === 'final') && (w.kto === czat || w.od === czat || w.do === czat)));
/** Skończone kroki chowają się w dymku, którym agent oddał tę pracę. Zwraca: id dymka → kroki oraz id schowanych wpisów.
    Szukanie kończy się na pierwszym dymku tego agenta: starsze zapisy nie mają czasu pracy i ich kroki zostają osobno. */
const autor = w => (w.t === 'przekazanie' ? w.od : w.t === 'wiad' || w.t === 'final' ? w.kto : null);
function scal(lista) {
  const kroki = new Map(), schowane = new Set();
  lista.forEach((w, i) => { if (w.t !== 'kroki' || w.trwa) return;
    for (const n of lista.slice(i + 1)) { if (n.t === 'kroki' && n.kto === w.kto) return; if (autor(n) !== w.kto) continue;
      if (n.trwalo !== undefined && (n.czat ?? null) === (w.czat ?? null) && !kroki.has(n.id)) { kroki.set(n.id, w); schowane.add(w.id); } return; } });
  return { kroki, schowane };
}
/** Karta agenta na początku rozmowy z nim: kim jest, co umie i czym teraz się zajmuje. Poświata ma jego kolor.
    Rozmiar zależy od szerokości karty, nie okna: na szerokiej twarz jest duża, a umiejętności leżą obok niej. Na wąskiej i w niskim oknie wszystko jest mniejsze, a umiejętności schodzą pod twarz. */
function Profil({ k, pusto }) {
  const r = uzyj(s => s.role[k]), s = uzyj(x => x.stan), a = wRundzie(s, k);
  return <li id="profil" className={`ag-${k} @container mb-2 rounded-[22px] px-[22px] py-5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)] [background:radial-gradient(420px_220px_at_60px_40px,color-mix(in_srgb,var(--a)_var(--moc-poswiaty),transparent),transparent),var(--uniesione)]`}>
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 @md:not-niskie:grid-rows-[auto_1fr]"><Twarz k={k} stan={stanAgenta(s, k)} teraz={a?.teraz} size={56} className={clsx('@md:not-niskie:size-21! @md:not-niskie:[&_.blip]:size-21', r.umie.length > 0 && '@md:not-niskie:row-span-2 @md:not-niskie:self-start')} /><div><h2 className="text-[21px] leading-tight font-semibold tracking-[-.02em] wrap-anywhere text-at @md:not-niskie:text-[26px]">{r.nazwa}</h2><p className="mt-1 text-[13.5px] leading-snug text-cichy">{r.opis}</p></div>
      {!r.usuniety && <Podpowiedz t={T.edytujAgenta}><button type="button" id="edytujAgenta" className="kolko self-start" aria-label={T.edytujAgenta} onClick={() => otworzUstawienia('zespol', k)}><PencilLine size={16} /></button></Podpowiedz>}
      {r.umie.length > 0 && <ul className="col-span-full mt-4 flex flex-wrap gap-1.5 @md:not-niskie:col-span-1 @md:not-niskie:col-start-2 @md:not-niskie:mt-3">{r.umie.map(x => <li key={x} className="rounded-full bg-dotyk px-2.5 py-1 text-[13px]">{x}</li>)}</ul>}</div>
    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13.5px]"><div className="flex gap-2"><dt className="text-cichy">{T.teraz_}</dt><dd>{a ? duza(czynnosc(a.teraz)) : T.dolaczy}</dd></div>{a && (a.czas > 900 || a.od) && <div className="flex gap-2"><dt className="text-cichy">{T.czasPracy}</dt><dd><Czas a={a} /></dd></div>}<div className="flex gap-2"><dt className="text-cichy">{T.model}</dt><dd>{r.model}</dd></div></dl>
    {pusto && <p className="mt-4 text-cichy">{T.tuZobaczysz(r.nazwa)}</p>}
  </li>;
}

function Pisze({ ostatni, czat }) {
  const k = uzyj(s => s.mysli), s = uzyj(x => x.stan); if (!k || s.faza !== 'praca' || s.agenci[k]?.stan !== 'pracuje') return null;
  const gdzie = s.czat ?? null;     // rozmowa, w której trwa praca
  if (czat === null ? gdzie !== null : czat === 'planista' ? k !== 'planista' || gdzie !== null : gdzie !== czat && k !== czat) return czat === null ? <li className="wOsobnej flex flex-wrap items-center justify-center gap-x-2 text-[13px] text-cichy"><Twarz k={k} stan="pracuje" teraz={['mysli']} size={20} /><span><Imie k={k} />{T.wOsobnej}</span><button type="button" className="lacze" onClick={() => otworzCzat(gdzie)}>{T.otworzRozmowe}</button></li> : null;
  if (ostatni?.t === 'final' || (ostatni?.t === 'kroki' && ostatni.trwa)) return null;
  return <li className={`pisze ag-${k} ${RZAD} items-center`}><Twarz k={k} stan="pracuje" teraz={['mysli']} size={44} /><Pracuje k={k} co={k === 'planista' ? T.pisze : T.pracujeL} /></li>;
}
/** Do kogo idzie wiadomość: cały zespół albo jeden agent (`k`). To napis, nie przycisk. W niskim oknie znika, wtedy mówi o tym podpowiedź w polu. */
function Zeton({ k }) {
  const sklad = uzyj(s => s.stan.sklad), role = uzyj(s => s.role), n = sklad.length, twarze = k ? [k] : sklad.slice(0, n > 4 ? 3 : 4);
  return <span id="zeton" className="inline-flex max-w-full justify-self-start h-[30px] min-w-0 items-center gap-[7px] rounded-full pr-[11px] pl-[5px] text-[13.5px] shadow-[inset_0_0_0_1px_var(--linia)]"><span className="flex flex-none items-center" aria-hidden="true">{twarze.map(x => <Twarz key={x} k={x} size={20} />)}{!k && n > 4 && <span className="ml-1 text-[12px] text-cichy">+{n - 3}</span>}</span><span className="truncate">{k ? role[k].nazwa : T.calyZespol}</span></span>;
}
export function Rozmowa() {
  const wszystkie = uzyj(s => s.wpisy), aktywny = uzyj(s => s.aktywny), czat = uzyj(s => s.czat), stan = uzyj(s => s.stan), srodek = useRef(), lista = useRef(), tresc = useRef(), pisanie = useRef(), klei = useRef(true), [odklejone, setOdklejone] = useState(false), nowy = aktywny === null && !wszystkie.length, ctrl = uzyj(s => s.ustawienia.wysylanie === 'ctrl'), zdjecia = uzyj(s => s.zdjecia), wybor = useRef(), [nad, setNad] = useState(false), szer = uzyj(s => (s.ustawienia.szeroko ? 1080 : 780));
  const wpisy = useMemo(() => wszystkie.filter(w => RYSUJ[w.t] && wRozmowie(w, czat)), [wszystkie, czat]), { kroki, schowane } = useMemo(() => scal(wpisy), [wpisy]);
  // Rozmowa trzyma się dołu. Dopóki jest w niej sama karta agenta, nic jej nie przewija: otwiera się od góry i zostaje tam, gdzie ustawił ją użytkownik.
  const samaKarta = () => tresc.current.lastElementChild?.id === 'profil';
  const przewin = useCallback(() => { const l = lista.current; if (klei.current && l && !samaKarta()) l.scrollTop = l.scrollHeight; }, []);
  // Pole pływa nad rozmową, więc rozmowa musi znać jego wysokość: tyle miejsca zostaje pod ostatnim wpisem.
  const zmierz = useCallback(() => { srodek.current.style.setProperty('--pole', `${Math.ceil(pisanie.current.getBoundingClientRect().height)}px`); przewin(); }, [przewin]);
  const sprawdz = useCallback(() => setTimeout(() => { const l = lista.current; if (!l) return; klei.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; setOdklejone(!klei.current); }, 60), []);
  const naDol = useCallback(() => { klei.current = true; setOdklejone(false); przewin(); }, [przewin]);
  doDolu.fn = naDol; doDolu.pusc = () => { klei.current = false; sprawdz(); };
  useLayoutEffect(() => { zmierz(); naDol(); if (samaKarta()) lista.current.scrollTop = 0; }, [aktywny, czat, nowy, zmierz, naDol]);
  useEffect(() => { const o = new ResizeObserver(zmierz); o.observe(tresc.current); for (const r of [lista, pisanie]) o.observe(r.current, { box: 'border-box' }); return () => o.disconnect(); }, [zmierz, aktywny, czat]);
  const stoi = ['stop', 'limit', 'blad'].includes(stan.faza), dziala = stan.faza === 'praca', mozna = !czat || stan.sklad.includes(czat);
  // Adresat: agent, z którym się rozmawia, albo jedyny agent projektu. Bez niego wiadomość jest do zespołu.
  const role = uzyj(s => s.role), adresat = czat ?? (aktywny && stan.sklad.length === 1 ? stan.sklad[0] : null), napiszDo = adresat && T.napiszDo(role[adresat]);
  const wyslij = e => { e.preventDefault(); const p = document.getElementById('pole'), t = p.value.trim(); if (!mozna || (!t && !zdjecia.length)) return p.focus(); p.value = ''; naDol(); napisz(t); };
  const maPliki = e => e.dataTransfer?.types.includes('Files');
  return <main ref={srodek} className={clsx('relative flex min-h-0 min-w-0 flex-1 flex-col', nowy && 'overflow-y-auto')} onDragOver={e => { if (maPliki(e)) { e.preventDefault(); setNad(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setNad(false); }} onDrop={e => { if (!maPliki(e)) return; e.preventDefault(); setNad(false); dodajZdjecia([...e.dataTransfer.files]); }}>
    {nad && <div id="upusc" className="pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-linia-mocna bg-[color-mix(in_srgb,var(--okno)_95%,transparent)] text-[17px] font-semibold"><span className="flex items-center gap-2.5"><Paperclip size={22} />{T.upusc}</span></div>}
    <div ref={lista} id="lista" role="log" aria-label={czat ? T.pokazWatek(ktoTo(czat).nazwa) : T.rozmowa} tabIndex={0} className={clsx('flex flex-col outline-none', nowy ? 'mt-auto flex-none pt-4' : 'min-h-0 flex-1 scroll-pb-(--pole) overflow-x-hidden overflow-y-auto overscroll-contain')} onWheel={sprawdz} onPointerUp={sprawdz} onKeyUp={sprawdz} onTouchEnd={sprawdz}>
      {nowy && <Powitanie />}
      <ol ref={tresc} key={`${aktywny}:${czat}`} className="wpisy mx-auto grid w-full gap-5 px-6 pt-[22px] pb-(--pole) empty:p-0" style={{ maxWidth: szer }}>{czat && <Profil k={czat} pusto={!wpisy.length} />}{wpisy.map(w => !schowane.has(w.id) && <Wpis key={w.id} w={w} kroki={kroki.get(w.id)} />)}<Pisze ostatni={wpisy.at(-1)} czat={czat} /></ol>
    </div>
    {/* Na ekranie nowego projektu pole leży w zwykłym układzie. To ten sam element, żeby szkic i fokus nie ginęły przy zmianie projektu. */}
    <div ref={pisanie} id={nowy ? undefined : 'pisanie'} className={nowy ? 'relative px-6 pb-5' : 'pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,var(--okno)_44%)] px-6 pt-6 pb-[18px] niskie:px-3 niskie:pb-2.5'}><div className="relative mx-auto" style={{ maxWidth: nowy ? 780 : szer }}>
      {odklejone && wpisy.length > 0 && <button type="button" id="najnowsze" className="wjazd pointer-events-auto absolute bottom-full left-1/2 mb-2.5 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-najwyzej px-4 text-[13.5px] font-medium whitespace-nowrap shadow-[inset_0_0_0_1px_var(--linia-mocna),0_6px_20px_-6px_rgb(0_0_0/.4)]" onClick={naDol}><ArrowDown size={15} />{T.najnowsze}</button>}
      {!mozna && <p id="nieWZespole" className="pointer-events-auto mx-auto mb-2 w-fit rounded-2xl bg-okno px-3 py-1 text-center text-[13px] text-cichy">{T.nieWZespole}</p>}
      <form id="formularz" onSubmit={wyslij} className="pointer-events-auto rounded-[26px] bg-najwyzej p-3 shadow-[inset_0_1px_0_var(--blask),0_0_0_1px_var(--linia-mocna),0_22px_44px_-18px_var(--cien)] transition-shadow focus-within:shadow-[inset_0_1px_0_var(--blask),0_0_0_1.5px_var(--cichy),0_22px_44px_-18px_var(--cien)] niskie:p-[7px]" onClick={e => { if (!e.target.closest('button, input')) document.getElementById('pole').focus(); }}>
        <input ref={wybor} id="wyborZdjec" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,.txt,.csv,.tsv,.md,.json,.pdf" multiple hidden onChange={e => { dodajZdjecia([...e.target.files]); e.target.value = ''; }} />
        {zdjecia.length > 0 && <ul id="zdjecia" className="mb-1.5 flex max-h-[max(80px,14vh)] flex-wrap gap-2 overflow-y-auto px-2 pt-1.5 pb-2">{zdjecia.map(z => <li key={z.id} className="relative">{z.mini ? <img src={z.mini} alt={z.nazwa} className="size-16 rounded-xl object-cover shadow-[inset_0_0_0_1px_var(--linia)]" /> : <span className="plik flex h-16 max-w-52 items-center gap-2.5 rounded-xl bg-dotyk pr-5 pl-3 text-[13px]" title={z.nazwa}><FileText size={18} className="flex-none text-cichy" /><span className="line-clamp-2 wrap-anywhere">{z.nazwa}</span></span>}<button type="button" aria-label={T.usunZdjecie(z.nazwa)} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-pelny text-na-pelnym" onClick={() => usunZdjecie(z.id)}><X size={13} strokeWidth={2.6} /></button></li>)}</ul>}
        {/* Dwa rzędy, a w niskim oknie jeden. `reading-flow` prowadzi Tab tak, jak widać, bo przycisk zdjęć stoi wtedy przed polem. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-[13px] pt-[3px] niskie:items-end niskie:gap-x-1.5 niskie:pt-0 niskie:[reading-flow:grid-rows]">
          <textarea id="pole" rows={1} maxLength={4000} autoComplete="off" disabled={!mozna} aria-label={napiszDo ?? T.wiadomosc} placeholder={!aktywny ? T.naPrzyklad : napiszDo ?? T.napisz} className="max-h-[min(160px,20vh)] col-span-full w-full min-w-0 resize-none bg-transparent px-1.5 leading-6 outline-none placeholder:text-cichy niskie:col-span-1 niskie:col-start-2 niskie:row-start-1 niskie:my-2 niskie:px-0" onPaste={e => { const p = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (p.length) { e.preventDefault(); dodajZdjecia(p); } }} onKeyDown={e => { if (e.key === 'Enter' && (ctrl ? e.ctrlKey : !e.shiftKey) && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} />
          <Podpowiedz t={T.dodajZdjecia} side="top"><button type="button" id="dodajZdjecia" className="kolko niskie:col-start-1 niskie:row-start-1 niskie:mb-1" aria-label={T.dodajZdjecia} onClick={() => wybor.current.click()}><Paperclip size={18} /></button></Podpowiedz>
          <div className="flex min-w-0 items-center gap-1.5 niskie:hidden">{!nowy && <Zeton k={adresat} />}<WyborModelu k={czat} /></div>
          <button type="button" id="stop" hidden={!dziala && !stoi} className={clsx('guzik col-start-3 niskie:row-start-1 niskie:mb-px', stoi && 'glowny')} onClick={stopWznow}>{stoi ? <Play size={14} fill="currentColor" /> : <Square size={12} fill="currentColor" />}<span id="stopTekst">{stoi ? T.wznow : T.stop}</span></button>
          <button id="wyslij" aria-label={T.wyslij} disabled={!mozna} className={clsx('col-start-4 grid size-10 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-40 niskie:row-start-1', stoi ? 'bg-dotyk text-tekst' : 'bg-pelny text-na-pelnym')}><ArrowUp size={19} strokeWidth={2.4} /></button>
        </div></form></div></div>
    {nowy && <Pomysly />}
  </main>;
}
