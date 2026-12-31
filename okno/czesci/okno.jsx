// Układ okna: projekty, rozmowa, zespół oraz ekrany na wierzchu.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ExternalLink, FolderOpen, Monitor, RotateCw, Smartphone, Users } from 'lucide-react';
import { uzyj, ustaw, start, zaloguj, pobierzClaude, wPrzegladarce, pliki, fokus } from '../dane.js';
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
  useEffect(() => { const f = e => { if (e.key === 'Escape') zamknij(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return <motion.section id="podglad" aria-label={T.podgladProjektu} className="fixed inset-0 z-20 grid grid-rows-[52px_minmax(0,1fr)] bg-bok" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20, transition: { duration: .12 } }}>
    <header className="ciagnij flex items-center gap-2 pr-[150px] pl-3"><button type="button" id="wroc" className="guzik glowny maly trzymaj" onClick={zamknij}><ArrowLeft size={15} />{T.wroc}</button><b className="ml-2 min-w-0 flex-1 truncate font-medium">{nazwa}</b>
      <div className="trzymaj flex rounded-full bg-dotyk p-0.5" role="group" aria-label={T.szerokosc}>{[[false, 'komputer', Monitor, T.komputer], [true, 'telefon', Smartphone, T.telefon]].map(([v, id, Z, t]) => <button key={id} id={id} type="button" aria-pressed={tel === v} className="relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium" onClick={() => setTel(v)}>{tel === v && <motion.i layoutId="szerokosc" className="absolute inset-0 rounded-full bg-najwyzej shadow-[inset_0_0_0_1px_var(--linia-mocna)]" />}<Z size={14} className="relative" /><span className="relative">{t}</span></button>)}</div>
      <div className="trzymaj ml-2 flex">{[[T.odswiez, RotateCw, () => setNr(nr + 1)], [T.wPrzegladarce, ExternalLink, wPrzegladarce], [T.pokazPliki, FolderOpen, () => pliki()]].map(([t, Z, fn]) => <Podpowiedz key={t} t={t}><button type="button" className="kolko" aria-label={t} onClick={fn}><Z size={16} /></button></Podpowiedz>)}</div></header>
    <div id="rama" className="grid min-h-0 place-items-center px-2 pb-2"><iframe key={nr} title={T.podgladProjektu} src={adres} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className={clsx('border-0 bg-white', tel ? 'h-[min(844px,100%)] w-[390px] rounded-[28px] shadow-[0_0_0_6px_var(--najwyzej)]' : 'size-full rounded-xl')} ref={f => { f?.focus(); }} /></div>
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
