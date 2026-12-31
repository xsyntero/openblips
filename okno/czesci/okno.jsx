// Układ okna: projekty, rozmowa, zespół oraz ekrany na wierzchu.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowUp, ExternalLink, FileArchive, FolderOpen, Monitor, MousePointerClick, RotateCw, Smartphone, Users, X } from 'lucide-react';
import { uzyj, ustaw, start, zaloguj, pobierzClaude, wPrzegladarce, pliki, fokus, napisz, wskaz, nieWskazuj, zip } from '../dane.js';
import { opisStanu, T } from '../teksty.js';
import { clsx, Podpowiedz, Podpowiedzi, Twarz } from './podstawy.jsx';
import { Projekty } from './projekty.jsx';
import { Rozmowa } from './rozmowa.jsx';
import { Zespol } from './zespol.jsx';

const mq = matchMedia('(min-width:1120px)'), uzyjSzeroko = () => useSyncExternalStore(f => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, () => mq.matches);

function Przeszkoda({ powod }) {
  const sprawdza = uzyj(s => s.sprawdza), brak = powod === 'brak';
  return <section id="przeszkoda" className="ciagnij fixed inset-0 z-30 grid place-items-center bg-okno"><div className="trzymaj max-w-[440px] p-6 text-center"><div className="mb-5 flex justify-center gap-2.5">{['planista', 'budowniczy', 'tester'].map(k => <Twarz key={k} k={k} stan="zatrzymany" size={48} />)}</div>
    <h2 id="pTytul" className="text-[26px] leading-tight font-semibold tracking-[-.02em]">{brak ? T.potrzebny : T.zalogujSie}</h2><p id="pTekst" className="mt-2.5 text-cichy text-pretty">{brak ? T.potrzebnyOpis : T.zalogujOpis}</p>
    <div className="mt-6 flex justify-center gap-2"><button type="button" id="pZrob" className="guzik glowny" onClick={brak ? pobierzClaude : zaloguj}>{brak ? T.otworzStrone : T.zaloguj}</button><button type="button" id="pPonow" className="guzik" disabled={sprawdza} onClick={start}>{sprawdza ? T.sprawdzam : T.sprawdz}</button></div></div></section>;
}
function Podglad({ adres }) {
  const [tel, setTel] = useState(false), [nr, setNr] = useState(0), nazwa = uzyj(s => s.stan.nazwa || s.stan.tytul), zamknij = () => { ustaw({ podglad: null }); fokus(); };
  // Wskazywanie: null, 'szuka' albo wybrane miejsce { nazwa, opis }.
  const [cel, setCel] = useState(null), proba = useRef(0), anuluj = () => { proba.current++; nieWskazuj(); setCel(null); };
  const szukaj = async () => { if (cel === 'szuka') return anuluj(); const ta = ++proba.current; setCel('szuka'); document.querySelector('#rama iframe')?.focus(); const r = await wskaz(); if (ta === proba.current) setCel(r); };
  const wyslij = e => { e.preventDefault(); const t = new FormData(e.currentTarget).get('zmiana').trim(); if (!t) return; zamknij(); napisz(t, cel); };
  useEffect(() => { const f = e => { if (e.key === 'Escape') cel ? anuluj() : zamknij(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [cel]);
  return <motion.section id="podglad" aria-label={T.podgladProjektu} className="fixed inset-0 z-20 grid grid-rows-[52px_minmax(0,1fr)] bg-bok" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20, transition: { duration: .12 } }}>
    <header className="ciagnij flex items-center gap-2 pr-[150px] pl-3"><button type="button" id="wroc" className="guzik glowny maly trzymaj" onClick={zamknij}><ArrowLeft size={15} />{T.wroc}</button><b className="ml-2 min-w-0 flex-1 truncate font-medium">{nazwa}</b>
      <button type="button" id="wskaz" className="guzik maly trzymaj mr-2" aria-pressed={!!cel} onClick={szukaj}><MousePointerClick size={15} />{T.wskaz}</button>
      <div className="trzymaj flex rounded-full bg-dotyk p-0.5" role="group" aria-label={T.szerokosc}>{[[false, 'komputer', Monitor, T.komputer], [true, 'telefon', Smartphone, T.telefon]].map(([v, id, Z, t]) => <button key={id} id={id} type="button" aria-pressed={tel === v} className="relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium" onClick={() => setTel(v)}>{tel === v && <motion.i layoutId="szerokosc" className="absolute inset-0 rounded-full bg-najwyzej shadow-[inset_0_0_0_1px_var(--linia-mocna)]" />}<Z size={14} className="relative" /><span className="relative">{t}</span></button>)}</div>
      <div className="trzymaj ml-2 flex">{[[T.odswiez, RotateCw, () => { anuluj(); setNr(nr + 1); }], [T.wPrzegladarce, ExternalLink, wPrzegladarce], [T.pokazPliki, FolderOpen, () => pliki()], [T.zapiszZip, FileArchive, () => zip()]].map(([t, Z, fn]) => <Podpowiedz key={t} t={t}><button type="button" className="kolko" aria-label={t} onClick={fn}><Z size={16} /></button></Podpowiedz>)}</div></header>
    <div id="rama" className="grid min-h-0 place-items-center px-2 pb-2"><iframe key={nr} title={T.podgladProjektu} src={adres} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className={clsx('border-0 bg-white', tel ? 'h-[min(844px,100%)] w-[390px] rounded-[28px] shadow-[0_0_0_6px_var(--najwyzej)]' : 'size-full rounded-xl')} ref={f => { f?.focus(); }} /></div>
    {cel === 'szuka' && <p role="status" className="wjazd absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-pelny py-2 pr-2 pl-5 font-medium text-na-pelnym shadow-[0_12px_32px_-8px_rgb(0_0_0/.5)]">{T.wskazOpis}<button type="button" className="h-8 rounded-full px-3.5 text-[13.5px] underline underline-offset-4" onClick={anuluj}>{T.anuluj}</button></p>}
    {cel?.opis && <form id="zmianaTu" onSubmit={wyslij} className="wjazd absolute bottom-6 left-1/2 w-[min(560px,calc(100%-48px))] -translate-x-1/2 rounded-3xl bg-najwyzej p-3 shadow-[inset_0_0_0_1px_var(--linia-mocna),0_16px_40px_-10px_rgb(0_0_0/.55)]">
      <div className="flex items-center gap-2 pb-2 pl-2 text-[13.5px] text-cichy"><MousePointerClick size={15} className="flex-none" /><span className="min-w-0 flex-1 truncate">{T.wskazane(cel.nazwa)}</span><button type="button" className="kolko size-7!" aria-label={T.anuluj} onClick={anuluj}><X size={15} /></button></div>
      <div className="flex gap-2"><input name="zmiana" autoFocus autoComplete="off" maxLength={2000} aria-label={T.coZmienic} placeholder={T.coZmienic} className="h-11 min-w-0 flex-1 rounded-full bg-okno px-4.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] outline-none placeholder:text-cichy focus:shadow-[inset_0_0_0_1.5px_var(--tekst)]" /><button aria-label={T.wyslij} className="grid size-11 flex-none place-items-center rounded-full bg-pelny text-na-pelnym"><ArrowUp size={19} strokeWidth={2.4} /></button></div></form>}
  </motion.section>;
}
export function Okno() {
  const gotowe = uzyj(s => s.gotowe && !!s.stan), nowy = uzyj(s => s.aktywny === null), przeszkoda = uzyj(s => s.przeszkoda), stan = uzyj(s => s.stan), role = uzyj(s => s.role), adres = uzyj(s => s.podglad), panel = uzyj(s => s.panel), watek = uzyj(s => s.watek), szeroko = uzyjSzeroko(), [wysuniety, setWysuniety] = useState(false);
  const nazwa = stan?.nazwa || stan?.tytul; useEffect(() => { document.title = nazwa ? `${nazwa} – OpenBlips` : 'OpenBlips'; }, [nazwa]);
  useEffect(() => { if (watek) setWysuniety(true); }, [watek]);
  if (!gotowe) return <div className="ciagnij h-full" />;
  const widac = szeroko ? panel : wysuniety, przelacz = () => (szeroko ? ustaw({ panel: !panel, watek: null }) : (setWysuniety(!wysuniety), ustaw({ watek: null })));
  return <Podpowiedzi><div id="okno" className={clsx('grid h-full grid-cols-[272px_minmax(0,1fr)]', szeroko && panel && 'grid-cols-[272px_minmax(0,1fr)_348px]')}>
    <Projekty />
    <div className="flex min-h-0 min-w-0 flex-col [--spod:var(--okno)]"><header className={clsx('ciagnij flex h-13 flex-none items-center gap-3 pl-7', widac && szeroko ? 'pr-3' : 'pr-[150px]')}><h2 id="nazwa" className="min-w-0 truncate text-[15px] font-semibold tracking-[-.01em]">{nazwa || T.nowyProjekt}</h2><p id="zdanie" role="status" className="flex-none text-[13.5px] text-cichy">{nowy ? '' : opisStanu(stan, role)}</p>
      <Podpowiedz t={widac ? T.ukryjZespol : T.pokazZespol}><button type="button" id="przelaczZespol" className="kolko trzymaj ml-auto" aria-pressed={widac} aria-label={widac ? T.ukryjZespol : T.pokazZespol} onClick={przelacz}><Users size={17} /></button></Podpowiedz></header><Rozmowa /></div>
    {szeroko && panel && <Zespol />}
    <AnimatePresence>{!szeroko && wysuniety && <motion.div key="panel" className="fixed inset-y-0 right-0 z-10 w-[356px] shadow-[-12px_0_32px_-12px_rgb(0_0_0/.3)]" initial={{ x: 380 }} animate={{ x: 0 }} exit={{ x: 380 }}><Zespol zamknij={() => { setWysuniety(false); ustaw({ watek: null }); }} /></motion.div>}</AnimatePresence>
    <AnimatePresence>{adres && <Podglad key="podglad" adres={adres} />}</AnimatePresence>
    {przeszkoda && <Przeszkoda powod={przeszkoda} />}
  </div></Podpowiedzi>;
}
