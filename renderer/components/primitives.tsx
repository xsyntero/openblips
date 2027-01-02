// Shared building blocks: agent faces, menus, tooltips, dialogs. Behavior from Radix, patterns from shadcn/ui.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DropdownMenu, Tooltip, Dialog, Switch } from 'radix-ui';
import { clsx } from 'clsx';
import { Brush, Gamepad2, Hammer, Map, ScanSearch, X, FilePen, BookOpen, Monitor, Smartphone, MousePointerClick, TextCursorInput, Image, Keyboard, Shapes, Type, ScanEye, Search, Check, Puzzle, GraduationCap, Globe, Sparkles, Library, ChartColumn, AudioLines, SpellCheck, Languages, SquareTerminal, Wrench, type LucideIcon, type LucideProps } from 'lucide-react';
import { useStore } from '../store.ts';
import { duration, T } from '../text.ts';
import { film } from '../motion.ts';
import { COLORS } from '../../src/appearance.ts';
import { Blip, picture, type Mood } from './blip.tsx';
import type { AgentKey } from '../../src/shared/agents.ts';
import type { WindowRoles } from '../types.ts';
import type { Activity, AgentState, AgentStatus, FileChange as Change } from '../../src/shared/conversation.ts';

export const STILL = new URLSearchParams(location.search).has('still');
export { clsx };

/* ── Who is who. store.ts sets the head and color (.ag-…) according to the user's choice ── */
const ICONS: Record<AgentKey, { Icon: LucideIcon }> = {
  planner: { Icon: Map }, builder: { Icon: Hammer }, coder: { Icon: Gamepad2 }, artist: { Icon: Brush }, tester: { Icon: ScanSearch },
  researcher: { Icon: Library }, analyst: { Icon: ChartColumn }, soundDesigner: { Icon: AudioLines }, editor: { Icon: SpellCheck }, translator: { Icon: Languages },
  toolmaker: { Icon: Wrench },
};
/** A small icon of the agent's job. Agents added by the user share one. */
export const agentIcon = (k: AgentKey) => ICONS[k]?.Icon ?? Puzzle;
/** Activity → [icon next to the step, mood while working]. */
const ACTIVITIES: Record<string, [icon: LucideIcon, mood: Mood]> = { writes: [FilePen, 'writes'], saves: [FilePen, 'writes'], fixes: [FilePen, 'writes'], reads: [BookOpen, 'looks'], looksThrough: [Search, 'looks'], opensPhone: [Smartphone, 'looks'], opensDesktop: [Monitor, 'looks'], clicks: [MousePointerClick, 'looks'], holds: [MousePointerClick, 'looks'], fillsIn: [TextCursorInput, 'writes'],
  keyboard: [Keyboard, 'writes'], icons: [Shapes, 'looks'], skill: [GraduationCap, 'looks'], runs: [SquareTerminal, 'working'], searches: [Globe, 'looks'], page: [Globe, 'looks'], font: [Type, 'looks'], effect: [Sparkles, 'looks'], readability: [ScanEye, 'looks'], screen: [Image, 'looks'], readsMessage: [BookOpen, 'looks'], readsNotes: [BookOpen, 'looks'], readsTask: [BookOpen, 'looks'], thinking: [Check, 'thinking'], plans: [Check, 'thinking'] };
