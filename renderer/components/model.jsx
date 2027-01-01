// Wybór modelu: pigułka przy polu wiadomości (tylko ten projekt) i lista w ustawieniach. Nazwy i wersje podaje Claude Code.
import { DropdownMenu as M } from 'radix-ui';
import { Check, ChevronDown, ChevronRight, Cpu } from 'lucide-react';
import { uzyj, otworzUstawienia, zmienWProjekcie } from '../store.js';
import { T } from '../text.js';
import { WYSILKI } from '../../src/appearance.mjs';
import { nazwaModelu, rodzina, znajdzModel } from '../../src/model-names.mjs';
import { clsx } from './primitives.jsx';

/** Ile ten model umie się zastanawiać. Nieznany model dostaje zwykły wybór, a taki bez namysłu: pusty. */
export const wysilkiModelu = (id, modele) => znajdzModel(id, modele)?.wysilki ?? WYSILKI.slice(0, 3);
const OKNO = 'okienko trzymaj z-50 max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto rounded-2xl border border-linia bg-najwyzej p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/.35)]';
const WIERSZ = 'flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 outline-none data-highlighted:bg-dotyk data-[state=open]:bg-dotyk';
const Opcja = ({ v, nazwa, opis }) => <M.RadioItem value={v} data-model={v} className={WIERSZ}><span className="min-w-0 flex-1"><span className="block font-medium">{nazwa}</span>{opis && <span className="block text-[13px] leading-snug text-cichy">{opis}</span>}</span><span className="w-4 flex-none"><M.ItemIndicator><Check size={16} strokeWidth={2.6} /></M.ItemIndicator></span></M.RadioItem>;
const Podmenu = ({ id, nazwa, teraz, children }) => <M.Sub><M.SubTrigger id={id} className={WIERSZ}><span className="min-w-0 flex-1">{nazwa}</span>{teraz && <span className="text-[13px] text-cichy">{teraz}</span>}<ChevronRight size={15} className="flex-none text-cichy" /></M.SubTrigger><M.Portal><M.SubContent sideOffset={6} collisionPadding={12} className={clsx(OKNO, 'min-w-52')}>{children}</M.SubContent></M.Portal></M.Sub>;

/** Na czym pracuje zespół (`k` puste) albo jeden agent w otwartym projekcie. */
export function WyborModelu({ k }) {
  const modele = uzyj(s => s.modele), role = uzyj(s => s.role), agenci = uzyj(s => s.agenci), sklad = uzyj(s => s.stan.sklad), zmiany = uzyj(s => s.stan.zmiany), nowy = uzyj(s => s.aktywny === null), klucz = k ?? '*', tu = zmiany?.[klucz] ?? {};
  if (k && (!sklad.includes(k) || role[k].usuniety)) return null;
  const zespol = sklad.length > 1 ? sklad : Object.keys(role).filter(x => !role[x].usuniety && !role[x].wlasny && !role[x].dodatkowa), rozne = [...new Set(zespol.map(x => role[x].model))];
  const wzor = k ? zmiany?.['*']?.model ?? agenci[k]?.model ?? role[k].modelId : null, teraz = tu.model ?? (k ? role[k].modelId : null), nazwa = k ? role[k].model : tu.model ? nazwaModelu(tu.model, modele) : rozne.length > 2 ? T.rozneModele : rozne.join(', ');
  const wysilki = wysilkiModelu(teraz ?? modele[0]?.id, modele), pelna = tu.wysilek && wysilki.includes(tu.wysilek) ? `${nazwa} · ${T.wysilki[tu.wysilek]}` : nazwa, obecne = modele.filter(m => !m.starszy), starsze = modele.filter(m => m.starszy), zmien = z => zmienWProjekcie(klucz, z);
  const wybierz = v => { const model = v || null, zna = model && wysilkiModelu(model, modele); zmien({ model, ...(tu.wysilek && zna && !zna.includes(tu.wysilek) && { wysilek: null }) }); };
  return <M.Root modal={false}><M.Trigger asChild><button type="button" id="model" title={T.zmienModel(pelna)} aria-label={T.zmienModel(pelna)} className="inline-flex h-[30px] min-w-[62px] items-center gap-1.5 rounded-full px-2.5 text-[13.5px] text-cichy transition-colors hover:bg-dotyk hover:text-tekst data-[state=open]:bg-dotyk data-[state=open]:text-tekst"><Cpu size={15} className="flex-none" /><span className="truncate">{pelna}</span><ChevronDown size={14} className="flex-none" /></button></M.Trigger>
    <M.Portal><M.Content id="menuModelu" side="top" align="start" sideOffset={8} collisionPadding={12} className={clsx(OKNO, 'w-[372px] max-w-[calc(100vw-24px)]')}>
      <M.Label className="px-2.5 pt-1.5 pb-1 text-[13px] text-cichy">{k ? T.modelAgentaTu(role[k].nazwa) : nowy ? T.modelZespoluNowy : T.modelZespoluTu}</M.Label>
      <M.RadioGroup value={tu.model ?? ''} onValueChange={wybierz}><Opcja v="" nazwa={k ? T.jakWUstawieniach : T.zalecaneModele} opis={k ? nazwaModelu(wzor, modele) : T.zalecaneModeleOpis} />{obecne.map(m => <Opcja key={m.id} v={m.id} nazwa={m.nazwa} opis={T.modele[rodzina(m.id)]} />)}
        {starsze.length > 0 && <Podmenu id="starsze" nazwa={T.starszeModele} teraz={starsze.find(m => m.id === tu.model)?.nazwa}>{starsze.map(m => <Opcja key={m.id} v={m.id} nazwa={m.nazwa} />)}</Podmenu>}</M.RadioGroup>
      <M.Separator className="mx-2.5 my-1.5 h-px bg-linia" />
      {wysilki.length > 0 && <Podmenu id="ileMysli" nazwa={T.wysilek} teraz={tu.wysilek && T.wysilki[tu.wysilek]}><M.RadioGroup value={tu.wysilek ?? ''} onValueChange={v => zmien({ wysilek: v || null })}><Opcja v="" nazwa={T.jakWUstawieniach} />{wysilki.map(w => <Opcja key={w} v={w} nazwa={T.wysilki[w]} />)}</M.RadioGroup></Podmenu>}
      <M.Item id="modeleUst" className={WIERSZ} onSelect={() => otworzUstawienia('zespol', k)}>{T.wszystkieUstawienia}</M.Item>
      <p className="px-2.5 pt-1 pb-1.5 text-[13px] text-cichy">{T.odNastepnego}</p>
    </M.Content></M.Portal></M.Root>;
}

