// Lewa kolumna: projekty i kto przy nich pracuje.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, Ellipsis, FileArchive, FolderOpen, PencilLine, Plus, Settings } from 'lucide-react';
import { uzyj, ustaw, otworz, nowy, usun, pliki, nazwij, przywroc, poKolei, aktualizuj, zmienJezyk, zip, zmienPowiadomienia } from '../dane.js';
import { kiedy, opisProjektu, T } from '../teksty.js';
import { JEZYKI } from '../../src/jezyki.mjs';
import { clsx, Menu, Okienko, PIGULKA, Pozycja, Twarz } from './podstawy.jsx';

function Zmiana({ p }) {
  const r = useRef(), koniec = useRef(false); useEffect(() => { r.current.focus(); r.current.select(); }, []);
  const zamknij = zapisz => { if (koniec.current) return; koniec.current = true; zapisz ? nazwij(p.id, r.current.value) : ustaw({ edytowany: null }); };
  return <input ref={r} defaultValue={p.nazwa} maxLength={60} aria-label={T.nazwaProjektu} className="nazwa-pole my-1 h-10 w-full rounded-xl bg-okno px-3 font-medium shadow-[inset_0_0_0_1.5px_var(--tekst)] outline-none"
    onBlur={() => zamknij(true)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); zamknij(e.key === 'Enter'); } }} />;
}
function Wiersz({ p }) {
  const role = uzyj(s => s.role), aktywny = uzyj(s => s.aktywny === p.id), nowe = uzyj(s => !!s.nieczytane[p.id]), edycja = uzyj(s => s.edytowany === p.id), [menu, setMenu] = useState(false), zmiana = useRef(false);
  if (edycja) return <li><Zmiana p={p} /></li>;
  const t = opisProjektu(p, role), sklad = p.sklad ?? ['planista'];
  return <motion.li layout="position" className="group relative" onContextMenu={e => { e.preventDefault(); setMenu(true); }}>
    <button type="button" className={clsx('wiersz-p block w-full rounded-xl px-3 py-2.5 text-left transition-colors', aktywny ? 'bg-[color-mix(in_srgb,var(--tekst)_9%,transparent)]' : 'hover:bg-dotyk')} data-id={p.id} aria-current={aktywny || undefined} aria-label={nowe ? `${p.nazwa}, ${t}, ${T.nowe}` : undefined} title={p.nazwa} onClick={() => otworz(p.id)}>
      <span className="flex items-baseline gap-2"><b className="min-w-0 flex-1 truncate font-medium">{p.nazwa}</b><time className="text-xs text-cichy group-hover:invisible group-has-[.wiecej[data-state=open]]:invisible">{kiedy(p.zmieniono)}</time></span>
      <span className="mt-1 flex items-center gap-2"><small className={clsx('min-w-0 flex-1 truncate text-[13px]', p.pyta ? 'font-semibold text-tekst' : p.kto ? `ag-${p.kto} text-at` : 'text-cichy')}>{t}</small>
        {nowe && <i className="size-2 rounded-full bg-tekst" />}
        <span className="flex">{sklad.map((k, i) => <Twarz key={k} k={k} size={18} stan={p.kto === k ? (p.pyta ? 'pyta' : 'pracuje') : 'czeka'} className={clsx(i && '-ml-1', p.faza === 'praca' && p.kto !== k && 'opacity-40')} />)}</span></span>
    </button>
    <Menu open={menu} onOpenChange={setMenu} onCloseAutoFocus={e => { if (zmiana.current) { e.preventDefault(); zmiana.current = false; ustaw({ edytowany: p.id }); } }}
      trigger={<button type="button" className="wiecej kolko absolute! top-1.5 right-1.5 size-7! opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100" aria-label={T.opcje(p.nazwa)}><Ellipsis size={17} /></button>}>
      <Pozycja id="mNazwa" Znak={PencilLine} onSelect={() => { zmiana.current = true; }}>{T.zmienNazwe}</Pozycja><Pozycja id="mPliki" Znak={FolderOpen} onSelect={() => pliki(p.id)}>{T.pokazPliki}</Pozycja><Pozycja id="mZip" Znak={FileArchive} onSelect={() => zip(p.id)}>{T.zapiszZip}</Pozycja><Pozycja id="mUsun" Znak={Archive} onSelect={() => usun(p.id)}>{T.usunProjekt}</Pozycja>
    </Menu>
  </motion.li>;
}
const STOPKA = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-cichy hover:bg-dotyk hover:text-tekst';
function Ustawienia() {
  const j = uzyj(s => s.jezyk), wersja = uzyj(s => s.wersja), pow = uzyj(s => s.powiadomienia);
  return <><fieldset className="mt-5"><legend className="mb-2.5 text-[15px] font-semibold">{T.jezyk}</legend>
    <div className="flex flex-wrap gap-2">{[['auto', T.jakWindows], ...Object.entries(JEZYKI).map(([k, x]) => [k, x.nazwaJezyka]).sort((a, b) => a[1].localeCompare(b[1]))].map(([k, n]) => <label key={k} className="cursor-pointer"><input type="radio" className="peer sr-only" name="jezyk" value={k} checked={j.wybor === k} onChange={() => zmienJezyk(k)} /><span className={PIGULKA}>{n}</span></label>)}</div>
    <p className="mt-3 text-[13.5px] text-cichy">{T.jezykOpis}</p></fieldset>
    <fieldset className="mt-5"><legend className="mb-2.5 text-[15px] font-semibold">{T.powiadomienia}</legend>
    <div className="flex gap-2">{[[true, T.wlaczone], [false, T.wylaczone]].map(([v, n]) => <label key={n} className="cursor-pointer"><input type="radio" className="peer sr-only" name="powiadomienia" value={String(v)} checked={pow === v} onChange={() => zmienPowiadomienia(v)} /><span className={PIGULKA}>{n}</span></label>)}</div>
    <p className="mt-3 text-[13.5px] text-cichy">{T.powiadomieniaOpis}</p></fieldset>
    <p className="mt-5 border-t border-linia pt-3 text-[13px] text-cichy">OpenBlips, {T.wersja.toLowerCase()} {wersja}</p></>;
}
export function Projekty() {
  const lista = poKolei(uzyj(s => s.projekty)), archiwum = uzyj(s => s.archiwum), otwarte = uzyj(s => s.archiwumOtwarte), ustawienia = uzyj(s => s.ustawieniaOtwarte), toast = uzyj(s => s.toast), pusty = uzyj(s => s.aktywny === null), nowaWersja = uzyj(s => s.nowaWersja);
  return <aside className="flex min-h-0 flex-col border-r border-linia bg-bok [--spod:var(--bok)]">
    <header className="ciagnij flex h-13 flex-none items-center gap-2.5 px-4"><Znaczek /><h1 className="text-[15.5px] font-semibold tracking-[-.02em]">OpenBlips</h1></header>
    <div className="px-3 pt-1 pb-3"><button type="button" id="nowy" className="guzik w-full" aria-pressed={pusty} onClick={nowy}><Plus size={17} />{T.nowyProjekt}</button></div>
    <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label={T.projekty}>
      {lista.length ? <ul id="projekty" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">{lista.map(p => <Wiersz key={p.id} p={p} />)}</ul> : <p className="px-3 py-2 text-cichy">{T.brakProjektow}</p>}
    </nav>
    <AnimatePresence>{toast && <motion.div key={toast.tekst} id="powiadom" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mx-2 mb-2 flex items-center gap-3 rounded-2xl bg-pelny px-4 py-3 text-[13.5px] leading-snug text-na-pelnym"><span className="min-w-0 flex-1 czytaj">{toast.tekst}</span>{toast.cofnij && <button type="button" id="cofnij" className="flex-none font-semibold underline underline-offset-4" onClick={toast.cofnij}>{T.cofnij}</button>}</motion.div>}</AnimatePresence>
    {nowaWersja && <div id="aktualizacja" role="status" className="wjazd mx-2 mb-2 rounded-2xl bg-uniesione p-3.5 shadow-[inset_0_1px_0_var(--blask),inset_0_0_0_1px_var(--linia-mocna)]"><b className="font-semibold">{T.wersjaGotowa}</b><p className="mt-0.5 text-[13px] leading-snug text-cichy">{T.wersjaOpis}</p><button type="button" className="guzik maly mt-2.5 w-full" onClick={aktualizuj}>{T.uruchomPonownie}</button></div>}
    <footer className="flex-none border-t border-linia p-2">
      {archiwum.length > 0 && <button type="button" id="pokazArchiwum" className={STOPKA} onClick={() => ustaw({ archiwumOtwarte: true })}><Archive size={16} />{T.archiwum}<span className="ml-auto text-[13px] tabular-nums">{archiwum.length}</span></button>}
      <button type="button" id="pokazUstawienia" className={STOPKA} onClick={() => ustaw({ ustawieniaOtwarte: true })}><Settings size={16} />{T.ustawienia}</button>
    </footer>
    <Okienko id="ustawienia" open={ustawienia} onOpenChange={o => ustaw({ ustawieniaOtwarte: o })} tytul={T.ustawienia} opis={T.ustawieniaOpis}><Ustawienia /></Okienko>
    <Okienko id="archiwum" open={otwarte} onOpenChange={o => ustaw({ archiwumOtwarte: o })} tytul={T.usuniete} opis={T.usunieteOpis}>
      <ul id="archiwumLista" className="mt-4 -mr-3 min-h-0 overflow-y-auto pr-3">{archiwum.map(p => <li key={p.archiwum} className="flex items-center gap-4 border-t border-linia py-2.5"><span className="min-w-0 flex-1"><b className="block truncate font-medium">{p.nazwa}</b><small className="text-[13px] text-cichy">{T.usuniety(kiedy(p.usunieto))}</small></span><button type="button" className="guzik maly" aria-label={T.przywrocCo(p.nazwa)} onClick={() => przywroc(p.archiwum)}>{T.przywroc}</button></li>)}</ul>
    </Okienko>
  </aside>;
}
/** Znak aplikacji: jeden blip. Ten sam rysunek co w build/icon.svg. */
export const Znaczek = ({ size = 28 }) => <svg width={size} height={size} viewBox="5 0 110 110" aria-hidden="true"><path d="M60 44V16" stroke="#d14f25" strokeWidth="7"/><circle cx="60" cy="13" r="10" fill="#ff7a4f"/><g fill="#d14f25" transform="translate(0 7)"><rect x="16" y="36" width="88" height="64" rx="14"/></g><g fill="#ff7a4f"><rect x="16" y="36" width="88" height="64" rx="14"/></g><rect x="26" y="49" width="68" height="40" rx="18" fill="#1b1a1f"/><rect x="38" y="60" width="14" height="17" rx="4" fill="#fff"/><rect x="68" y="60" width="14" height="17" rx="4" fill="#fff"/></svg>;
