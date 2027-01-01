// Układ okna: projekty, rozmowa, zespół oraz ekrany na wierzchu.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowUp, ExternalLink, FileArchive, FolderOpen, Monitor, MousePointerClick, RotateCw, Smartphone, X } from 'lucide-react';
import { uzyjAkt, uzyj, ustaw, ustawPanel, nowy as nowyProjekt, otworzUstawienia, wPrzegladarce, pliki, fokus, napisz, wskaz, nieWskazuj, zip } from '../store.js';
import { opisStanu, stanAgenta, wRundzie, T } from '../text.js';
import { clsx, Imie, Podpowiedz, Podpowiedzi, Twarz } from './primitives.jsx';
import { Projekty } from './projects.jsx';
import { Rozmowa } from './conversation.jsx';
import { Listwa, Panel, POZA_PANELEM, Sztafeta } from './team.jsx';
import { Ustawienia } from './settings.jsx';
import { Przeszkoda, Wstep } from './introduction.jsx';
import { Zaslona } from './update.jsx';

const mq = matchMedia('(min-width:1120px)'), uzyjSzeroko = () => useSyncExternalStore(f => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, () => mq.matches);

function Podglad({ adres }) {
  const [tel, setTel] = useState(false), [nr, setNr] = useState(0), nazwa = uzyj(s => s.stan.nazwa || s.stan.tytul), zamknij = () => { ustaw({ podglad: null }); fokus(); };
  // Wskazywanie: null, 'szuka' albo wybrane miejsce { nazwa, opis }.
  const [cel, setCel] = useState(null), proba = useRef(0), anuluj = () => { proba.current++; nieWskazuj(); setCel(null); };
  const szukaj = async () => { if (cel === 'szuka') return anuluj(); const ta = ++proba.current; setCel('szuka'); document.querySelector('#rama iframe')?.focus(); const r = await wskaz(); if (ta === proba.current) setCel(r); };
  const wyslij = e => { e.preventDefault(); const t = new FormData(e.currentTarget).get('zmiana').trim(); if (!t) return; zamknij(); napisz(t, cel); };
  useEffect(() => { const f = e => { if (e.key === 'Escape') cel ? anuluj() : zamknij(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [cel]);
  return <motion.section id="podglad" aria-label={T.podgladProjektu} className="trzymaj fixed inset-0 z-20 grid grid-rows-[52px_minmax(0,1fr)] bg-bok" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20, transition: { duration: .12 } }}>
    <header className="ciagnij flex items-center gap-2 pr-[150px] pl-3"><button type="button" id="wroc" className="guzik glowny maly trzymaj" onClick={zamknij}><ArrowLeft size={15} />{T.wroc}</button><b className="ml-2 min-w-0 flex-1 truncate font-medium">{nazwa}</b>
      <button type="button" id="wskaz" className="guzik maly trzymaj mr-2" aria-pressed={!!cel} onClick={szukaj}><MousePointerClick size={15} />{T.wskaz}</button>
      <div className="trzymaj isolate flex rounded-full bg-dotyk p-0.5" role="group" aria-label={T.szerokosc}>{[[false, 'komputer', Monitor, T.komputer], [true, 'telefon', Smartphone, T.telefon]].map(([v, id, Z, t]) => <button key={id} id={id} type="button" aria-pressed={tel === v} className="relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium" onClick={() => setTel(v)}>{tel === v && <motion.i layoutId="szerokosc" className="absolute inset-0 rounded-full bg-najwyzej shadow-[inset_0_0_0_1px_var(--linia-mocna)]" />}<Z size={14} className="relative z-1" /><span className="relative z-1">{t}</span></button>)}</div>
      <div className="trzymaj ml-2 flex">{[[T.odswiez, RotateCw, () => { anuluj(); setNr(nr + 1); }], [T.wPrzegladarce, ExternalLink, wPrzegladarce], [T.pokazPliki, FolderOpen, () => pliki()], [T.zapiszZip, FileArchive, () => zip()]].map(([t, Z, fn]) => <Podpowiedz key={t} t={t}><button type="button" className="kolko" aria-label={t} onClick={fn}><Z size={16} /></button></Podpowiedz>)}</div></header>
    <div id="rama" className="grid min-h-0 place-items-center px-2 pb-2"><iframe key={nr} title={T.podgladProjektu} src={adres} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className={clsx('border-0 bg-white', tel ? 'h-[min(844px,100%)] w-[390px] rounded-[28px] shadow-[0_0_0_6px_var(--najwyzej)]' : 'size-full rounded-xl')} ref={f => { f?.focus(); }} /></div>
    {cel === 'szuka' && <p role="status" className="wjazd absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-pelny py-2 pr-2 pl-5 font-medium text-na-pelnym shadow-[0_12px_32px_-8px_rgb(0_0_0/.5)]">{T.wskazOpis}<button type="button" className="h-8 rounded-full px-3.5 text-[13.5px] underline underline-offset-4" onClick={anuluj}>{T.anuluj}</button></p>}
    {cel?.opis && <form id="zmianaTu" onSubmit={wyslij} className="wjazd absolute bottom-6 left-1/2 w-[min(560px,calc(100%-48px))] -translate-x-1/2 rounded-3xl bg-najwyzej p-3 shadow-[inset_0_0_0_1px_var(--linia-mocna),0_16px_40px_-10px_rgb(0_0_0/.55)]">
      <div className="flex items-center gap-2 pb-2 pl-2 text-[13.5px] text-cichy"><MousePointerClick size={15} className="flex-none" /><span className="min-w-0 flex-1 truncate">{T.wskazane(cel.nazwa)}</span><button type="button" className="kolko size-7!" aria-label={T.anuluj} onClick={anuluj}><X size={15} /></button></div>
      <div className="flex gap-2"><input name="zmiana" autoFocus autoComplete="off" maxLength={2000} aria-label={T.coZmienic} placeholder={T.coZmienic} className="h-11 min-w-0 flex-1 rounded-full bg-okno px-4.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] outline-none placeholder:text-cichy focus:shadow-[inset_0_0_0_1.5px_var(--tekst)]" /><button aria-label={T.wyslij} className="grid size-11 flex-none place-items-center rounded-full bg-pelny text-na-pelnym"><ArrowUp size={19} strokeWidth={2.4} /></button></div></form>}
  </motion.section>;
}
export function Okno() {
  const gotowe = uzyj(s => s.gotowe && !!s.stan), nowy = uzyj(s => s.aktywny === null), przeszkoda = uzyj(s => !s.claude.ok && !s.dzial), wstep = uzyj(s => s.wstep), dzial = uzyj(s => s.dzial), stan = uzyj(s => s.stan), role = uzyj(s => s.role), adres = uzyj(s => s.podglad), panel = uzyj(s => s.panel), szer = uzyj(s => s.szerPanelu), czat = uzyj(s => s.czat), szeroko = uzyjSzeroko();
  const nazwa = stan?.nazwa || stan?.tytul; useEffect(() => { document.title = nazwa ? `${nazwa} – OpenBlips` : 'OpenBlips'; }, [nazwa]);
  const skroty = useRef(); useEffect(() => { const f = e => skroty.current?.(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  if (!gotowe) return <div className="ciagnij h-full" />;
  const obok = szeroko && panel, a = czat && wRundzie(stan, czat);
  skroty.current = e => { if (!e.ctrlKey || e.altKey || e.shiftKey || wstep || przeszkoda || adres || uzyjAkt()) return; const co = { n: () => { ustaw({ dzial: null, agent: null }); nowyProjekt(); }, ',': () => otworzUstawienia(), k: () => document.getElementById('szukaj')?.focus(), b: () => dzial || ustawPanel({ panel: !panel }) }[e.key.toLowerCase()]; if (co) { e.preventDefault(); co(); } };
  return <Podpowiedzi><div id="okno" className="grid h-full gap-(--odstep) p-(--odstep)" style={{ gridTemplateColumns: `clamp(232px,21.25vw,306px) minmax(0,1fr) ${obok ? `clamp(320px, ${szer}px, calc(100vw - ${POZA_PANELEM}px))` : '60px'}` }}>
    <div className="ciagnij fixed inset-x-0 top-0 h-(--odstep)" />
    <Projekty />
    <div id="srodek" className="wyspa flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[22px] [--spod:var(--okno)]"><header className="ciagnij flex flex-none flex-col gap-[13px] border-b border-linia px-6 pt-[17px] pb-[15px] niskie:gap-2 niskie:px-3.5 niskie:pt-2 niskie:pb-2">
      <div className={clsx('flex min-h-7 items-center gap-3 niskie:h-[30px]', !obok && 'pr-[52px] niskie:pr-[62px]')}>
        {czat ? <><Twarz k={czat} stan={stanAgenta(stan, czat)} teraz={a?.teraz} size={28} /><h2 id="nazwa" className="min-w-0 truncate text-[18px] tracking-[-.015em]"><Imie k={czat} /></h2><p id="zdanie" role="status" className="min-w-0 truncate text-[14px] text-cichy">{nazwa}</p></>
          : <><h2 id="nazwa" className="min-w-[calc-size(max-content,min(size,9ch))] shrink-[99999] truncate text-[18px] font-semibold tracking-[-.015em]">{nazwa || T.nowyProjekt}</h2><p id="zdanie" role="status" className="min-w-0 truncate text-[14px] text-cichy">{nowy ? '' : opisStanu(stan, role)}</p></>}
      </div>
      <Sztafeta czat={czat} />
    </header><Rozmowa /></div>
    {obok ? <Panel /> : <Listwa />}
    <AnimatePresence>{!szeroko && panel && <motion.div key="panel" className="fixed inset-y-(--odstep) right-(--odstep) z-10 w-[min(420px,calc(100vw-120px))] rounded-[22px] shadow-[-12px_0_32px_-12px_rgb(0_0_0/.3)]" initial={{ x: 440 }} animate={{ x: 0 }} exit={{ x: 440 }}><Panel nakladka /></motion.div>}</AnimatePresence>
    <AnimatePresence>{adres && <Podglad key="podglad" adres={adres} />}</AnimatePresence>
    <Ustawienia />
    {wstep ? <Wstep /> : przeszkoda && <Przeszkoda />}
    <Zaslona />
  </div></Podpowiedzi>;
}
