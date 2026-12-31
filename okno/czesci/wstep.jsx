// Pierwsze uruchomienie: pokaz pracy zespołu, potem podłączenie Claude. Drugi krok wraca też później, gdy Claude przestanie być dostępny.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, FileText, LoaderCircle, RotateCcw, UserRound } from 'lucide-react';
import { uzyj, zaloguj, zainstalujClaude, sprawdzClaude, koniecWstepu, strona, zmienJezyk } from '../dane.js';
import { duza, T } from '../teksty.js';
import { JEZYKI } from '../../src/jezyki.mjs';
import { clsx, Imie, SPOKOJ, Twarz, Wybor } from './podstawy.jsx';
import { Znaczek } from './projekty.jsx';

const KOLEJ = ['planista', 'budowniczy', 'grafik', 'tester'], CO_ROBI = { planista: 'obmysla', budowniczy: 'pisze', grafik: 'poprawia', tester: 'ekran' }, KONIEC = KOLEJ.length;
const Warstwa = ({ widac, children }) => <motion.g initial={false} animate={{ opacity: widac ? 1 : 0 }} transition={{ duration: .5 }}>{children}</motion.g>;
const Lisc = ({ x, y, obrot, d = 26 }) => <path d={`M0 0C${d * .5} ${-d * .55} ${d * .5} ${-d * 1.2} 0 ${-d * 1.7}C${-d * .5} ${-d * 1.2} ${-d * .5} ${-d * .55} 0 0Z`} transform={`translate(${x} ${y}) rotate(${obrot})`} />;
/** Strona, która powstaje na oczach: najpierw szkic, potem klocki, kolory i sprawdzenie. */
function Strona({ etap }) {
  return <svg viewBox="0 0 340 196" className="block w-full" aria-hidden="true">
    <defs><clipPath id="rog"><rect width="340" height="196" rx="16" /></clipPath></defs>
    <g clipPath="url(#rog)"><rect width="340" height="196" fill="#fdfdfb" />
      <Warstwa widac={etap === 0}><g fill="none" stroke="#a9a49b" strokeWidth="1.8" strokeDasharray="5 5"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="62" width="140" height="22" rx="5" /><path d="M24 101h128M24 116h108" /><rect x="24" y="140" width="84" height="28" rx="14" /><rect x="196" y="22" width="120" height="152" rx="14" /></g></Warstwa>
      <Warstwa widac={etap === 1}><g fill="#dcd9d2"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="60" width="140" height="13" rx="4" /><rect x="24" y="78" width="104" height="13" rx="4" /><rect x="24" y="104" width="136" height="6" rx="3" /><rect x="24" y="116" width="112" height="6" rx="3" /><rect x="24" y="140" width="84" height="28" rx="14" /><rect x="196" y="22" width="120" height="152" rx="14" /></g></Warstwa>
      <Warstwa widac={etap >= 2}><rect width="340" height="196" fill="#eef3e4" /><g fill="#23452f"><rect x="24" y="22" width="60" height="12" rx="4" /><rect x="24" y="60" width="140" height="13" rx="4" /><rect x="24" y="78" width="104" height="13" rx="4" /></g><g fill="#7f9582"><rect x="24" y="104" width="136" height="6" rx="3" /><rect x="24" y="116" width="112" height="6" rx="3" /></g>
        <rect x="24" y="140" width="84" height="28" rx="14" fill="#23452f" /><rect x="44" y="151" width="44" height="6" rx="3" fill="#eef3e4" /><rect x="196" y="22" width="120" height="152" rx="14" fill="#cfe0b8" />
        <g fill="#3a8453"><Lisc x={256} y={130} obrot={0} d={38} /><Lisc x={256} y={130} obrot={-46} d={32} /><Lisc x={256} y={130} obrot={46} d={32} /></g><g fill="#5fa86f"><Lisc x={256} y={132} obrot={-78} d={23} /><Lisc x={256} y={132} obrot={78} d={23} /><Lisc x={256} y={130} obrot={22} d={27} /></g><path d="M230 126h52l-6 34a6 6 0 0 1-6 5h-28a6 6 0 0 1-6-5z" fill="#d9774a" /><rect x="226" y="122" width="60" height="11" rx="4" fill="#c4633a" /></Warstwa>
      {etap === 3 && <motion.g initial={{ x: 150, y: 24 }} animate={{ x: 78, y: 152 }} transition={{ duration: .9, ease: [.4, 0, .2, 1] }}><motion.circle r="16" fill="none" stroke="#1763b8" strokeWidth="2.5" initial={{ opacity: 0, scale: .3 }} animate={{ opacity: [0, 1, 0], scale: [.3, 1, 1.5] }} transition={{ delay: .9, duration: .6 }} /><path d="M0 0l0 21 5.5-5 4 9 4.5-2-4-8.5 7.5-.5z" fill="#1b1a1f" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></motion.g>}
    </g></svg>;
}
/** Leci raz i zostaje na gotowym. Kliknięty agent pokazuje swoją część. */
function Scena() {
  const role = uzyj(s => s.role), bez = SPOKOJ || uzyj(s => s.ustawienia.animacje === false) || matchMedia('(prefers-reduced-motion:reduce)').matches, [etap, setEtap] = useState(bez ? KONIEC : 0), [sam, setSam] = useState(!bez), kto = KOLEJ[etap];
  useEffect(() => { if (!sam || etap >= KONIEC) return; const t = setTimeout(() => setEtap(etap + 1), etap === 3 ? 2300 : 1900); return () => clearTimeout(t); }, [etap, sam]);
  return <div role="group" aria-label={T.scenaOpis} className="mx-auto w-full max-w-[430px]">
    <div className="relative mx-auto w-[300px] rounded-2xl shadow-[0_0_0_1px_var(--linia-mocna),0_22px_50px_-22px_rgb(0_0_0/.5)]"><Strona etap={Math.min(etap, 3) === 3 && etap === KONIEC ? 4 : etap} />
      <AnimatePresence>{etap === KONIEC && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full bg-dobrze text-okno"><Check size={20} strokeWidth={3} /></motion.span>}</AnimatePresence></div>
    <div className="mt-6 flex justify-between px-1">{KOLEJ.map((k, i) => { const ja = i === etap; return <button key={k} type="button" className="scena-agent relative rounded-2xl p-1.5" aria-pressed={ja} aria-label={`${role[k].nazwa} ${T.scena[k]}`} onClick={() => { setSam(false); setEtap(i); }}>
      {ja && <motion.span layoutId="scena-kartka" transition={{ type: 'spring', stiffness: 130, damping: 18 }} className="absolute -top-2 -left-1 z-10 grid h-7 w-[23px] place-items-center rounded-[6px] bg-pelny text-na-pelnym shadow-[0_2px_8px_rgb(0_0_0/.35)]"><FileText size={15} strokeWidth={2.4} /></motion.span>}
      <motion.span className="block" animate={{ y: ja ? -5 : 0, opacity: ja || etap === KONIEC ? 1 : .55 }}><Twarz k={k} size={70} stan={ja ? 'pracuje' : etap === KONIEC ? 'skończył' : 'czeka'} teraz={ja ? [CO_ROBI[k]] : undefined} /></motion.span></button>; })}</div>
    <p role="status" className="mt-3 flex h-6 items-center justify-center gap-3 text-[15px]">{kto ? <span key={kto} className="wjazd"><Imie k={kto} /> {T.scena[kto]}</span> : <><span className="wjazd">{T.scenaKoniec}</span><button type="button" className="kolko size-7!" aria-label={T.pokazZnowu} title={T.pokazZnowu} onClick={() => { setSam(true); setEtap(0); }}><RotateCcw size={15} /></button></>}</p>
  </div>;
}

const Punkt = ({ Znak, tytul, gotowe, przygasniety, opis, children }) => <li className={clsx('flex items-start gap-4 py-4 transition-opacity', przygasniety && 'opacity-50')}><span className={clsx('grid size-10 flex-none place-items-center rounded-full', gotowe ? 'bg-dobrze text-okno' : 'bg-dotyk')}>{gotowe ? <Check size={20} strokeWidth={2.8} /> : <Znak size={18} />}</span><div className="min-w-0 flex-1"><h3 className="text-[15.5px] font-semibold">{tytul}</h3><p className="text-cichy text-pretty">{opis}</p>{children && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>}</div></li>;
const Czekam = ({ t }) => <p role="status" className="flex items-center gap-2 text-[13.5px]"><LoaderCircle size={15} className="flex-none animate-spin" />{t}</p>;
/** Program i konto. Po kliknięciu sprawdza co kilka sekund, a poza tym po każdym powrocie do okna. */
export function Polacz() {
  const claude = uzyj(s => s.claude), sprawdza = uzyj(s => s.sprawdza), [czeka, setCzeka] = useState(null), brak = claude.powod === 'brak', { ok } = claude;
  useEffect(() => { setCzeka(null); }, [claude.powod, ok]);
  useEffect(() => { if (ok) return; const f = () => sprawdzClaude(); addEventListener('focus', f); const t = czeka && setInterval(f, 4000); return () => { removeEventListener('focus', f); clearInterval(t); }; }, [ok, czeka]);
  return <><ul id="polacz" className="divide-y divide-linia text-left">
    <Punkt Znak={Download} tytul={T.program} gotowe={!brak} opis={brak ? T.programBrak : T.programJest}>{brak && (czeka === 'program' ? <Czekam t={T.instaluje} /> : <><button type="button" id="zainstaluj" className="guzik glowny" onClick={() => { zainstalujClaude(); setCzeka('program'); }}>{T.zainstaluj}</button><button type="button" className="lacze" onClick={() => strona('claude')}>{T.stronaClaude}</button></>)}</Punkt>
    <Punkt Znak={UserRound} tytul={T.konto} gotowe={ok} przygasniety={brak} opis={ok ? T.kontoJest(duza(claude.plan)) : brak ? T.kontoPotem : T.kontoBrak}>{!ok && !brak && (czeka === 'konto' ? <Czekam t={T.loguje} /> : <><button type="button" id="zaloguj" className="guzik glowny" onClick={() => { zaloguj(); setCzeka('konto'); }}>{T.zaloguj}</button><button type="button" className="lacze" onClick={() => strona('plany')}>{T.plany}</button></>)}</Punkt>
  </ul>{!ok && <button type="button" id="sprawdzClaude" className="lacze mt-1 text-[13.5px]" disabled={sprawdza} onClick={sprawdzClaude}>{T.sprawdz}</button>}</>;
}
const Ekran = ({ id, children }) => <section id={id} className="ciagnij fixed inset-0 z-30 overflow-y-auto bg-okno"><div className="grid min-h-full place-items-center px-6 pt-14 pb-20">{children}</div></section>;
const TYTUL = 'text-[30px] leading-[1.15] font-semibold tracking-[-.025em] text-balance';

/** Claude zniknął albo się wylogował, choć aplikacja była już używana. */
export const Przeszkoda = () => <Ekran id="przeszkoda"><div className="trzymaj w-full max-w-[480px]"><h2 className={TYTUL}>{T.polacz}</h2><p className="mt-2.5 mb-3 text-cichy text-pretty">{T.polaczOpis}</p><Polacz /></div></Ekran>;
export function Wstep() {
  const [krok, setKrok] = useState(1), { ok } = uzyj(s => s.claude), jezyk = uzyj(s => s.jezyk);
  return <Ekran id="wstep"><AnimatePresence mode="wait" initial={false}><motion.div key={krok} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28, transition: { duration: .12 } }} className="trzymaj w-full max-w-[520px] text-center">
    {krok === 1 ? <><Scena /><h2 className={`${TYTUL} mt-8`}>{T.witaj}</h2><p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] text-cichy text-pretty">{T.witajOpis}</p><button type="button" id="dalej" className="guzik glowny mt-6 h-11! px-7!" onClick={() => setKrok(2)}>{T.dalej}</button></>
      : <div className="mx-auto max-w-[460px]"><h2 className={TYTUL}>{ok ? T.polaczone : T.polacz}</h2><p className="mt-2.5 mb-4 text-[15.5px] text-cichy text-pretty">{ok ? T.polaczoneOpis : T.polaczOpis}</p><Polacz />
        {ok && <><ul className="mt-1 grid gap-1 border-t border-linia pt-4 text-left text-[13.5px] text-cichy">{T.warto.map(t => <li key={t} className="flex gap-2.5"><i className="mt-[9px] size-1.5 flex-none rounded-full bg-cichy" />{t}</li>)}</ul><button type="button" id="zaczynajmy" className="guzik glowny mt-7 h-11! px-7!" onClick={koniecWstepu}>{T.zaczynajmy}</button></>}</div>}
  </motion.div></AnimatePresence>
    <div className="ciagnij fixed top-0 left-0 flex h-13 items-center gap-2.5 px-4"><Znaczek /><b className="text-[15.5px] font-semibold tracking-[-.02em]">OpenBlips</b></div>
    <div className="trzymaj fixed bottom-5 left-5"><Wybor nazwa="jezykWstep" etykieta={T.jezyk} wartosc={jezyk.jezyk} zmien={zmienJezyk} opcje={Object.entries(JEZYKI).map(([k, x]) => [k, x.nazwaJezyka])} /></div>
    <p className="fixed right-6 bottom-7 text-[13px] text-cichy">{T.krokZ(krok, 2)}</p></Ekran>;
}
