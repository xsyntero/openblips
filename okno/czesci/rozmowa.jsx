// Środek: wspólna rozmowa zespołu.
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronRight, CircleAlert, Clock, FolderOpen, Gamepad2, History, ImagePlus, MousePointerClick, PanelsTopLeft, Play, ShieldQuestion, Shuffle, Square, SquareCheckBig, Undo2, X } from 'lucide-react';
import { uzyj, napisz, odpowiedz, podglad, pliki, stopWznow, zaloguj, fokus, dodajZdjecia, usunZdjecie, wrocDoWersji } from '../dane.js';
import { czynnosc, duza, ktoTo, godzina, chwila, lokal, T } from '../teksty.js';
import { clsx, Imie, PIGULKA, Podpowiedz, Twarz, ZnakKroku } from './podstawy.jsx';
import { Watek } from './zespol.jsx';

const doDolu = { fn: () => {} };
const swiezy = w => Date.now() - w.czas < 3000;
const Lista = ({ t, ok, zle }) => <ul className="mt-2 grid gap-1.5">{t.map((x, i) => <li key={i} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">{ok ? <Check size={16} strokeWidth={2.6} className="mt-[3px] text-dobrze" /> : <i className={clsx('mt-[9px] ml-1 size-1.5 rounded-full', zle ? 'bg-zle' : 'bg-cichy')} />}<span>{x}</span></li>)}</ul>;
const Wiad = ({ w, swietuje, children }) => <><Watek k={w.kto} className="mt-0.5 self-start rounded-xl"><Twarz k={w.kto} stan="czeka" size={36} swietuje={swietuje} /></Watek><div className="min-w-0"><p className="mb-0.5 flex items-baseline gap-2"><Watek k={w.kto} className="hover:underline"><Imie k={w.kto} /></Watek><time className="text-xs text-cichy">{godzina(w.czas)}</time></p><div className="czytaj">{children}</div></div></>;
const Pusty = ({ k, children }) => <><span className="mt-0.5"><Twarz k={k} stan="pyta" size={36} /></span><div className="min-w-0">{children}</div></>;
const KARTA = 'karta rounded-3xl bg-uniesione p-5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]', RZAD = 'grid grid-cols-[36px_minmax(0,1fr)] gap-x-3';

function Pytania({ w }) {
  const [wyb, setWyb] = useState(() => w.pytania.map(() => 'za')), [wl, setWl] = useState({}), [poszlo, setPoszlo] = useState(false);
  if (w.odp !== undefined || w.przerwane) return <div className="karta po rounded-2xl border border-linia px-4 py-3 text-[13.5px]">{w.pytania.map((p, i) => <p key={i} className="flex flex-wrap justify-between gap-x-6 py-0.5"><span className="text-cichy">{p.pytanie}</span>{Array.isArray(w.odp) && <b className="font-medium">{w.odp[i] ?? T.wybierz}</b>}</p>)}</div>;
  const wyslij = e => { e.preventDefault(); setPoszlo(true); doDolu.fn(); odpowiedz(w.id, w.pytania.map((p, i) => (typeof wyb[i] === 'number' ? p.odpowiedzi[wyb[i]] : wyb[i] === 'inna' ? wl[i]?.trim() || null : null))); };
  return <div className={KARTA}><form onSubmit={wyslij} className="grid gap-5">{w.pytania.map((p, i) => <fieldset key={i} className="min-w-0"><legend className="mb-2.5 text-[15.5px] font-semibold">{p.pytanie}</legend>
    <div className="flex flex-wrap gap-2">{[...p.odpowiedzi.map((o, n) => [n, o]), ['za', T.wybierz], ['inna', T.inna]].map(([v, o]) => <label key={v} className="cursor-pointer"><input type="radio" className="peer sr-only" name={`${w.id}-${i}`} checked={wyb[i] === v} onChange={() => setWyb(x => x.with(i, v))} /><span className={PIGULKA}>{o}</span></label>)}</div>
    {wyb[i] === 'inna' && <input autoFocus maxLength={300} aria-label={T.wlasna(p.pytanie)} placeholder={T.twoja} className="mt-2.5 h-10 w-full rounded-xl bg-okno px-3.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] outline-none focus:shadow-[inset_0_0_0_1.5px_var(--tekst)]" value={wl[i] ?? ''} onChange={e => setWl({ ...wl, [i]: e.target.value })} />}</fieldset>)}
    <button type="submit" className="guzik glowny justify-self-start" disabled={poszlo}>{T.dalej}</button></form></div>;
}
function KartaZespolu({ w }) {
  const role = uzyj(s => s.role), [zmiana, setZmiana] = useState(false), [poszlo, setPoszlo] = useState(false), [wyb, setWyb] = useState(() => w.etapy.filter(e => e.wlaczona).map(e => e.rola));
  if (w.przerwane || typeof w.odp === 'string') return <p className="text-[13.5px] text-cichy">{w.przerwane ? T.propozycjaPrzerwana : T.poprawiaPlan}</p>;
  if (w.odp) return <div className="karta po flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-linia px-4 py-3">{['planista', ...w.etapy.filter(e => !e.opcja || w.odp.includes(e.rola)).map(e => e.rola)].map(k => <span key={k} className="flex items-center gap-2 text-[13.5px]"><Twarz k={k} size={22} />{role[k].nazwa}</span>)}</div>;
  const widoczne = [{ rola: 'planista' }, ...w.etapy].filter(e => zmiana || !e.opcja || wyb.includes(e.rola));
  return <div className={KARTA}><h3 className="text-[19px] leading-snug font-semibold tracking-[-.01em]">{T.takiZespol}</h3>{w.typ === 'inne' && <p className="uwaga mt-1.5 text-cichy">{T.uwagaInne}</p>}
    <ol className="mt-3 grid gap-1.5">{w.plan.map((x, i) => <li key={i} className="grid grid-cols-[20px_minmax(0,1fr)] gap-1"><span className="text-cichy tabular-nums">{i + 1}.</span>{x}</li>)}</ol>
    <ul className="sklad mt-4 grid gap-1 border-t border-linia pt-3">{widoczne.map(e => { const wl = !e.opcja || wyb.includes(e.rola); return <li key={e.rola}><label className={clsx('flex items-center gap-3.5 rounded-2xl py-1.5', zmiana && e.opcja && 'cursor-pointer', !wl && 'opacity-45')}><Twarz k={e.rola} size={38} znak /><span className="min-w-0 flex-1"><Imie k={e.rola} /><span className="block text-[13.5px] leading-snug text-cichy">{role[e.rola].opis}</span></span>{zmiana && e.opcja && <input type="checkbox" className="size-[18px] accent-[var(--pelny)]" aria-label={role[e.rola].nazwa} checked={wl} onChange={() => setWyb(x => (wl ? x.filter(y => y !== e.rola) : [...x, e.rola]))} />}</label></li>; })}</ul>
    <div className="mt-4 flex items-center gap-5"><button type="button" className="guzik glowny" disabled={poszlo} onClick={() => { setPoszlo(true); doDolu.fn(); odpowiedz(w.id, wyb); }}>{T.zaczynamy}</button>{!zmiana && <button type="button" className="lacze" onClick={() => setZmiana(true)}>{T.zmienZespol}</button>}</div></div>;
}
function Przekazanie({ w, stare }) {
  return <><p className="kto flex flex-wrap items-center gap-x-3 gap-y-1"><span className="flex items-center gap-1.5"><Watek k={w.od} className="rounded-lg"><Twarz k={w.od} size={28} /></Watek>{w.poprawka ? <Undo2 size={17} className="text-cichy" /> : <ArrowRight size={17} className="text-cichy" />}<Watek k={w.do} className="rounded-lg"><Twarz k={w.do} size={28} /></Watek></span><span><Imie k={w.od} />{w.poprawka ? T.odeslal : w.od === 'planista' ? T.przekazal : T.oddal}<Imie k={w.do} forma="komu" /></span></p>
    <div className={clsx('kartka czytaj mt-2.5 rounded-2xl px-[18px] py-4 transition-colors duration-500', stare ? 'bg-dotyk' : 'bg-uniesione shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia-mocna)]')}><h3 className="text-base leading-snug font-semibold">{w.tytul ?? T.doPoprawki(w.punkty.length)}</h3>{(w.skrot || w.opis) && <p className="mt-1 text-cichy">{w.skrot || w.opis}</p>}
      {w.punkty?.length > 0 && (w.poprawka ? <Lista t={w.punkty} zle /> : <details className="group mt-2.5 text-[13.5px]"><summary className="inline-flex items-center gap-1.5 text-cichy hover:text-tekst"><ChevronRight size={14} className="transition-transform group-open:rotate-90" />{T.gotoweGdy(w.punkty.length)}</summary><Lista t={w.punkty} /></details>)}</div></>;
}
const Kroki = ({ w }) => <details className="group ml-12 text-[13.5px]"><summary className="inline-flex max-w-full items-center gap-2 rounded-full py-1 text-cichy hover:text-tekst" onClick={() => doDolu.pusc?.()}><ChevronRight size={14} className="flex-none transition-transform group-open:rotate-90" /><span className="flex-none"><Imie k={w.kto} className="font-medium" />: {w.lista.length ? T.kroki(w.lista.length) : T.zaczyna}</span>{w.trwa && w.teraz && <span className="biezacy zywy truncate">{czynnosc(w.teraz)}</span>}</summary>
  <ul className="mt-1.5 mb-1 ml-1.5 grid gap-1.5 border-l-2 border-linia pl-4">{w.lista.map((x, i) => <li key={i} className="flex items-start gap-2.5"><ZnakKroku t={x} className="mt-[3px] flex-none text-cichy" />{duza(czynnosc(x, true))}</li>)}</ul></details>;
const wstaw = t => { const p = document.getElementById('pole'); p.value = t; fokus(); };
function Final({ w }) {
  const ostatni = uzyj(s => s.stan.faza === 'wolne' && s.wpisy.at(-1)?.id === w.id), powrot = uzyj(s => s.stan.faza !== 'praca' && !!s.stan.wersje?.includes(w.id) && s.stan.obecna !== w.id);
  const obejrzyj = T.podglad[w.podglad] ?? (w.podglad || T.podglad.inne), [swiezo] = useState(() => swiezy(w)), [trwa, setTrwa] = useState(swiezo); useEffect(() => { if (trwa) { const t = setTimeout(() => setTrwa(false), 6000); return () => clearTimeout(t); } }, [trwa]);
  return <Wiad w={w} swietuje={trwa}><div className="final mt-2 overflow-hidden rounded-3xl bg-uniesione shadow-[inset_0_0_0_1px_var(--linia-mocna)]">{w.miniatura && <button type="button" className="block w-full overflow-hidden border-b border-linia" aria-label={obejrzyj} onClick={podglad}><img src={w.miniatura} alt={T.miniatura} className="aspect-[16/9] w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]" /></button>}
    <div className="p-5"><p className="text-[16.5px] leading-snug font-medium">{w.tekst}</p><Lista t={w.zrobione} ok />{w.uwagi?.length > 0 && <div className="mt-4 text-[13.5px] text-cichy"><b className="font-medium text-tekst">{T.wartoWiedziec}</b><Lista t={w.uwagi} /></div>}
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="guzik glowny" onClick={podglad}><Play size={15} fill="currentColor" />{obejrzyj}</button><button type="button" className="guzik" onClick={() => pliki()}><FolderOpen size={16} />{T.pokazPliki}</button>{powrot && <button type="button" className="wersja guzik" onClick={() => wrocDoWersji(w.id)}><History size={16} />{T.wrocDoWersji}</button>}</div></div></div>
    {ostatni && w.nastepne?.length > 0 && <div className="nastepne mt-4"><p className="mb-2 text-[13.5px] text-cichy">{T.coDalej}</p><div className="flex flex-wrap gap-2">{w.nastepne.map(t => <button key={t} type="button" className={`${PIGULKA} text-left`} onClick={() => wstaw(t)}>{t}</button>)}</div></div>}</Wiad>;
}
/** Wiadomość użytkownika: wskazane miejsce, zdjęcia i tekst. */
const Moja = ({ w }) => <>{w.cel !== undefined && <span className="mb-1 flex items-center gap-1.5 text-[13px] text-cichy"><MousePointerClick size={14} className="flex-none" />{T.wskazane(w.cel)}</span>}
  {w.zdjecia?.length > 0 && <span className={clsx('flex flex-wrap justify-end gap-1.5', w.tekst && 'mb-2')}>{w.zdjecia.map(z => (z.mini ? <img key={z.plik} src={z.mini} alt={T.zdjecie} title={z.plik} className="size-24 rounded-xl object-cover" /> : <span key={z.plik} className="text-[13px] text-cichy">{z.plik}</span>))}</span>}{w.tekst}</>;
function Powrot({ w }) {
  const mozna = uzyj(s => s.stan.faza !== 'praca' && s.wpisy.at(-1)?.id === w.id && !!s.stan.wersje?.includes(w.przed));
  return <><History size={14} className="mr-1.5 inline align-[-2px]" />{w.cofniete ? T.cofnietoPowrot : T.przywroconoWersje(chwila(w.z))}{mozna && <button type="button" className="cofnijWersje lacze ml-2" onClick={() => wrocDoWersji(w.przed)}>{T.cofnij}</button>}</>;
}
const Klopot = ({ Znak, tytul, children }) => <div className="blad flex gap-3.5 rounded-2xl bg-uniesione p-4 shadow-[inset_0_0_0_1px_var(--linia-mocna)]"><Znak size={20} className="mt-0.5 flex-none text-zle" /><div className="czytaj min-w-0"><b className="font-semibold">{tytul}</b><div className="text-cichy">{children}</div></div></div>;

const opisBledu = w => { const b = T.blad[w.kod]; return typeof b === 'function' ? b(ktoTo(w.arg)) : b ?? w.tekst; };
const RYSUJ = {
  ja: w => ['odemnie max-w-[82%] justify-self-end whitespace-pre-line czytaj rounded-[20px] rounded-br-md bg-moj px-4 py-2.5', <Moja w={w} />],
  wersja: w => ['wtracie justify-self-center text-center text-[13px] text-cichy', <Powrot w={w} />],
  info: w => ['wtracie justify-self-center text-center text-[13px] text-cichy text-balance', T.info[w.kod] ?? w.tekst],
  wiad: w => [RZAD, <Wiad w={w}><p className="whitespace-pre-line">{w.tekst.split(/\*\*(.+?)\*\*/).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}</p>{w.punkty?.length > 0 && <Lista t={w.punkty} ok={w.ok} zle={!w.ok} />}</Wiad>],
  kroki: w => ['kroki', <Kroki w={w} />],
  przekazanie: (w, stare) => [clsx('przekazanie mt-3', stare && 'oddane'), <Przekazanie w={w} stare={stare} />],
  pytania: w => (w.odp !== undefined || w.przerwane ? ['ml-12', <Pytania w={w} />] : [RZAD, <Pusty k={w.kto}><Pytania w={w} /></Pusty>]),
  zespol: w => (w.odp !== undefined || w.przerwane ? ['ml-12', <KartaZespolu w={w} />] : [RZAD, <Pusty k={w.kto}><KartaZespolu w={w} /></Pusty>]),
  zgoda: w => (w.przerwane || w.odp !== undefined ? ['zgoda po ml-12 text-[13.5px] text-cichy', `${w.odp === true ? T.pozwolono : T.niePozwolono}: ${T.zgody[w.czyn] ?? w.co} (${w.cel})`]
    : [`zgoda ${RZAD}`, <Pusty k={w.kto}><div className={KARTA}><p className="flex items-center gap-2 text-[13.5px] text-cichy"><ShieldQuestion size={16} /><span><Imie k={w.kto} />{T.prosiOZgode}</span></p><h3 className="mt-1.5 text-[17px] leading-snug font-semibold">{T.chce(T.zgody[w.czyn] ?? w.co)}</h3><p className="czytaj mt-1 text-cichy">{w.cel}</p><div className="guziki mt-4 flex gap-2"><button type="button" className="guzik glowny" onClick={() => odpowiedz(w.id, true)}>{T.pozwol}</button><button type="button" className="guzik" onClick={() => odpowiedz(w.id, false)}>{T.niePozwalaj}</button></div></div></Pusty>]),
  final: w => [RZAD, <Final w={w} />],
  limit: w => { const k = w.kiedy ? new Date(w.kiedy < 1e12 ? w.kiedy * 1000 : w.kiedy) : null; return ['', <Klopot Znak={Clock} tytul={T.limitTytul}>{k ? T.odnowi(k.toLocaleString(lokal, { weekday: 'long', hour: 'numeric', minute: '2-digit' })) : ''}{T.limitOpis}</Klopot>]; },
  blad: w => ['', w.logowanie ? <Klopot Znak={CircleAlert} tytul={T.logowanieTytul}>{T.wylogowany}<div className="mt-3"><button type="button" className="guzik maly text-tekst" onClick={zaloguj}>{T.zaloguj}</button></div></Klopot> : <Klopot Znak={CircleAlert} tytul={T.przerwaneTytul}>{opisBledu(w)} {T.sprobuj}</Klopot>],
};
const Wpis = memo(function Wpis({ w, stare }) { const [nowy] = useState(() => swiezy(w)), [kl, tresc] = RYSUJ[w.t](w, stare); return <li data-id={w.id} data-t={w.t} className={clsx(kl, nowy && 'wjazd')}>{tresc}</li>; });

const Powitanie = () => { const role = uzyj(s => s.role); return <div className="pusto mx-auto w-full max-w-[620px] px-6 pb-7 text-center"><div className="mb-6 flex flex-wrap justify-center gap-3">{Object.keys(role).filter(k => !role[k].usuniety).map(k => <Watek key={k} k={k} className="rounded-2xl transition-transform hover:-translate-y-1"><Twarz k={k} stan="skończył" size={50} className="align-bottom" /></Watek>)}</div>
  <h2 className="text-[32px] leading-[1.15] font-semibold tracking-[-.025em] text-balance">{T.powitanie}</h2><p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] text-cichy text-pretty">{T.powitanieOpis}</p></div>; };
/** Pomysły na start: zawsze strona, gra i narzędzie. */
const RODZAJE = [PanelsTopLeft, Gamepad2, SquareCheckBig];
function Pomysly() {
  const [od, setOd] = useState(0);
  return <div id="pomysly" className="mb-auto flex flex-wrap justify-center gap-2 px-7 pb-10">{RODZAJE.map((Z, i) => { const t = T.pomysly[od + i]; return <button key={t} type="button" className="pomysl guzik wjazd" onClick={() => wstaw(t)}><Z size={16} className="text-cichy" />{t}</button>; })}<Podpowiedz t={T.innePomysly}><button type="button" id="innePomysly" className="kolko size-[38px]!" aria-label={T.innePomysly} onClick={() => setOd((od + 3) % T.pomysly.length)}><Shuffle size={17} /></button></Podpowiedz></div>;
}

function Pisze({ ostatni }) {
  const k = uzyj(s => s.mysli), s = uzyj(x => x.stan); if (!k || s.faza !== 'praca' || s.agenci[k]?.stan !== 'pracuje' || ostatni?.t === 'final' || (ostatni?.t === 'kroki' && ostatni.trwa)) return null;
  return <li className={`pisze ag-${k} ${RZAD} items-center`}><Twarz k={k} stan="pracuje" teraz={['mysli']} size={36} /><p className="flex items-center gap-2.5 text-cichy"><Imie k={k} />{k === 'planista' ? T.pisze : T.pracujeL}<span className="kropki"><i /><i /><i /></span></p></li>;
}
export function Rozmowa() {
  const wpisy = uzyj(s => s.wpisy), aktywny = uzyj(s => s.aktywny), stan = uzyj(s => s.stan), lista = useRef(), tresc = useRef(), klei = useRef(true), [odklejone, setOdklejone] = useState(false), nowy = aktywny === null && !wpisy.length, ctrl = uzyj(s => s.ustawienia.wysylanie === 'ctrl'), zdjecia = uzyj(s => s.zdjecia), wybor = useRef(), [nad, setNad] = useState(false);
  const przewin = useCallback(() => { if (klei.current && lista.current) lista.current.scrollTop = lista.current.scrollHeight; }, []);
  const sprawdz = useCallback(() => setTimeout(() => { const l = lista.current; if (!l) return; klei.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; setOdklejone(!klei.current); }, 60), []);
  const naDol = useCallback(() => { klei.current = true; setOdklejone(false); przewin(); }, [przewin]);
  doDolu.fn = naDol; doDolu.pusc = () => { klei.current = false; sprawdz(); };
  useLayoutEffect(naDol, [aktywny, naDol]);
  useEffect(() => { const o = new ResizeObserver(przewin); o.observe(tresc.current); o.observe(lista.current); return () => o.disconnect(); }, [przewin, aktywny]);
  const granica = wpisy.findLastIndex(w => w.t === 'przekazanie' || w.t === 'final'), stoi = ['stop', 'limit', 'blad'].includes(stan.faza), dziala = stan.faza === 'praca';
  const wyslij = e => { e.preventDefault(); const p = document.getElementById('pole'), t = p.value.trim(); if (!t && !zdjecia.length) return p.focus(); p.value = ''; naDol(); napisz(t); };
  const maPliki = e => e.dataTransfer?.types.includes('Files');
  return <main className={clsx('relative flex min-h-0 min-w-0 flex-1 flex-col', nowy && 'overflow-y-auto')} onDragOver={e => { if (maPliki(e)) { e.preventDefault(); setNad(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setNad(false); }} onDrop={e => { if (!maPliki(e)) return; e.preventDefault(); setNad(false); dodajZdjecia([...e.dataTransfer.files]); }}>
    {nad && <div id="upusc" className="pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-linia-mocna bg-[color-mix(in_srgb,var(--okno)_95%,transparent)] text-[17px] font-semibold"><span className="flex items-center gap-2.5"><ImagePlus size={22} />{T.upusc}</span></div>}
    <div ref={lista} id="lista" role="log" aria-label={T.rozmowa} tabIndex={0} className={clsx('flex flex-col outline-none', nowy ? 'mt-auto flex-none pt-4' : 'min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain')} onWheel={sprawdz} onPointerUp={sprawdz} onKeyUp={sprawdz} onTouchEnd={sprawdz}>
      {nowy && <Powitanie />}
      <ol ref={tresc} key={aktywny} className="wpisy mx-auto grid w-full max-w-[776px] gap-4 px-7 pt-5 pb-7 empty:p-0">{wpisy.map((w, i) => <Wpis key={w.id} w={w} stare={i < granica} />)}<Pisze ostatni={wpisy.at(-1)} /></ol>
    </div>
    <div className="relative px-7 pb-5"><div className="relative mx-auto max-w-[720px]">
      {odklejone && <button type="button" id="najnowsze" className="wjazd absolute -top-12 left-1/2 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-najwyzej px-4 text-[13.5px] font-medium shadow-[inset_0_0_0_1px_var(--linia-mocna),0_6px_20px_-6px_rgb(0_0_0/.4)]" onClick={naDol}><ArrowDown size={15} />{T.najnowsze}</button>}
      <form id="formularz" onSubmit={wyslij} className="rounded-[26px] bg-uniesione p-[7px] shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia-mocna)] transition-shadow focus-within:shadow-[inset_0_0_0_1.5px_var(--cichy)]" onClick={e => { if (e.target === e.currentTarget) document.getElementById('pole').focus(); }}>
        {zdjecia.length > 0 && <ul id="zdjecia" className="flex flex-wrap gap-2 px-2 pt-1.5 pb-2">{zdjecia.map(z => <li key={z.id} className="relative"><img src={z.mini} alt={z.nazwa} className="size-16 rounded-xl object-cover shadow-[inset_0_0_0_1px_var(--linia)]" /><button type="button" aria-label={T.usunZdjecie(z.nazwa)} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-pelny text-na-pelnym" onClick={() => usunZdjecie(z.id)}><X size={13} strokeWidth={2.6} /></button></li>)}</ul>}
        <div className="flex items-end gap-1.5">
        <input ref={wybor} id="wyborZdjec" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp" multiple hidden onChange={e => { dodajZdjecia([...e.target.files]); e.target.value = ''; }} />
        <Podpowiedz t={T.dodajZdjecia} side="top"><button type="button" id="dodajZdjecia" className="kolko mb-[3px]" aria-label={T.dodajZdjecia} onClick={() => wybor.current.click()}><ImagePlus size={18} /></button></Podpowiedz>
        <textarea id="pole" rows={1} maxLength={4000} autoComplete="off" aria-label={T.wiadomosc} placeholder={aktywny ? T.napisz : T.naPrzyklad} className="my-[7px] max-h-40 min-w-0 flex-1 resize-none bg-transparent leading-6 outline-none placeholder:text-cichy" onPaste={e => { const p = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (p.length) { e.preventDefault(); dodajZdjecia(p); } }} onKeyDown={e => { if (e.key === 'Enter' && (ctrl ? e.ctrlKey : !e.shiftKey) && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} />
        <button type="button" id="stop" hidden={!dziala && !stoi} className={clsx('guzik flex-none', stoi && 'glowny')} onClick={stopWznow}>{stoi ? <Play size={14} fill="currentColor" /> : <Square size={12} fill="currentColor" />}<span id="stopTekst">{stoi ? T.wznow : T.stop}</span></button>
        <button id="wyslij" aria-label={T.wyslij} className={clsx('grid size-[38px] flex-none place-items-center rounded-full transition-transform active:scale-95', stoi ? 'bg-dotyk text-tekst' : 'bg-pelny text-na-pelnym')}><ArrowUp size={19} strokeWidth={2.4} /></button>
      </div></form></div></div>
    {nowy && <Pomysly />}
  </main>;
}
