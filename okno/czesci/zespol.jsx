// Prawa kolumna: kto jest w zespole, kto trzyma pałeczkę i wątek każdego agenta.
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, FileText, PencilLine, UsersRound, X } from 'lucide-react';
import { uzyj, ustaw, otworzUstawienia, zmienSklad } from '../dane.js';
import { czynnosc, duza, godzina, T } from '../teksty.js';
import { clsx, Czas, Imie, Okienko, Podpowiedz, Twarz, znakAgenta, ZnakKroku } from './podstawy.jsx';

const ostatnieKroki = (wpisy, k) => wpisy.findLast(w => w.t === 'kroki' && w.kto === k);
const otworzWatek = k => ustaw({ watek: k, panel: true });
export const Watek = ({ k, children, className }) => { const nazwa = uzyj(s => s.role[k].nazwa), t = T.pokazWatek(nazwa); return <button type="button" className={className} aria-label={t} title={t} onClick={() => otworzWatek(k)}>{children}</button>; };

function Karta({ k, s, dalej, poznaj }) {
  const r = uzyj(x => x.role[k]), wpisy = uzyj(x => x.wpisy), a = s.agenci[k] ?? { stan: 'czeka', teraz: r.opis };
  const czynny = a.stan === 'pracuje' || a.stan === 'pyta', ma = s.ma === k, po = s.zrobione.includes(k) && !ma, kr = czynny ? ostatnieKroki(wpisy, k) : null, ostatnie = kr?.trwa ? kr.lista.slice(-3) : [];
  return <li className={clsx(`stacja ag-${k} relative`, ma && 'ma', po && 'po')}>
    {dalej && <span className="absolute top-[62px] -bottom-3 left-[33px] w-[3px] overflow-hidden rounded-full bg-linia"><motion.i className="block size-full origin-top rounded-full bg-a" initial={false} animate={{ scaleY: po ? 1 : 0 }} transition={{ duration: .7, ease: [.3, .7, .2, 1] }} /></span>}
    <button type="button" className={clsx('agent group grid w-full grid-cols-[46px_minmax(0,1fr)] gap-x-3.5 rounded-2xl p-3 text-left transition-colors', czynny ? 'bg-uniesione shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]' : 'hover:bg-dotyk')} aria-label={T.kartaAgenta(r.nazwa, T.stan[a.stan])} onClick={() => otworzWatek(k)}>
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

function Sklad() {
  const s = uzyj(x => x.stan), role = uzyj(x => x.role), nowy = uzyj(x => x.aktywny === null), [zmiana, setZmiana] = useState(false), sklad = nowy ? Object.keys(role).filter(k => !role[k].usuniety) : s.sklad, gotowe = sklad.filter(k => s.zrobione.includes(k) && s.ma !== k).length;
  return <div className="px-3 pb-4">
    {!nowy && s.sklad.length > 1 && <div className="px-3 pb-3"><div className="flex gap-1" aria-hidden="true">{sklad.map(k => <i key={k} className={`ag-${k} h-1.5 flex-1 overflow-hidden rounded-full bg-linia`}><motion.i className="block size-full origin-left rounded-full bg-a" initial={false} animate={{ scaleX: s.zrobione.includes(k) && s.ma !== k ? 1 : s.ma === k ? .45 : 0 }} transition={{ duration: .6 }} /></i>)}</div><p className="mt-2 text-[13px] text-cichy">{gotowe === sklad.length ? T.etapyWszystkie : T.etapy(gotowe, sklad.length)}</p></div>}
    {nowy && <p className="px-3 pb-3 text-[13.5px] text-cichy">{T.wybierzeZNich}</p>}
    <ul className="grid gap-1.5">{sklad.map((k, i) => <Karta key={k} k={k} s={s} poznaj={nowy} dalej={!nowy && i < sklad.length - 1} />)}</ul>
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

/** Długi opis pokazuje trzy linijki; kliknięcie rozwija resztę. */
function Skrot({ t }) {
  const [caly, setCaly] = useState(false), dlugi = t.length > 150;
  return <p className="mt-0.5 text-[13.5px] text-cichy"><span className={clsx(dlugi && !caly && 'line-clamp-3')}>{t}</span>{dlugi && <button type="button" className="lacze mt-0.5 text-[13px]" onClick={() => setCaly(!caly)}>{caly ? T.zwin : T.czytajCalosc}</button>}</p>;
}
const KrokiListy = ({ w }) => <ul className="mt-1.5 grid gap-1.5 text-[13.5px]">{w.lista.map((t, i) => <li key={i} className="flex items-start gap-2.5"><ZnakKroku t={t} className="mt-[3px] flex-none text-cichy" />{duza(czynnosc(t, true))}</li>)}{w.trwa && w.teraz && <li className="flex items-start gap-2.5"><ZnakKroku t={w.teraz} className="mt-[3px] flex-none text-at" /><span className="zywy">{duza(czynnosc(w.teraz))}</span></li>}</ul>;
const Zadanie = ({ w, k }) => { const dostal = w.do === k; return <><p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-cichy">{dostal ? <>{w.poprawka ? T.dostalPoprawke : T.dostalZadanie} <Imie k={w.od} /></> : <>{w.poprawka ? T.odeslalPoprawke : T.przekazalDalej} <ArrowRight size={13} /> <Imie k={w.do} /></>}</p>
  <p className="mt-0.5 font-medium">{w.tytul ?? T.doPoprawki(w.punkty.length)}</p>{(w.skrot || w.opis) && <Skrot t={w.skrot || w.opis} />}{w.poprawka && w.punkty?.length > 0 && <ul className="mt-2 grid gap-1 text-[13.5px]">{w.punkty.map((x, i) => <li key={i} className="flex gap-2"><i className="mt-2 size-1.5 flex-none rounded-full bg-a" />{x}</li>)}</ul>}</>; };
const WPIS = {
  przekazanie: (w, k) => <Zadanie w={w} k={k} />,
  kroki: w => (w.trwa || w.lista.length < 5 ? <><p className="text-[13px] text-cichy">{w.lista.length ? T.wykonal(w.lista.length) : T.zaczynaD}</p><KrokiListy w={w} /></> : <details className="group"><summary className="inline-flex items-center gap-1.5 text-[13px] text-cichy hover:text-tekst">{T.wykonal(w.lista.length)}<ChevronRight size={14} className="transition-transform group-open:rotate-90" /></summary><KrokiListy w={w} /></details>),
  wiad: w => <p>{w.tekst}</p>,
  pytania: w => <><p className="text-[13px] text-cichy">{T.zapytal}</p>{w.pytania.map((p, i) => <p key={i} className="mt-0.5">{p.pytanie}{Array.isArray(w.odp) && <span className="block text-cichy">{w.odp[i] ?? T.wybierz}</span>}</p>)}</>,
  zespol: w => <><p className="text-[13px] text-cichy">{T.zaproponowal}</p><ul className="mt-1 grid gap-0.5">{w.plan.map((x, i) => <li key={i}>{x}</li>)}</ul></>,
  zgoda: w => <p>{T.poprosilO(T.zgody[w.czyn] ?? w.co)} {w.odp === true ? `${T.pozwolono}.` : w.odp === false ? `${T.niePozwolono}.` : ''}</p>,
  final: w => <><p className="text-[13px] text-cichy">{T.ogloszony}</p><p className="mt-0.5">{w.tekst}</p></>,
};
function WatekAgenta({ k }) {
  const r = uzyj(s => s.role[k]), a = uzyj(s => s.stan.agenci[k]), wszystkie = uzyj(s => s.wpisy), wpisy = wszystkie.filter(w => WPIS[w.t] && (w.kto === k || w.od === k || w.do === k)), Z = znakAgenta(k);
  return <div className={`ag-${k} px-4 pb-6`} id="watek">
    <div className="flex items-center gap-4 pb-4"><Twarz k={k} stan={a?.stan ?? 'czeka'} teraz={a?.teraz} size={68} /><div className="min-w-0"><h2 className="text-[21px] leading-tight font-semibold tracking-[-.015em] text-at">{r.nazwa}</h2><p className="mt-1 text-[13.5px] leading-snug text-cichy">{r.opis}</p></div>{!r.usuniety && <Podpowiedz t={T.edytujAgenta}><button type="button" id="edytujAgenta" className="kolko ml-auto self-start" aria-label={T.edytujAgenta} onClick={() => otworzUstawienia('zespol', k)}><PencilLine size={16} /></button></Podpowiedz>}</div>
    {r.umie.length > 0 && <ul className="flex flex-wrap gap-1.5 pb-4">{r.umie.map(x => <li key={x} className="rounded-full bg-dotyk px-2.5 py-1 text-[13px]">{x}</li>)}</ul>}
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-y border-linia py-3 text-[13.5px]"><dt className="text-cichy">{T.teraz_}</dt><dd>{a ? duza(czynnosc(a.teraz)) : T.dolaczy}</dd>{a && (a.czas > 900 || a.od) && <><dt className="text-cichy">{T.czasPracy}</dt><dd><Czas a={a} /></dd></>}<dt className="text-cichy">{T.model}</dt><dd>{r.model}</dd></dl>
    {wpisy.length ? <ol className="czytaj mt-4 grid">{wpisy.map((w, i) => <li key={w.id} className="relative grid grid-cols-[26px_minmax(0,1fr)] gap-x-3 pb-5"><span className="relative z-10 mt-0.5 grid size-[26px] place-items-center rounded-full bg-uniesione text-at">{w.t === 'przekazanie' ? <FileText size={13} /> : <Z size={13} />}</span>{i < wpisy.length - 1 && <span className="absolute top-7 bottom-0 left-3 w-0.5 rounded bg-linia" />}<div className="min-w-0"><time className="float-right ml-2 text-xs text-cichy">{godzina(w.czas)}</time>{WPIS[w.t](w, k)}</div></li>)}</ol>
      : <p className="mt-4 text-cichy">{T.tuZobaczysz(r.nazwa)}</p>}
  </div>;
}

export function Zespol({ zamknij }) {
  const k = uzyj(s => s.watek), nowy = uzyj(s => s.aktywny === null);
  return <aside id="zespol" className="flex h-full min-h-0 flex-col border-l border-linia bg-okno">
    <header className="ciagnij flex h-13 flex-none items-center gap-1 pr-[146px] pl-4">
      {k ? <button type="button" id="wrocZespol" className="trzymaj -ml-1.5 flex h-8 items-center gap-1.5 rounded-full pr-3 pl-2 text-cichy hover:bg-dotyk hover:text-tekst" onClick={() => ustaw({ watek: null })}><ArrowLeft size={16} />{T.calyZespol}</button> : <h2 className="flex-1 text-[15px] font-semibold tracking-[-.01em]">{nowy ? T.poznaj : T.zespolProjektu}</h2>}
      {zamknij && <button type="button" className="kolko trzymaj ml-auto" aria-label={T.zamknijPanel} onClick={zamknij}><X size={16} /></button>}
    </header>
    <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pt-2"><AnimatePresence mode="wait" initial={false}><motion.div key={k ?? 'sklad'} initial={{ opacity: 0, x: k ? 24 : -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: .08 } }}>{k ? <WatekAgenta k={k} /> : <Sklad />}</motion.div></AnimatePresence></div>
  </aside>;
}
