// Ustawienia na całe okno: po lewej działy, po prawej treść. Dział „Zespół" otwiera też edycję agenta.
import { useEffect, useRef, useState } from 'react';
import { Dialog } from 'radix-ui';
import { ArrowLeft, ChevronRight, Database, Info, Palette, Plus, RotateCw, SlidersHorizontal, UsersRound, Workflow } from 'lucide-react';
import { uzyj, ustaw, zamknijUstawienia, zmienJezyk, zmienModelZespolu, zapiszKopie, wczytajKopie, zmienTryb, zmienUstawienie, sprawdzClaude, sprawdzAktualizacje, folderProjektow, strona, zaloguj, zaktualizuj, nieCzekaj } from '../dane.js';
import { odPrzycisku } from './aktualizacja.jsx';
import { chwila, termin, T } from '../teksty.js';
import { JEZYKI } from '../../src/jezyki.mjs';
import { ROZMIARY, MOTYWY } from '../../src/wyglad.mjs';
import { nazwaModelu } from '../../src/nazwy.mjs';
import { Agent, Zakres } from './agent.jsx';
import { ListaModeli, Wiersz } from './model.jsx';
import { clsx, Imie, POLE, Przelacznik, Twarz, Wybor } from './podstawy.jsx';
import { Polacz } from './wstep.jsx';
import { Powiadom, Znaczek } from './projekty.jsx';

const Iskra = p => <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" /></svg>;
const DZIALY = { ogolne: SlidersHorizontal, wyglad: Palette, zespol: UsersRound, praca: Workflow, claude: Iskra, dane: Database, o: Info };
const Rzad = ({ tytul, opis, children }) => <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-linia py-4.5 last:border-0"><div className="min-w-[220px] flex-1"><h3 className="text-[15px] font-semibold">{tytul}</h3>{opis && <p className="text-[13.5px] text-cichy text-pretty">{opis}</p>}</div>{children}</div>;
const Grupa = ({ tytul, opis, children }) => <section className="mt-9 first:mt-0"><h3 className="text-[15px] font-semibold">{tytul}</h3>{opis && <p className="mt-0.5 text-[13.5px] text-cichy">{opis}</p>}{children}</section>;
const Wlacznik = ({ k, tytul, opis }) => { const v = uzyj(s => s.ustawienia[k]); return <Rzad tytul={tytul} opis={opis}><Przelacznik id={`u-${k}`} etykieta={tytul} wlaczony={v} zmien={x => zmienUstawienie(k, x)} /></Rzad>; };