const MOOD = (state: AgentStatus | undefined, now: Activity | undefined): Mood => (({ asks: 'asks', stopped: 'sleeps', 'finished': 'done', working: ACTIVITIES[now?.[0]!]?.[1] ?? 'working' } as Partial<Record<AgentStatus, Mood>>)[state!] ?? 'waiting');
/** An agent's face. It moves only when the agent is working or waiting for you. */
export function Face({ k, state, now, size = 36, icon = false, celebrating = false, className }: { k: AgentKey; state?: AgentStatus | undefined; now?: Activity | undefined; size?: number; icon?: boolean; celebrating?: boolean | undefined; className?: string | undefined }) {
  const head = useStore(s => s.roles[k]!.head), Icon = agentIcon(k), [freshly, setFreshly] = useState(false), finish = state === 'finished';
  useEffect(() => { if (!finish) return setFreshly(true); const t = setTimeout(() => setFreshly(false), 4500); return () => clearTimeout(t); }, [finish]);
  const alive = !STILL && (celebrating || state === 'working' || state === 'asks' || (finish && freshly)), mood = celebrating ? 'party' : MOOD(state, now), box = useRef<HTMLSpanElement>(null);
  // The update scene keeps its own clock, shared by three programs, so it stays as it is.
  useLayoutEffect(() => { if (alive && !box.current!.closest('.update-scene')) film(box.current!); }, [alive, mood, head]);
  return <span ref={box} className={clsx(`ag-${k} relative inline-block flex-none`, className)} style={{ width: size, height: size }} aria-hidden="true">
    <Blip head={head} size={size} mood={mood} alive={alive} />
    {icon && <span className="absolute -right-2 -bottom-1.5 grid place-items-center rounded-full bg-[var(--base,var(--surface))] text-at" style={{ width: size * .42, height: size * .42 }}><Icon size={size * .3} strokeWidth={2.4} /></span>}
  </span>;
}
/** A small face that only stands there: one picture instead of a drawing of a dozen elements. For lists with many of them. */
export const Small = ({ k, ...p }: { k: AgentKey; size: number; className?: string | undefined }) => <Faces {...p} look={useStore(s => lookOf(s.roles, [k]))} />;
/** How far the next face of a team stands, in widths of a face. */
const STEP = 7 / 9;
/** The address of one picture with the faces of a team. A row of a long list takes it ready from the list, so it does not have to watch the store. */
export const lookOf = (roles: WindowRoles, team: AgentKey[]) => picture(team.map(k => [roles[k]!.head, COLORS[roles[k]!.color][0]]), STEP);
export const Faces = ({ look, n = 1, size, className }: { look: string; n?: number; size: number; className?: string | undefined }) => <img src={look} width={size * (1 + (n - 1) * STEP)} height={size * 122 / 110} style={{ marginTop: -size * 12 / 110 }} className={clsx('small-face max-w-none flex-none', className)} alt="" draggable={false} />;
export const AgentName = ({ k, className }: { k: AgentKey; className?: string | undefined }) => <b className={clsx(`ag-${k} font-semibold text-at`, className)}>{useStore(s => s.roles[k]!.name)}</b>;

