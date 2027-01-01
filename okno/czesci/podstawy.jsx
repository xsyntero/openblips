// Klocki wspólne: twarze agentów, menu, dymki, okienka. Zachowanie z Radix, wzory z shadcn/ui.
import { useEffect, useState } from 'react';
import { DropdownMenu, Tooltip, Dialog, Switch } from 'radix-ui';
import { clsx } from 'clsx';
import { Brush, Gamepad2, Hammer, Map, ScanSearch, X, FilePen, BookOpen, Monitor, Smartphone, MousePointerClick, TextCursorInput, Image, Keyboard, Shapes, Type, ScanEye, Search, Check, Puzzle, GraduationCap, Globe, Library, ChartColumn, AudioLines, SpellCheck, Languages, SquareTerminal, Wrench } from 'lucide-react';
import { uzyj } from '../dane.js';
import { dlugo, T } from '../teksty.js';
import { Blip } from './blip.jsx';

export const SPOKOJ = new URLSearchParams(location.search).has('spokoj');
export { clsx };

/* ── Kto jest kim. Głowę i kolor (.ag-…) ustawia dane.js według wyboru użytkownika ── */
const ZNAKI = {
  planista: { Znak: Map }, budowniczy: { Znak: Hammer }, programista: { Znak: Gamepad2 }, grafik: { Znak: Brush }, tester: { Znak: ScanSearch },
  badacz: { Znak: Library }, analityk: { Znak: ChartColumn }, dzwiekowiec: { Znak: AudioLines }, redaktor: { Znak: SpellCheck }, tlumacz: { Znak: Languages },
  narzedziowiec: { Znak: Wrench },
};
/** Mały znak zajęcia. Agenci dodani przez użytkownika mają wspólny. */
export const znakAgenta = k => ZNAKI[k]?.Znak ?? Puzzle;
/** Czynność → [znak przy kroku, mina podczas pracy]. */
const CZYNNOSCI = { pisze: [FilePen, 'pisze'], zapisuje: [FilePen, 'pisze'], poprawia: [FilePen, 'pisze'], czyta: [BookOpen, 'oglada'], przeglada: [Search, 'oglada'], otwieraTel: [Smartphone, 'oglada'], otwieraKomp: [Monitor, 'oglada'], klika: [MousePointerClick, 'oglada'], trzyma: [MousePointerClick, 'oglada'], wypelnia: [TextCursorInput, 'pisze'],
  klawisze: [Keyboard, 'pisze'], ikony: [Shapes, 'oglada'], umiejetnosc: [GraduationCap, 'oglada'], uruchamia: [SquareTerminal, 'pracuje'], szuka: [Globe, 'oglada'], strona: [Globe, 'oglada'], czcionka: [Type, 'oglada'], czytelnosc: [ScanEye, 'oglada'], ekran: [Image, 'oglada'], czytaWiad: [BookOpen, 'oglada'], czytaUwagi: [BookOpen, 'oglada'], czytaZadanie: [BookOpen, 'oglada'], mysli: [Check, 'mysli'], obmysla: [Check, 'mysli'] };
const MINA = (stan, teraz) => ({ pyta: 'pyta', zatrzymany: 'spi', 'skończył': 'gotowe', pracuje: CZYNNOSCI[teraz?.[0]]?.[1] ?? 'pracuje' }[stan] ?? 'czeka');
/** Twarz agenta. Rusza się tylko wtedy, gdy agent pracuje albo na Ciebie czeka. */
export function Twarz({ k, stan, teraz, size = 36, znak = false, swietuje = false, className }) {
  const glowa = uzyj(s => s.role[k].glowa), Znak = znakAgenta(k), [swiezo, setSwiezo] = useState(false), koniec = stan === 'skończył';
  useEffect(() => { if (!koniec) return setSwiezo(true); const t = setTimeout(() => setSwiezo(false), 4500); return () => clearTimeout(t); }, [koniec]);
  const zyje = !SPOKOJ && (swietuje || stan === 'pracuje' || stan === 'pyta' || (koniec && swiezo));
  return <span className={clsx(`ag-${k} relative inline-block flex-none`, className)} style={{ width: size, height: size }} aria-hidden="true">
    <Blip glowa={glowa} size={size} mina={swietuje ? 'swieto' : MINA(stan, teraz)} zyje={zyje} />
    {znak && <span className="absolute -right-2 -bottom-1.5 grid place-items-center rounded-full bg-[var(--spod,var(--okno))] text-at" style={{ width: size * .42, height: size * .42 }}><Znak size={size * .3} strokeWidth={2.4} /></span>}
  </span>;
}
export const Imie = ({ k, className }) => <b className={clsx(`ag-${k} font-semibold text-at`, className)}>{uzyj(s => s.role[k].nazwa)}</b>;

/** Zegar pracy: tyka tylko u tego, kto pracuje. */
export function Czas({ a }) {
  const [, tik] = useState(0);
  useEffect(() => { if (!a?.od) return; const t = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(t); }, [a?.od]);
  const ms = (a?.czas ?? 0) + (a?.od ? Date.now() - a.od : 0); return ms > 900 ? <span className="tabular-nums">{dlugo(ms)}</span> : null;
}