const Wybierz = ({ k, tytul, opis, opcje }) => { const v = uzyj(s => s.ustawienia[k]); return <Rzad tytul={tytul} opis={typeof opis === 'object' ? opis[v] : opis}><Wybor nazwa={k} etykieta={tytul} wartosc={v} zmien={x => zmienUstawienie(k, x)} opcje={opcje} /></Rzad>; };
/** Kilka zdań użytkownika o sobie. Zapisują się po chwili i przy wyjściu. */
function OMnie() {
  const zapisane = uzyj(s => s.ustawienia.oMnie), [t, setT] = useState(zapisane), zegar = useRef(), czeka = useRef(null), wyslij = () => { clearTimeout(zegar.current); if (czeka.current !== null) { zmienUstawienie('oMnie', czeka.current.trim()); czeka.current = null; } };
  useEffect(() => wyslij, []);
  return <div className="border-b border-linia py-4.5"><label htmlFor="oMnie" className="text-[15px] font-semibold">{T.oMnie}</label><p className="text-[13.5px] text-cichy text-pretty">{T.oMnieOpis}</p><textarea id="oMnie" rows={3} maxLength={2000} className={`${POLE} mt-2.5 max-h-60 resize-none [field-sizing:content]`} value={t} placeholder={T.oMnieNp} onChange={e => { setT(e.target.value); czeka.current = e.target.value; clearTimeout(zegar.current); zegar.current = setTimeout(wyslij, 700); }} onBlur={wyslij} /></div>;
}
function Ogolne() {
  const j = uzyj(s => s.jezyk), w = uzyj(s => s.ustawienia.wysylanie);
  return <><Rzad tytul={T.jezyk} opis={T.jezykOpis}><Wybor nazwa="jezyk" etykieta={T.jezyk} wartosc={j.wybor} zmien={zmienJezyk} opcje={[['auto', T.jakWindows], ...Object.entries(JEZYKI).map(([k, x]) => [k, x.nazwaJezyka]).sort((a, b) => a[1].localeCompare(b[1]))]} /></Rzad>
    <Rzad tytul={T.wysylanie} opis={T.wysylanieOpis[w]}><Wybor nazwa="wysylanie" etykieta={T.wysylanie} wartosc={w} zmien={v => zmienUstawienie('wysylanie', v)} opcje={Object.entries(T.wysylanieJak)} /></Rzad>
    <OMnie /><Wybierz k="zegar" tytul={T.zegar} opcje={['auto', '24', '12'].map(x => [x, T.zegary[x]])} />
    <Wlacznik k="powiadomienia" tytul={T.powiadomienia} opis={T.powiadomieniaOpis} /><Wlacznik k="dzwiek" tytul={T.dzwiek} opis={T.dzwiekOpis} /><Wlacznik k="autostart" tytul={T.autostart} opis={T.autostartOpis} />
    <Rzad tytul={T.skroty}><dl className="grid w-full max-w-[380px] grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 text-[13.5px]">{T.skrotyLista.map(([s, o]) => <div key={s} className="contents"><dt><kbd className="rounded-md bg-dotyk px-2 py-1 font-sans text-[13px] shadow-[inset_0_0_0_1px_var(--linia)]">{s}</kbd></dt><dd className="text-cichy">{o}</dd></div>)}</dl></Rzad></>;
}
function Wyglad() {
  const u = uzyj(s => s.ustawienia);
  return <><Rzad tytul={T.motyw}><Wybor nazwa="wyglad" etykieta={T.motyw} wartosc={u.wyglad} zmien={v => zmienUstawienie('wyglad', v)} opcje={MOTYWY.map(m => [m, T.motywy[m]])} /></Rzad>
    <Rzad tytul={T.rozmiar} opis={T.rozmiarOpis}><Wybor nazwa="rozmiar" etykieta={T.rozmiar} wartosc={u.rozmiar} zmien={v => zmienUstawienie('rozmiar', v)} opcje={ROZMIARY.map((r, i) => [r, T.rozmiary[i]])} /></Rzad>
    <Wlacznik k="szeroko" tytul={T.szeroko} opis={T.szerokoOpis} /><Wlacznik k="animacje" tytul={T.animacje} opis={T.animacjeOpis} /></>;
}
function Praca() {
  return <><Wybierz k="dostep" tytul={T.dostep} opis={T.dostepOpis} opcje={['pelny', 'pytaj'].map(x => [x, T.dostepy[x]])} /><Wlacznik k="internet" tytul={T.internet} opis={T.internetOpis} />
    <Wybierz k="pytania" tytul={T.pytaniaUst} opis={T.pytaniaOpis} opcje={['zwykle', 'malo', 'wcale'].map(x => [x, T.pytaniaJak[x]])} /><Wlacznik k="startSam" tytul={T.startSam} opis={T.startSamOpis} /><Wlacznik k="pamietaj" tytul={T.pamietaj} opis={T.pamietajOpis} /><Wybierz k="poprawki" tytul={T.poprawki} opis={T.poprawkiOpis} opcje={[[0, T.poprawkiBez], [1, '1'], [2, '2'], [4, '4']]} />
    <Wlacznik k="nieUsypiaj" tytul={T.nieUsypiaj} opis={T.nieUsypiajOpis} /><Wlacznik k="wznowSam" tytul={T.wznowSam} opis={T.wznowSamOpis} /></>;
}
function Dane() {
  const folder = uzyj(s => s.folder);
  return <><Rzad tytul={T.kopia} opis={T.kopiaOpis}><div className="flex flex-wrap gap-2"><button type="button" id="zapiszKopie" className="guzik" onClick={zapiszKopie}>{T.kopiaZapisz}</button><button type="button" id="wczytajKopie" className="guzik" onClick={wczytajKopie}>{T.kopiaWczytaj}</button></div></Rzad>
    <Rzad tytul={T.folderProjektow} opis={<span className="czytaj">{folder}</span>}><button type="button" className="guzik" onClick={folderProjektow}>{T.otworzFolder}</button></Rzad></>;
}
function Zespol() {
  const tryb = uzyj(s => s.ustawienia.tryb), modele = uzyj(s => s.modele), modelZespolu = uzyj(s => s.ustawienia.modelZespolu), agenci = uzyj(s => s.agenci), role = uzyj(s => s.role), lista = Object.keys(agenci).filter(k => !agenci[k].usuniety), pelno = lista.filter(k => agenci[k].wlasny).length >= 6;
  return <><Grupa tytul={T.agenci} opis={T.agenciOpis}><ul id="agenci" className="mt-3 -mx-3">{lista.map(k => <li key={k}><button type="button" data-k={k} className="group flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-dotyk" onClick={() => ustaw({ agent: k })}><Twarz k={k} size={44} znak /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-2.5"><Imie k={k} className="text-[15px]" />{agenci[k].zmieniony && <small className="text-[12.5px] text-cichy">{T.zmieniony}</small>}</span><span className="block truncate text-[13.5px] text-cichy">{role[k].opis}</span></span><span className="flex-none text-[13.5px] text-cichy">{nazwaModelu(agenci[k].model, modele)}</span><ChevronRight size={17} className="flex-none text-cichy" /></button></li>)}
      <li><button type="button" id="dodajAgenta" disabled={pelno} className="flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors enabled:hover:bg-dotyk" onClick={() => ustaw({ agent: 'nowy' })}><span className="grid size-11 flex-none place-items-center rounded-2xl border-[1.5px] border-dashed border-linia-mocna text-cichy"><Plus size={19} /></span><span><b className="block text-[15px] font-semibold">{T.dodajAgenta}</b><span className="block text-[13.5px] text-cichy">{pelno ? T.pelnyZespol : T.dodajOpis}</span></span></button></li></ul></Grupa>
    <Grupa tytul={T.tryb} opis={T.trybOpis}><div role="radiogroup" aria-label={T.tryb} className="mt-3 grid gap-1.5">{Object.entries(T.tryby).map(([v, [n, o]]) => <Wiersz key={v} nazwaPola="tryb" v={v} tak={tryb === v} zmien={zmienTryb} nazwa={n} opis={o} />)}</div><p className="mt-3 text-[13.5px] text-cichy">{T.trybWlasny}</p></Grupa>
    <Grupa tytul={T.modelZespolu} opis={T.modelZespoluOpis}><div id="modelZespolu" className="mt-3"><ListaModeli nazwa="modelZespolu" etykieta={T.modelZespolu} wartosc={modelZespolu} zmien={zmienModelZespolu} zalecane={[T.wgTrybu, T.wgTrybuOpis]} /></div></Grupa></>;
}
/** Pasek zużycia. Po minięciu daty odnowienia stara liczba nic już nie znaczy. */
function Zuzycie({ tytul, d }) {
  if (!d) return null; const odnowa = d.odnowa && d.odnowa * (d.odnowa < 1e12 ? 1000 : 1), minelo = odnowa && odnowa < Date.now(), n = minelo ? 0 : Math.round(d.ile * 100);
  return <div className="mt-4"><p className="flex items-baseline justify-between gap-4"><b className="font-medium">{tytul}</b><span className="text-[13.5px] tabular-nums">{minelo ? T.juzOdnowiony : T.wykorzystano(n)}</span></p><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-linia" role="meter" aria-label={tytul} aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}><i className={clsx('block h-full rounded-full', n >= 90 ? 'bg-zle' : 'bg-tekst')} style={{ width: `${n}%` }} /></div>{odnowa && !minelo && <p className="mt-1.5 text-[13.5px] text-cichy">{T.odnowiSie(termin(odnowa, { weekday: 'long' }))}</p>}</div>;
}
function Claude() {
  const claude = uzyj(s => s.claude), sprawdza = uzyj(s => s.sprawdza), l = uzyj(s => s.ustawienia.limit);
  useEffect(() => { sprawdzClaude(); }, []);
  return <><Grupa tytul={T.polaczenie}><Polacz />{claude.ok && <div className="flex flex-wrap items-center gap-2"><button type="button" className="guzik maly" onClick={zaloguj}>{T.zmienKonto}</button><button type="button" className="guzik maly" disabled={sprawdza} onClick={sprawdzClaude}><RotateCw size={14} />{sprawdza ? T.sprawdzam : T.sprawdz}</button></div>}</Grupa>
    <Grupa tytul={T.limit} opis={l ? T.limitStan(chwila(l.kiedy)) : T.limitNieznany}>{l && <div id="limity"><Zuzycie tytul={T.limitGodziny} d={l.godziny} /><Zuzycie tytul={T.limitTydzien} d={l.tydzien} /></div>}</Grupa>
    <div className="mt-6 border-t border-linia"><Wlacznik k="zapasowy" tytul={T.zapasowy} opis={T.zapasowyOpis} /></div></>;
}
function OAplikacji() {
  const wersja = uzyj(s => s.wersja), nowa = uzyj(s => s.nowaWersja), czeka = uzyj(s => s.akt === 'czeka'), [stan, setStan] = useState(null), sprawdz = async () => { setStan('trwa'); setStan(await sprawdzAktualizacje()); };
  return <><div className="flex items-center gap-4 pb-5"><Znaczek size={60} /><div><p className="text-[22px] leading-tight font-semibold tracking-[-.02em]">OpenBlips</p><p className="text-cichy">{T.wersja} {wersja}</p></div></div>
    <Rzad tytul={T.aktualizacje} opis={<span role="status">{czeka ? T.akt.czeka : nowa ? T.akt.jest(nowa) : T.stanAkt[stan] ?? T.aktOpis}</span>}><button type="button" className="lacze" onClick={() => strona('nowosci')}>{T.coNowego}</button>{czeka ? <button type="button" className="guzik" onClick={nieCzekaj}>{T.anuluj}</button> : nowa ? <button type="button" id="zaktualizujUst" className="guzik glowny" onClick={e => zaktualizuj(odPrzycisku(e))}>{T.akt.zrob}</button> : <button type="button" id="sprawdzAkt" className="guzik" disabled={stan === 'trwa'} onClick={sprawdz}>{stan === 'trwa' ? T.sprawdzam : T.sprawdzAkt}</button>}</Rzad>
    <Rzad tytul={T.wprowadzenie} opis={T.wprowadzenieOpis}><button type="button" id="pokazWstep" className="guzik" onClick={() => ustaw({ dzial: null, wstep: true })}>{T.pokaz}</button></Rzad>
    <Rzad tytul={T.kod} opis={T.kodOpis}><button type="button" className="guzik" onClick={() => strona('github')}>{T.github}</button></Rzad></>;
}
const TRESC = { ogolne: Ogolne, wyglad: Wyglad, zespol: Zespol, praca: Praca, claude: Claude, dane: Dane, o: OAplikacji };

export function Ustawienia() {
  const dzial = uzyj(s => s.dzial), agent = uzyj(s => s.agent), zakresStanu = uzyj(s => s.zakres), jestTu = uzyj(s => !!s.aktywny && !!s.agent && !!s.stan?.sklad.includes(s.agent)), tylkoTu = uzyj(s => !!s.agenciP[s.agent]?.tylkoTu), zakres = tylkoTu || (jestTu && zakresStanu === 'projekt') ? 'projekt' : 'wszedzie', projekt = uzyj(s => s.projekty[s.aktywny]?.nazwa), Tresc = TRESC[dzial], przewijak = useRef();
  useEffect(() => { przewijak.current?.scrollTo(0, 0); }, [dzial, agent]);
  return <Dialog.Root open={!!dzial} onOpenChange={o => !o && zamknijUstawienia()}><Dialog.Portal>{dzial && <Dialog.Content id="ustawienia" aria-describedby={undefined} onOpenAutoFocus={e => { e.preventDefault(); document.querySelector('#ustawienia [aria-current]')?.focus(); }} onCloseAutoFocus={e => e.preventDefault()} onEscapeKeyDown={e => { if (agent) { e.preventDefault(); ustaw({ agent: null }); } }} onInteractOutside={e => e.preventDefault()} className="okienko trzymaj fixed inset-0 z-20 grid grid-cols-[272px_minmax(0,1fr)] bg-okno outline-none">
    <aside className="flex min-h-0 flex-col border-r border-linia bg-bok"><header className="ciagnij flex h-13 flex-none items-center px-3"><button type="button" id="zamknijUstawienia" className="trzymaj flex h-8 items-center gap-1.5 rounded-full pr-3.5 pl-2.5 text-cichy hover:bg-dotyk hover:text-tekst" onClick={zamknijUstawienia}><ArrowLeft size={16} />{T.wrocUst}</button></header>
      <Dialog.Title className="px-5 pt-1 pb-3 text-[19px] font-semibold tracking-[-.015em]">{T.ustawienia}</Dialog.Title>
      <nav aria-label={T.ustawienia} className="flex-1 px-2"><ul className="grid gap-0.5">{Object.entries(DZIALY).map(([k, Z]) => <li key={k}><button type="button" data-dzial={k} aria-current={dzial === k ? 'page' : undefined} className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium transition-colors', dzial === k ? 'bg-[color-mix(in_srgb,var(--tekst)_9%,transparent)]' : 'text-cichy hover:bg-dotyk hover:text-tekst')} onClick={() => ustaw({ dzial: k, agent: null })}><Z size={17} />{T.dzialy[k]}</button></li>)}</ul></nav><Powiadom /></aside>
    <div className="flex min-h-0 flex-col [--spod:var(--okno)]"><header className="ciagnij h-13 flex-none" />
      <div ref={przewijak} className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-[800px] px-10 pb-14">
        {agent && <button type="button" id="wrocAgenci" className="-ml-2.5 mb-1 flex h-8 items-center gap-1.5 rounded-full pr-3.5 pl-2 text-cichy hover:bg-dotyk hover:text-tekst" onClick={() => ustaw({ agent: null })}><ArrowLeft size={16} />{T.dzialy.zespol}</button>}
        <h2 className="mb-5 text-[26px] leading-tight font-semibold tracking-[-.02em]">{agent ? (agent === 'nowy' ? T.nowyAgent : T.edytujAgenta) : T.dzialy[dzial]}</h2>{agent && jestTu && !tylkoTu && <div className="-mt-2 mb-7 flex flex-wrap items-center gap-x-4 gap-y-2"><Zakres zakres={zakres} />{zakres === 'projekt' && <span className="min-w-0 truncate text-[13.5px] text-cichy">{projekt}</span>}</div>}{agent ? <Agent key={`${agent}:${zakres}`} k={agent} zakres={zakres} /> : <Tresc />}</div></div></div>
  </Dialog.Content>}</Dialog.Portal></Dialog.Root>;
}
