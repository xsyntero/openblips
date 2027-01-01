// Lewa kolumna: projekty, a pod otwartym projektem jego zespół i rozmowy z agentami.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, Check, Ellipsis, FileArchive, FolderOpen, PencilLine, Plus, Settings } from 'lucide-react';
import { uzyj, ustaw, otworz, nowy, usun, pliki, nazwij, przywroc, poKolei, zip, otworzUstawienia, otworzCzat } from '../dane.js';
import { czynnosc, duza, kiedy, nazwaStanu, opisProjektu, stanAgenta, wRundzie, T } from '../teksty.js';
import { clsx, Menu, Okienko, Podpowiedz, Pozycja, Twarz } from './podstawy.jsx';
import { KartaWersji } from './aktualizacja.jsx';

function Zmiana({ p }) {
  const r = useRef(), koniec = useRef(false); useEffect(() => { r.current.focus(); r.current.select(); }, []);
  const zamknij = zapisz => { if (koniec.current) return; koniec.current = true; zapisz ? nazwij(p.id, r.current.value) : ustaw({ edytowany: null }); };
  return <input ref={r} defaultValue={p.nazwa} maxLength={60} aria-label={T.nazwaProjektu} className="nazwa-pole my-1 h-10 w-full rounded-xl bg-okno px-3 font-medium shadow-[inset_0_0_0_1.5px_var(--tekst)] outline-none"
    onBlur={() => zamknij(true)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); zamknij(e.key === 'Enter'); } }} />;
}
const ROZMOWA = 'flex w-full items-center gap-[11px] rounded-[14px] px-2 py-[7px] text-left transition-colors', WYBRANA = 'bg-uniesione shadow-[inset_0_0_0_1px_var(--linia)] [--spod:var(--uniesione)]';
/** Dwie linijki wiersza: kto i co teraz robi. */
const Linijki = ({ kto, co, className, zawijaj = false }) => <span className="min-w-0 flex-1"><b className={clsx('block truncate leading-[1.3] font-semibold', className)}>{kto}</b><small className={clsx('text-[12.5px] leading-[1.35] text-cichy', zawijaj ? 'line-clamp-2' : 'block truncate')}>{co}</small></span>;
/** Rozmowy otwartego projektu: cały zespół i każdy agent z osobna. */
function Rozmowy({ nazwa }) {
  const stanP = uzyj(s => s.stan), { sklad, zrobione, ma } = stanP, role = uzyj(s => s.role), czat = uzyj(s => s.czat), n = sklad.length;
  if (n < 2) return null;
  return <ul id="rozmowy" aria-label={T.czaty(nazwa)} className="mt-2.5 grid grid-cols-[minmax(0,1fr)] gap-0.5">
    <li><button type="button" id="czat-zespol" className={clsx(ROZMOWA, czat === null ? WYBRANA : 'hover:bg-dotyk')} aria-current={czat === null || undefined} onClick={() => otworzCzat(null)}>
      <span className="twarze grid size-[34px] flex-none grid-cols-[16px_16px] place-content-center gap-px" aria-hidden="true">{sklad.slice(0, n > 4 ? 3 : 4).map(k => <Twarz key={k} k={k} size={16} />)}{n > 4 && <span className="reszta grid place-items-center text-[11px] leading-none text-cichy">+{n - 3}</span>}</span>
      <Linijki zawijaj kto={T.calyZespol} co={T.zespolIle(n, sklad.filter(k => zrobione.includes(k) && ma !== k).length)} />
    </button></li>
    {sklad.map(k => { const a = wRundzie(stanP, k), stan = a?.stan ?? 'czeka', wybrany = czat === k, teraz = duza(czynnosc(a?.teraz)), znak = stan === 'pracuje' ? <span className="kropki"><i /><i /><i /></span> : stan === 'pyta' ? <span className="rounded-full bg-pelny px-2 text-[12px] font-semibold text-na-pelnym">{T.stan.pyta}</span> : zrobione.includes(k) && ma !== k ? <Check size={15} strokeWidth={2.6} className="text-dobrze" /> : null; return <li key={k} className={`ag-${k} group/a relative`}>
      <button type="button" className={clsx('czat-a', ROZMOWA, wybrany ? WYBRANA : 'hover:bg-dotyk')} data-k={k} aria-current={wybrany || undefined} aria-label={T.kartaAgenta(role[k].nazwa, nazwaStanu(stanP, k))} aria-description={teraz || undefined} onClick={() => otworzCzat(k)}>
        <Twarz k={k} size={34} stan={stanAgenta(stanP, k)} teraz={a?.teraz} /><Linijki kto={role[k].nazwa} co={teraz} className="text-at" />
        {/* Bez znaku miejsce po prawej pojawia się dopiero dla ołówka, żeby tekst miał całą szerokość. Dawny agent nie ma ołówka, więc jego znak zostaje. */}
        {(znak || !role[k].usuniety) && <span className={clsx('flex-none items-center', !role[k].usuniety && 'group-hover/a:invisible group-focus-within/a:invisible', znak ? 'flex' : 'hidden w-[15px] group-hover/a:flex group-focus-within/a:flex')}>{znak}</span>}
      </button>
      {!role[k].usuniety && <Podpowiedz t={T.edytujAgenta} side="right"><button type="button" className="edytuj kolko absolute! top-1/2 right-1 size-7! -translate-y-1/2 opacity-0 group-hover/a:opacity-100 focus-visible:opacity-100" aria-label={`${T.edytujAgenta}: ${role[k].nazwa}`} onClick={() => otworzUstawienia('zespol', k)}><PencilLine size={14} /></button></Podpowiedz>}
    </li>; })}
  </ul>;
}
function Wiersz({ p }) {
  const role = uzyj(s => s.role), aktywny = uzyj(s => s.aktywny === p.id), nowe = uzyj(s => !!s.nieczytane[p.id]), edycja = uzyj(s => s.edytowany === p.id), [menu, setMenu] = useState(false), zmiana = useRef(false);
  if (edycja) return <li><Zmiana p={p} /></li>;
  const t = opisProjektu(p, role), sklad = p.sklad ?? ['planista'];
  return <motion.li layout="position" className={clsx('group relative', aktywny && 'wyspa mb-1.5 rounded-[18px] px-2 pt-3.5 pb-2 [--spod:var(--okno)]')} onContextMenu={e => { e.preventDefault(); setMenu(true); }}>
    <button type="button" className={clsx('wiersz-p block w-full text-left transition-colors', aktywny ? 'rounded-xl px-2' : 'rounded-[18px] px-4 py-2.5 hover:bg-okno')} data-id={p.id} aria-current={aktywny || undefined} aria-label={nowe ? `${p.nazwa}, ${t}, ${T.nowe}` : undefined} title={p.nazwa} onClick={() => otworz(p.id)}>
      <span className="flex items-baseline gap-2"><b className={clsx('min-w-0 flex-1 truncate', aktywny ? 'text-[16px] font-semibold' : 'font-medium')}>{p.nazwa}</b><time className="text-xs text-cichy group-hover:invisible group-has-[.wiecej[data-state=open]]:invisible">{kiedy(p.zmieniono)}</time></span>
      <span className="mt-1 flex items-center gap-2"><small className={clsx('min-w-0 flex-1 truncate text-[13px]', p.pyta ? 'font-semibold text-tekst' : p.kto ? `ag-${p.kto} text-at` : 'text-cichy')}>{t}</small>
        {nowe && <i className="size-2 rounded-full bg-tekst" />}
        {!(aktywny && sklad.length > 1) && <span className="flex">{sklad.map((k, i) => <Twarz key={k} k={k} size={18} stan={p.kto === k ? (p.pyta ? 'pyta' : 'pracuje') : 'czeka'} className={clsx(i && '-ml-1', p.faza === 'praca' && p.kto !== k && 'opacity-40')} />)}</span>}</span>
    </button>
    <Menu open={menu} onOpenChange={setMenu} onCloseAutoFocus={e => { if (zmiana.current) { e.preventDefault(); zmiana.current = false; ustaw({ edytowany: p.id }); } }}
      trigger={<button type="button" className={clsx('wiecej kolko absolute! right-2.5 size-7! opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100', aktywny ? 'top-3' : 'top-1.5')} aria-label={T.opcje(p.nazwa)}><Ellipsis size={17} /></button>}>
      <Pozycja id="mNazwa" Znak={PencilLine} onSelect={() => { zmiana.current = true; }}>{T.zmienNazwe}</Pozycja><Pozycja id="mPliki" Znak={FolderOpen} onSelect={() => pliki(p.id)}>{T.pokazPliki}</Pozycja><Pozycja id="mZip" Znak={FileArchive} onSelect={() => zip(p.id)}>{T.zapiszZip}</Pozycja><Pozycja id="mUsun" Znak={Archive} onSelect={() => usun(p.id)}>{T.usunProjekt}</Pozycja>
    </Menu>
    {aktywny && <Rozmowy nazwa={p.nazwa} />}
  </motion.li>;
}
const STOPKA = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-cichy hover:bg-dotyk hover:text-tekst';
/** Krótki komunikat nad stopką lewej kolumny. Ten sam widać w ustawieniach. */
export const Powiadom = () => { const toast = uzyj(s => s.toast); return <AnimatePresence>{toast && <motion.div key={toast.tekst} id="powiadom" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mx-2 mb-2 flex items-center gap-3 rounded-2xl bg-pelny px-4 py-3 text-[13.5px] leading-snug text-na-pelnym"><span className="min-w-0 flex-1 czytaj">{toast.tekst}</span>{toast.cofnij && <button type="button" id="cofnij" className="flex-none font-semibold underline underline-offset-4" onClick={toast.cofnij}>{T.cofnij}</button>}</motion.div>}</AnimatePresence>; };
export function Projekty() {
  const lista = poKolei(uzyj(s => s.projekty)), archiwum = uzyj(s => s.archiwum), otwarte = uzyj(s => s.archiwumOtwarte), pusty = uzyj(s => s.aktywny === null), odlozona = uzyj(s => !!s.nowaWersja && s.aktPozniej);
  return <aside className="flex min-h-0 flex-col [--spod:var(--tlo)]">
    <header className="ciagnij flex h-13 flex-none items-center gap-2.5 px-4"><Znaczek /><h1 className="text-[15.5px] font-semibold tracking-[-.02em]">OpenBlips</h1></header>
    <div className="px-3 pt-1 pb-3"><button type="button" id="nowy" className="guzik wyspowy w-full" aria-pressed={pusty} onClick={nowy}><Plus size={17} />{T.nowyProjekt}</button></div>
    <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label={T.projekty}>
      {lista.length ? <ul id="projekty" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">{lista.map(p => <Wiersz key={p.id} p={p} />)}</ul> : <p className="px-3 py-2 text-cichy">{T.brakProjektow}</p>}
    </nav>
    <Powiadom />
    <KartaWersji />
    <footer className="flex-none border-t border-linia p-2">
      {archiwum.length > 0 && <button type="button" id="pokazArchiwum" className={STOPKA} onClick={() => ustaw({ archiwumOtwarte: true })}><Archive size={16} />{T.archiwum}<span className="ml-auto text-[13px] tabular-nums">{archiwum.length}</span></button>}
      <button type="button" id="pokazUstawienia" className={STOPKA} title="Ctrl + ," onClick={() => otworzUstawienia(odlozona ? 'o' : 'ogolne')}><Settings size={16} />{T.ustawienia}{odlozona && <span id="odlozona" className="ml-auto rounded-full bg-pelny px-2 py-0.5 text-xs font-medium text-na-pelnym">{T.akt.odznaka}</span>}</button>
    </footer>
    <Okienko id="archiwum" open={otwarte} onOpenChange={o => ustaw({ archiwumOtwarte: o })} tytul={T.usuniete} opis={T.usunieteOpis}>
      <ul id="archiwumLista" className="mt-4 -mr-3 min-h-0 overflow-y-auto pr-3">{archiwum.map(p => <li key={p.archiwum} className="flex items-center gap-4 border-t border-linia py-2.5"><span className="min-w-0 flex-1"><b className="block truncate font-medium">{p.nazwa}</b><small className="text-[13px] text-cichy">{T.usuniety(kiedy(p.usunieto))}</small></span><button type="button" className="guzik maly" aria-label={T.przywrocCo(p.nazwa)} onClick={() => przywroc(p.archiwum)}>{T.przywroc}</button></li>)}</ul>
    </Okienko>
  </aside>;
}
/** Znak aplikacji: jeden blip. Ten sam rysunek co w build/icon.svg. */
export const Znaczek = ({ size = 28 }) => <svg width={size} height={size} viewBox="5 0 110 110" aria-hidden="true"><path d="M60 44V16" stroke="#d14f25" strokeWidth="7"/><circle cx="60" cy="13" r="10" fill="#ff7a4f"/><g fill="#d14f25" transform="translate(0 7)"><rect x="16" y="36" width="88" height="64" rx="14"/></g><g fill="#ff7a4f"><rect x="16" y="36" width="88" height="64" rx="14"/></g><rect x="26" y="49" width="68" height="40" rx="18" fill="#1b1a1f"/><rect x="38" y="60" width="14" height="17" rx="4" fill="#fff"/><rect x="68" y="60" width="14" height="17" rx="4" fill="#fff"/></svg>;