export const ZnakKroku = ({ t, ...p }) => { const Z = CZYNNOSCI[t?.[0]]?.[0] ?? Check; return <Z size={14} strokeWidth={2} {...p} />; };

/** Plakietka przy pliku: nowy albo zmieniony. Zieleń ma kryjące tło, bo na podświetlonym wierszu traciła kontrast. Nie kłaść plakietki wprost na --uniesione: w jasnym motywie ma tam 4,34:1. Pilnuje tego test/agenci.mjs. */
export const JakPlik = ({ jak }) => <span className={clsx('plakietka flex-none rounded-full px-2 py-px text-[12px]', jak === 'nowy' ? 'bg-[color-mix(in_srgb,var(--dobrze)_10%,var(--spod,var(--okno)))] text-dobrze' : 'bg-dotyk text-cichy')}>{T.plikJak[jak]}</span>;

/** Wygląd odpowiedzi do wyboru; obok stoi ukryte pole radio z klasą peer. */
export const PIGULKA = 'flex min-h-9 items-center rounded-full px-4 py-1.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] transition-colors peer-checked:bg-pelny peer-checked:font-medium peer-checked:text-na-pelnym peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tekst hover:bg-dotyk';
export const Podpowiedz = ({ t, children, side = 'bottom' }) => <Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content side={side} sideOffset={6} className="okienko z-50 max-w-64 rounded-lg bg-pelny px-2.5 py-1.5 text-[13px] leading-snug text-na-pelnym">{t}</Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
export const Podpowiedzi = ({ children }) => <Tooltip.Provider delayDuration={500}>{children}</Tooltip.Provider>;

export const Menu = ({ open, onOpenChange, trigger, children, onCloseAutoFocus }) => <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}><DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
  <DropdownMenu.Portal><DropdownMenu.Content id="menu" align="start" sideOffset={6} onCloseAutoFocus={onCloseAutoFocus} className="okienko trzymaj z-50 min-w-48 rounded-2xl border border-linia bg-najwyzej p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/.35)]">{children}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>;
export const Pozycja = ({ id, Znak, onSelect, zle, children }) => <DropdownMenu.Item id={id} onSelect={onSelect} className={clsx('flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 outline-none data-highlighted:bg-dotyk', zle && 'text-zle')}><Znak size={16} />{children}</DropdownMenu.Item>;

export const Okienko = ({ id, open, onOpenChange, tytul, opis, children }) => <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
  <Dialog.Content id={id} className="okienko trzymaj fixed top-1/2 left-1/2 z-50 flex max-h-[70vh] w-[min(460px,calc(100vw-48px))] -translate-1/2 flex-col rounded-3xl border border-linia bg-najwyzej p-5 shadow-[0_24px_64px_-16px_rgb(0_0_0/.5)] outline-none">
    <Dialog.Title className="pr-10 text-[19px] leading-snug font-semibold tracking-[-.01em]">{tytul}</Dialog.Title><Dialog.Description className="mt-1 text-cichy">{opis}</Dialog.Description>
    <Dialog.Close className="kolko absolute top-4 right-4" aria-label={T.zamknij}><X size={17} /></Dialog.Close>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;

/** Wybór jednej z kilku krótkich możliwości, z polami radio pod spodem. Etykieta z ukrytym polem jest wszędzie `relative`: inaczej pole leży poza przewijaną treścią i fokus może przesunąć okno. */
export const Wybor = ({ nazwa, etykieta, opcje, wartosc, zmien }) => <div role="radiogroup" aria-label={etykieta} className="flex w-fit flex-wrap rounded-[20px] bg-dotyk p-1">{opcje.map(([v, n]) => <label key={String(v)} className="relative cursor-pointer"><input type="radio" className="peer sr-only" name={nazwa} value={String(v)} checked={wartosc === v} onChange={() => zmien(v)} /><span className="flex h-8 items-center rounded-full px-3.5 text-[13.5px] text-cichy transition-colors peer-checked:bg-najwyzej peer-checked:font-medium peer-checked:text-tekst peer-checked:shadow-[inset_0_0_0_1px_var(--linia-mocna)] peer-focus-visible:outline-2 peer-focus-visible:outline-tekst hover:text-tekst">{n}</span></label>)}</div>;
export const Przelacznik = ({ id, etykieta, wlaczony, zmien, nie = false }) => <Switch.Root id={id} aria-label={etykieta} checked={wlaczony} disabled={nie} onCheckedChange={zmien} className="relative h-7 w-12 flex-none rounded-full bg-linia-mocna transition-colors disabled:opacity-45 data-[state=checked]:bg-pelny"><Switch.Thumb className="block size-[22px] translate-x-[3px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/.35)] transition-transform data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-na-pelnym" /></Switch.Root>;
/** Pole tekstowe w ustawieniach. */
export const POLE = 'w-full rounded-2xl bg-uniesione px-4 py-2.5 shadow-[inset_0_0_0_1px_var(--linia-mocna)] outline-none placeholder:text-cichy focus:shadow-[inset_0_0_0_1.5px_var(--tekst)]';
