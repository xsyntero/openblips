// Rutyny projektu: lista, dodawanie i zmiana, oraz karta z pytaniem o spóźnioną rutynę.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { uzyj, ustaw, ustawRutyne, usunRutyne, uruchomRutyne, pominRutyne } from '../store.js';
import { chwila, lokal, termin, T } from '../text.js';
import { MAKS_RUTYN, nastepnyTermin } from '../../src/routines.mjs';
import { clsx, Okienko, POLE, Podpowiedz, Przelacznik } from './primitives.jsx';

const KOLEJ = [1, 2, 3, 4, 5, 6, 0], ROBOCZE = [1, 2, 3, 4, 5], dzien = (d, jak) => new Intl.DateTimeFormat(lokal, { weekday: jak }).format(new Date(2027, 0, 3 + d)), oGodzinie = g => termin(new Date(2027, 0, 3, ...g.split(':').map(Number)), {});     // 3 stycznia 2027 to niedziela
const kiedy = r => `${r.dni.length === 7 ? T.codziennie : String(r.dni) === String(ROBOCZE) ? T.wDniRobocze : KOLEJ.filter(d => r.dni.includes(d)).map(d => dzien(d, 'short')).join(', ')}, ${oGodzinie(r.godzina)}`;

function Formularz({ id, r, koniec, anuluj }) {
  const [tekst, setTekst] = useState(r?.tekst ?? ''), [dni, setDni] = useState(r?.dni ?? [1, 2, 3, 4, 5, 6, 0]), [godzina, setGodzina] = useState(r?.godzina ?? '09:00'), dobra = tekst.trim() && dni.length && godzina;
  const zapisz = async e => { e.preventDefault(); if (dobra && await ustawRutyne(id, { ...(r && { id: r.id, wlaczona: r.wlaczona }), tekst, dni, godzina })) koniec(); };
  return <form id="rutyna" onSubmit={zapisz} className="mt-4 grid gap-4">
    <div><label htmlFor="rTekst" className="font-medium">{T.rutynaCo}</label><textarea id="rTekst" autoFocus rows={3} maxLength={2000} className={`${POLE} mt-1.5 max-h-40 resize-none [field-sizing:content]`} value={tekst} placeholder={T.rutynaNp} onChange={e => setTekst(e.target.value)} /></div>
    <fieldset><legend className="font-medium">{T.rutynaDni}</legend><div className="mt-1.5 flex flex-wrap gap-1.5">{KOLEJ.map(d => <label key={d} className="relative cursor-pointer"><input type="checkbox" className="peer sr-only" value={d} aria-label={dzien(d, 'long')} checked={dni.includes(d)} onChange={() => setDni(dni.includes(d) ? dni.filter(x => x !== d) : [...dni, d])} /><span className="grid h-9 min-w-11 place-items-center rounded-full px-2.5 text-[13.5px] shadow-[inset_0_0_0_1px_var(--linia-mocna)] transition-colors peer-checked:bg-pelny peer-checked:font-medium peer-checked:text-na-pelnym peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tekst">{dzien(d, 'short')}</span></label>)}</div></fieldset>
    <div><label htmlFor="rGodzina" className="font-medium">{T.rutynaGodzina}</label><input id="rGodzina" type="time" required className={`${POLE} mt-1.5 w-auto! block tabular-nums`} value={godzina} onChange={e => setGodzina(e.target.value)} /></div>
    <div className="flex items-center gap-2"><button id="rZapisz" className="guzik glowny" disabled={!dobra}>{T.rutynaZapisz}</button><button type="button" className="guzik" onClick={anuluj}>{T.anuluj}</button></div>
  </form>;
}
/** Okienko jednego projektu. Otwiera się z menu projektu. */
export function Rutyny() {
  const id = uzyj(s => s.rutynyProjektu), p = uzyj(s => s.projekty[id]), [edycja, setEdycja] = useState(null), lista = p?.rutyny ?? []; useEffect(() => { setEdycja(null); }, [id]);
  const zamknij = o => !o && ustaw({ rutynyProjektu: null }), nowa = edycja === 'nowa' || !lista.length;
  return <Okienko id="rutyny" open={!!p} onOpenChange={zamknij} tytul={T.rutynyTytul(p?.nazwa ?? '')} opis={T.rutynyOpis}><div className="-mr-3 min-h-0 overflow-y-auto pr-3 pl-0.5 pb-0.5">
    {p && (edycja || nowa ? <Formularz key={String(edycja)} id={id} r={nowa ? null : lista.find(r => r.id === edycja)} koniec={() => setEdycja(null)} anuluj={() => (lista.length ? setEdycja(null) : zamknij(false))} />
      : <><ul className="mt-4">{lista.map(r => <li key={r.id} data-rutyna={r.id} className="flex items-center gap-2 border-t border-linia py-3"><button type="button" className={clsx('min-w-0 flex-1 rounded-lg text-left hover:underline', !r.wlaczona && 'opacity-60')} aria-label={T.rutynaZmien(r.tekst)} onClick={() => setEdycja(r.id)}><span className="line-clamp-2">{r.tekst}</span><span className="mt-0.5 block text-[13px] text-cichy">{kiedy(r)}{r.wlaczona && `. ${T.rutynaNastepna(chwilaPrzyszla(nastepnyTermin(r, Date.now())))}`}</span></button>
        <Podpowiedz t={T.rutynaUsun}><button type="button" className="kolko" aria-label={`${T.rutynaUsun}: ${r.tekst}`} onClick={() => usunRutyne(id, r)}><Trash2 size={16} /></button></Podpowiedz><Przelacznik id={`w-${r.id}`} etykieta={r.tekst} wlaczony={r.wlaczona} zmien={v => ustawRutyne(id, { ...r, wlaczona: v })} /></li>)}</ul>
        <button type="button" id="nowaRutyna" className="guzik mt-3" disabled={lista.length >= MAKS_RUTYN} onClick={() => setEdycja('nowa')}><Plus size={16} />{T.rutynaDodaj}</button></>)}</div></Okienko>;
}
const chwilaPrzyszla = t => termin(t, { weekday: 'short', day: 'numeric', month: 'short' });
/** Rutyna, której pora minęła, gdy aplikacja była zamknięta, komputer spał albo zespół czekał na odpowiedź. */
export function KartaRutyny() {
  const z = uzyj(s => s.spoznione[0]);
  return <AnimatePresence>{z && <motion.div key={z.id + z.termin} id="spozniona" role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24, transition: { duration: .14 } }} className="relative mx-2 mb-2 rounded-2xl bg-uniesione p-3.5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia-mocna)]">
    <div className="flex items-start gap-2.5"><CalendarClock size={18} className="mt-0.5 flex-none" /><div className="min-w-0"><b className="block font-semibold">{T.rutynaTeraz}</b><p className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-cichy">{T.rutynaSpozniona(z.nazwa, chwila(z.termin))} {T.cytat(z.tekst)}</p></div></div>
    <div className="mt-3 flex gap-2"><button type="button" id="rUruchom" className="guzik glowny maly flex-1" onClick={() => uruchomRutyne(z)}>{T.rutynaUruchom}</button><button type="button" id="rPomin" className="guzik maly" onClick={() => pominRutyne(z)}>{T.rutynaPomin}</button></div></motion.div>}</AnimatePresence>;
}
