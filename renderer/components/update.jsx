// Aktualizacja: karta z nową wersją, animacja na całe okno i powrót. Tę samą animację rysują po kolei trzy programy (stara wersja, okno
// zastępcze, nowa wersja), więc ruch liczy się od zegara komputera, a nie od otwarcia okna. Dzięki temu nie widać, kiedy się zmieniają.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Package, X } from 'lucide-react';
import { uzyj, ustaw, zaktualizuj, nieCzekaj, pokazaneGotowe, narysowane, otworzAplikacje, strona } from '../store.js';
import { T } from '../text.js';
import { Twarz } from './primitives.jsx';
import { Znaczek } from './projects.jsx';

const KTO = ['planista', 'budowniczy', 'grafik', 'tester'];
/** faza: trwa, dlugo, recznie (nowa wersja się nie zgłosiła), gotowe */
export function Obraz({ faza, na }) {
  const [zegar] = useState(() => `${-(Date.now() % 1e7)}ms`), gotowe = faza === 'gotowe';
  return <div className="w-full max-w-[460px] text-center">
    <div className="akt-scena relative mx-auto flex w-[392px] justify-between" data-gotowe={gotowe || undefined} style={{ '--zegar': zegar }} aria-hidden="true">
      <span className="akt-paczka"><span className="grid size-10 place-items-center rounded-xl bg-pelny text-na-pelnym shadow-[0_4px_12px_-2px_rgb(0_0_0/.35)]"><Package size={22} strokeWidth={2} /></span></span>
      {gotowe && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} className="absolute -top-14 left-1/2 -ml-6 grid size-12 place-items-center rounded-full bg-dobrze text-okno"><Check size={27} strokeWidth={3} /></motion.span>}
      {KTO.map((k, i) => <span key={k} className="akt-blip" data-i={i}><Twarz k={k} size={86} stan="pracuje" swietuje={gotowe} /></span>)}
    </div>
    <h2 className="mt-9 text-[26px] leading-tight font-semibold tracking-[-.025em]">{gotowe ? T.akt.gotowe : faza === 'recznie' ? T.akt.recznieTytul : T.akt.trwa}</h2>
    <p className="mt-2 min-h-12 text-[15.5px] text-cichy text-balance">{gotowe ? T.akt.gotoweOpis(na) : faza === 'dlugo' ? T.akt.dlugo : faza === 'recznie' ? T.akt.recznie : T.akt.trwaOpis}</p>
    <div className="mt-3 h-10">{faza === 'recznie' && <button type="button" id="otworzAplikacje" className="guzik glowny trzymaj" onClick={otworzAplikacje}>{T.akt.otworz}</button>}</div>
  </div>;
}
const EKRAN = 'ciagnij fixed inset-0 z-[60] grid place-items-center bg-okno px-6 pt-10';
const kolo = (r, x = '50%', y = '44%') => `circle(${r} at ${x} ${y})`;
/** Zasłona w aplikacji: rozlewa się od klikniętego przycisku, a po aktualizacji zwija się i odsłania okno. */
export function Zaslona() {
  const akt = uzyj(s => s.akt), na = uzyj(s => s.aktNa), skad = uzyj(s => s.aktSkad), widac = akt === 'trwa' || akt === 'gotowe';
  useEffect(() => { if (akt !== 'gotowe') return; narysowane(); const t = setTimeout(pokazaneGotowe, 2300); return () => clearTimeout(t); }, [akt]);
  return <AnimatePresence initial={false}>{widac && <motion.section id="zaslona" role="status" aria-live="polite" className={EKRAN} initial={{ clipPath: kolo('0%', skad?.[0], skad?.[1]) }} animate={{ clipPath: kolo('150%', skad?.[0], skad?.[1]) }} exit={{ clipPath: kolo('0%') }} transition={{ duration: .6, ease: [.5, 0, .2, 1] }}><Obraz faza={akt} na={na} /></motion.section>}</AnimatePresence>;
}
/** Cała zawartość okna zastępczego (src/update-window.mjs). */
export function EkranMostu() {
  const faza = uzyj(s => s.akt), na = uzyj(s => s.aktNa); useEffect(() => { const t = setTimeout(narysowane, 60); return () => clearTimeout(t); }, []);
  return <section id="zaslona" role="status" aria-live="polite" className={EKRAN}><Obraz faza={faza} na={na} /></section>;
}

const KARTA = 'relative mx-2 mb-2 rounded-2xl bg-uniesione p-3.5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia-mocna)]';
const WYSKOK = { initial: { opacity: 0, y: 48, scale: .92 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 24, transition: { duration: .14 } }, transition: { type: 'spring', stiffness: 320, damping: 20 } };
/** Miejsce kliknięcia, od którego rozlewa się zasłona. */
export const odPrzycisku = e => { const b = e.currentTarget.getBoundingClientRect(); return [`${Math.round(b.left + b.width / 2)}px`, `${Math.round(b.top + b.height / 2)}px`]; };
/** Lewy dolny róg: jest nowa wersja, sam przycisk po „Później”, czekam na zespół albo właśnie zaktualizowano. */
export function KartaWersji() {
  const nowa = uzyj(s => s.nowaWersja), akt = uzyj(s => s.akt), pozniej = uzyj(s => s.aktPozniej), swieza = uzyj(s => s.zaktualizowano);
  if (nowa && !pozniej && akt !== 'gotowe') return <AnimatePresence><motion.div key={nowa} id="aktualizacja" role="status" className={KARTA} {...WYSKOK}>
    <div className="flex items-start gap-3"><span className="flex-none"><Znaczek size={34} /></span><div className="min-w-0"><b className="block font-semibold">{T.akt.jest(nowa)}</b><p className="mt-0.5 text-[13px] leading-snug text-cichy">{akt === 'czeka' ? T.akt.czeka : T.akt.jestOpis}</p></div></div>
    {akt === 'czeka' ? <button type="button" id="nieCzekaj" className="guzik maly mt-3 w-full" onClick={nieCzekaj}>{T.anuluj}</button>
      : <div className="mt-3 flex gap-2"><button type="button" id="zaktualizuj" className="guzik glowny maly flex-1" onClick={e => zaktualizuj(odPrzycisku(e))}>{T.akt.zrob}</button><button type="button" id="pozniej" className="guzik maly" onClick={() => ustaw({ aktPozniej: true })}>{T.akt.pozniej}</button></div>}
  </motion.div></AnimatePresence>;
  if (nowa && pozniej && !akt) return <motion.div className="m-2" {...WYSKOK}><button type="button" id="odlozona" className="guzik glowny maly w-full" onClick={e => zaktualizuj(odPrzycisku(e))}>{T.akt.zrobDo(nowa)}</button></motion.div>;     // po „Później” przycisk zostaje w rogu
  if (swieza && !akt) return <motion.div id="zaktualizowano" className={`${KARTA} flex items-center gap-2.5`} {...WYSKOK}><Check size={17} strokeWidth={2.8} className="flex-none text-dobrze" /><p className="min-w-0 flex-1 text-[13.5px]">{T.akt.masz(swieza)} <button type="button" className="lacze" onClick={() => strona('nowosci')}>{T.coNowego}</button></p><button type="button" className="kolko -mr-1.5 size-7!" aria-label={T.zamknij} onClick={() => ustaw({ zaktualizowano: null })}><X size={15} /></button></motion.div>;
  return null;
}