const Kropka = ({ tak }) => <i className={clsx('size-[18px] flex-none rounded-full transition-shadow', tak ? 'shadow-[inset_0_0_0_5.5px_var(--tekst)]' : 'shadow-[inset_0_0_0_1.5px_var(--cichy)]')} />;
/** Jeden wiersz wyboru z opisem. Pole radio leży pod spodem, więc działa klawiatura. */
export const Wiersz = ({ nazwaPola, v, tak, zmien, nazwa, opis }) => <label className="relative cursor-pointer"><input type="radio" name={nazwaPola} value={v} className="peer sr-only" checked={tak} onChange={() => zmien(v)} /><span className="flex items-center gap-3.5 rounded-2xl px-4 py-3 shadow-[inset_0_0_0_1px_var(--linia)] transition-colors peer-checked:bg-uniesione peer-checked:shadow-[inset_0_0_0_1.5px_var(--tekst)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tekst hover:bg-dotyk"><Kropka tak={tak} /><span className="min-w-0"><b className="block font-semibold">{nazwa}</b>{opis && <span className="block text-[13.5px] text-cichy">{opis}</span>}</span></span></label>;
/** Lista modeli w ustawieniach. `wartosc` null oznacza pierwszy wiersz: według zaleceń. */
export function ListaModeli({ nazwa = 'model', etykieta, wartosc, zmien, zalecane }) {
  const modele = uzyj(s => s.modele), starsze = modele.filter(m => m.starszy), wybrany = wartosc && znajdzModel(wartosc, modele)?.id, daj = v => zmien(v || null), wiersz = m => <Wiersz key={m.id} nazwaPola={nazwa} v={m.id} tak={wybrany === m.id} zmien={daj} nazwa={m.nazwa} opis={m.starszy ? null : T.modele[rodzina(m.id)]} />;
  return <div role="radiogroup" aria-label={etykieta} className="grid gap-1.5"><Wiersz nazwaPola={nazwa} v="" tak={!wybrany} zmien={daj} nazwa={zalecane[0]} opis={zalecane[1]} />{modele.filter(m => !m.starszy).map(wiersz)}
    {starsze.length > 0 && <details className="group" open={starsze.some(m => m.id === wybrany) || undefined}><summary className="inline-flex items-center gap-1.5 py-1.5 text-[13.5px] text-cichy hover:text-tekst"><ChevronRight size={14} className="transition-transform group-open:rotate-90" />{T.starszeModele}</summary><div className="mt-1 grid gap-1.5">{starsze.map(wiersz)}</div></details>}</div>;
}