/** The work clock: it ticks only for the one who is working. */
export function Elapsed({ a }: { a: AgentState | undefined }) {
  const [, tick] = useState(0);
  useEffect(() => { if (!a?.from) return; const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, [a?.from]);
  const ms = (a?.time ?? 0) + (a?.from ? Date.now() - a.from : 0); return ms > 900 ? <span className="tabular-nums">{duration(ms)}</span> : null;
}

export const StepIcon = ({ t, ...p }: { t: Activity | undefined } & LucideProps) => { const Z = ACTIVITIES[t?.[0]!]?.[0] ?? Check; return <Z size={14} strokeWidth={2} {...p} />; };

/** A badge next to a file: new or changed. The green one has an opaque background, because on a highlighted row it lost contrast. Do not put a badge straight on --raised: in the light theme it has 4.34:1 there. test/agents.ts guards this. */
export const FileChange = ({ how }: Pick<Change, 'how'>) => <span className={clsx('badge flex-none rounded-full px-2 py-px text-[12px]', how === 'created' ? 'bg-[color-mix(in_srgb,var(--good)_10%,var(--base,var(--surface)))] text-good' : 'bg-tint text-quiet')}>{T.fileChange[how]}</span>;

/** The look of an answer to choose; a hidden radio input with the peer class stands next to it. */
export const PILL = 'flex min-h-9 items-center rounded-full px-4 py-1.5 shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors peer-checked:bg-solid peer-checked:font-medium peer-checked:text-on-solid peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:bg-tint';
export const Hint = ({ t, children, side = 'bottom' }: { t: ReactNode; children: ReactNode; side?: 'top' | 'right' | 'bottom' | 'left' }) => <Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content side={side} sideOffset={6} className="modal z-50 max-w-64 rounded-lg bg-solid px-2.5 py-1.5 text-[13px] leading-snug text-on-solid">{t}</Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
export const Hints = ({ children }: { children: ReactNode }) => <Tooltip.Provider delayDuration={500}>{children}</Tooltip.Provider>;

interface MenuProps { title?: string | undefined; align?: 'start' | 'end'; open: boolean; onOpenChange: (open: boolean) => void; trigger: ReactNode; children: ReactNode; onCloseAutoFocus?: (e: Event) => void }
export const Menu = ({ title, align = 'start', open, onOpenChange, trigger, children, onCloseAutoFocus }: MenuProps) => <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}><DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
  <DropdownMenu.Portal><DropdownMenu.Content id="menu" align={align} sideOffset={6} collisionPadding={10} onCloseAutoFocus={onCloseAutoFocus} className="modal no-drag z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 overflow-y-auto rounded-2xl border border-line bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/.35)]">{title && <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-[13px] text-quiet">{title}</DropdownMenu.Label>}{children}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>;
export const MenuItem = ({ id, Icon, onSelect, bad, children }: { id?: string; Icon: LucideIcon; onSelect: (e: Event) => void; bad?: boolean; children: ReactNode }) => <DropdownMenu.Item id={id} onSelect={onSelect} className={clsx('flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 outline-none data-highlighted:bg-tint', bad && 'text-bad')}><Icon size={16} />{children}</DropdownMenu.Item>;

interface ModalProps { id?: string; open: boolean; onOpenChange: (open: boolean) => void; title: ReactNode; description: ReactNode; children?: ReactNode }
export const Modal = ({ id, open, onOpenChange, title, description: describe, children }: ModalProps) => <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
  <Dialog.Content id={id} className="modal no-drag fixed top-1/2 left-1/2 z-50 flex max-h-[70vh] w-[min(460px,calc(100vw-48px))] -translate-1/2 flex-col rounded-3xl border border-line bg-elevated p-5 shadow-[0_24px_64px_-16px_rgb(0_0_0/.5)] outline-none">
    <Dialog.Title className="pr-10 text-[19px] leading-snug font-semibold tracking-[-.01em]">{title}</Dialog.Title><Dialog.Description className="mt-1 text-quiet">{describe}</Dialog.Description>
    <Dialog.Close className="icon-btn absolute top-4 right-4" aria-label={T.close}><X size={17} /></Dialog.Close>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;

/** A choice of one of a few short options, with radio inputs underneath. A label with a hidden input is `relative` everywhere: otherwise the input lies outside the scrolled content and focus can move the window. */
interface ChoiceProps<V> { name: string; label: string; options: readonly (readonly [value: V, name: ReactNode])[]; value: V | null | undefined; change: (v: V) => void }
export const Choice = <V extends string | number | boolean>({ name, label, options, value, change }: ChoiceProps<V>) => <div role="radiogroup" aria-label={label} className="flex w-fit flex-wrap rounded-[20px] bg-tint p-1">{options.map(([v, n]) => <label key={String(v)} className="relative cursor-pointer"><input type="radio" className="peer sr-only" name={name} value={String(v)} checked={value === v} onChange={() => change(v)} /><span className="flex h-8 items-center rounded-full px-3.5 text-[13.5px] text-quiet transition-colors peer-checked:bg-elevated peer-checked:font-medium peer-checked:text-ink peer-checked:shadow-[inset_0_0_0_1px_var(--line-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-ink hover:text-ink">{n}</span></label>)}</div>;
export const Toggle = ({ id, label, enabledSwitch, change, no = false }: { id?: string; label: string; enabledSwitch: boolean; change: (on: boolean) => void; no?: boolean | undefined }) => <Switch.Root id={id} aria-label={label} checked={enabledSwitch} disabled={no} onCheckedChange={change} className="relative h-7 w-12 flex-none rounded-full bg-line-strong transition-colors disabled:opacity-45 data-[state=checked]:bg-solid"><Switch.Thumb className="block size-[22px] translate-x-[3px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/.35)] transition-transform data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-on-solid" /></Switch.Root>;
/** A text field in the settings. */
export const FIELD = 'w-full rounded-2xl bg-raised px-4 py-2.5 shadow-[inset_0_0_0_1px_var(--line-strong)] outline-none placeholder:text-quiet focus:shadow-[inset_0_0_0_1.5px_var(--ink)]';
