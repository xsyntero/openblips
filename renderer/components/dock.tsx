// The bottom of the sidebar: how much of the Claude limit is used, how busy the computer is and whether Claude is connected. Details open in a small window above it.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Popover } from 'radix-ui';
import { Check, CircleAlert, Settings, X } from 'lucide-react';
import { useStore, appUsage, openSettings, signInNow } from '../store.ts';
import { limitsNow, LOW, shownPercent, type LimitNow } from '../limit.ts';
import { capitalize, momentOf, resetWhen, T } from '../text.ts';
import { play } from '../motion.ts';
import { clsx } from './primitives.tsx';
import type { AppUsage, Load } from '../../src/shared/ipc.ts';

const ease = (x: number) => 1 - (1 - x) ** 3;
/** A ring of two turning halves, so the browser never paints the arc again. The ball at its end is the ball of the brand. */
function Ring({ used, size, w, from }: { used: number; size: number; w: number; from?: number }) {
  const box = useRef<HTMLSpanElement>(null), before = useRef(from ?? used);
  const turn = (x: number) => [-135 + 360 * Math.min(x, .5), -135 + 360 * Math.max(x - .5, 0), 360 * x].map(a => `rotate(${a}deg)`) as [string, string, string], seen = (i: number, x: number) => ((i === 0 && x <= 0) || (i === 1 && x <= .5) ? 0 : 1), now = turn(used);
  useLayoutEffect(() => {
    const start = before.current; before.current = used; if (start === used) return; const at = Array.from({ length: 25 }, (_, i) => start + (used - start) * ease(i / 24));
    const moves = [...box.current!.querySelectorAll('[data-turns]')].map((e, i) => play(e, at.map(x => ({ transform: turn(x)[i]!, opacity: seen(i, x) })), { duration: 620, easing: 'linear' })); return () => moves.forEach(a => a?.cancel());
  }, [used]);
  return <span ref={box} className={clsx('limit-ring', used >= LOW && 'is-bad')} style={{ width: size, height: size, '--w': `${w}px` } as CSSProperties} aria-hidden="true"><i className="track" /><span className="half right-0"><i data-turns className="right-0" style={{ transform: now[0], opacity: seen(0, used) }} /></span><span className="half left-0"><i data-turns className="left-0" style={{ transform: now[1], opacity: seen(1, used) }} /></span><span data-turns className="orbit" style={{ transform: now[2] }}><i /></span></span>;
}
/** The limits as they are now. When one of them resets, the ring empties by itself. */
function useLimits() {
  const l = useStore(s => s.settings.limit), [, look] = useState(0), all = limitsNow(l, Date.now()), next = Math.min(...all.map(x => x.resetsAt ?? Infinity));
  useEffect(() => { if (!Number.isFinite(next)) return; const t = setTimeout(() => look(n => n + 1), Math.min(next - Date.now() + 500, 2 ** 31 - 1)); return () => clearTimeout(t); }, [next]);
  return { all, when: l?.when };
}
interface DetailsProps { id: string; title: string; dock: RefObject<HTMLElement | null>; trigger: ReactNode; children: ReactNode }
/** The window with details. The focus goes in, and Esc brings it back to the row. */
const Details = ({ id, title, dock, trigger, children }: DetailsProps) => <Popover.Root><Popover.Anchor virtualRef={dock as RefObject<HTMLElement>} /><Popover.Trigger asChild>{trigger}</Popover.Trigger>
  <Popover.Portal><Popover.Content id={id} side="top" align="start" sideOffset={8} collisionPadding={10} aria-label={title} tabIndex={-1} onOpenAutoFocus={e => { e.preventDefault(); (e.currentTarget as HTMLElement).focus({ preventScroll: true }); }} className="details no-drag z-50 max-h-(--radix-popover-content-available-height) w-[340px] overflow-y-auto rounded-[20px] border border-line-strong bg-elevated px-4.5 pt-4 pb-4.5 shadow-[0_24px_50px_-18px_var(--shade)] outline-none">
    <header className="mb-1 flex items-center justify-between"><h3 className="text-base font-semibold">{title}</h3><Popover.Close className="icon-btn -mr-1.5" aria-label={T.close}><X size={16} /></Popover.Close></header>{children}</Popover.Content></Popover.Portal></Popover.Root>;
const NOTE = 'mt-3 text-[13px] leading-[1.45] text-pretty text-quiet';

/** What to say about one limit under its number. */
const limitWords = (l: LimitNow, when: (long: boolean) => string) => (l.reset ? T.alreadyReset : l.resetsAt === null ? T.limitUsedOnly : l.used >= 1 ? T.limitOut(when(false)) : l.used >= LOW ? T.limitLow(when(false)) : T.limitUsedResets(when(false)));
function Limit({ dock }: { dock: RefObject<HTMLElement | null> }) {
  const { all, when } = useLimits(), resumes = useStore(s => s.settings.autoResume), first = all[0], worst = first?.used ?? 0, at = (l: LimitNow) => (long: boolean) => resetWhen(l.resetsAt!, long);
  return <Details id="limitDetails" title={T.limitClaude} dock={dock} trigger={<button type="button" id="limitRow" className="dock-row"><Ring used={worst} size={30} w={4.5} /><span className="min-w-0 flex-1">{first
    ? <><b>{(first.which === 'week' ? T.limitWeekShort : T.limitFiveShort)(shownPercent(first.used))}</b><small>{first.reset || first.resetsAt === null || first.used >= LOW ? limitWords(first, at(first)) : <><span className="wide-only">{limitWords(first, at(first))}</span><span className="narrow-only">{T.limitResets(at(first)(false))}</span></>}</small></>
    : <><b>{T.limitClaude}</b><small>{T.limitLater}</small></>}</span></button>}>
    {first ? <>{[...all].sort((a, b) => a.which.localeCompare(b.which)).map(l => <div key={l.which} className="flex items-center gap-4 py-2"><Ring used={l.used} from={0} size={54} w={6} /><div className="min-w-0"><b className="block font-semibold">{l.which === 'week' ? T.limitWeek : T.limitHours}</b><span className="block tabular-nums">{T.limitUsed(shownPercent(l.used))}</span><small className="block text-[13px] text-quiet">{l.reset ? T.alreadyReset : l.resetsAt !== null && T.limitResets(at(l)(true))}</small></div></div>)}
      <p className={NOTE}>{worst >= 1 ? `${T.limitTitle}. ${resumes ? T.limitOutHint : T.limitHint}` : worst >= LOW ? (resumes ? T.limitLowHint : T.limitLowManual) : T.limitWhich} {T.limitAsOf(momentOf(when!))}</p></> : <p className={NOTE}>{T.limitUnknown}</p>}</Details>;
}

/** From these values on a bar is red. */
const FULL = { cpu: 85, memory: 90 }, busy = (l: Load) => (l.cpu >= FULL.cpu || l.memory >= FULL.memory ? 2 : l.cpu >= 30 ? 1 : 0);
const Meter = ({ name, n, bad }: { name: string; n: number; bad: boolean }) => <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1.5 text-[13.5px]"><span>{name}</span><b className="font-semibold tabular-nums">{n}%</b><span className="meter" aria-hidden="true"><i className={clsx(bad && 'is-bad')} style={{ transform: `scaleX(${n / 100})` }} /></span></div>;
/** The app's own share. Asked for only while the details are open. */
function OwnUse() {
  const [u, setU] = useState<AppUsage | null>(null);
  useEffect(() => { let live = true, t: ReturnType<typeof setTimeout>; const ask = async (next: number) => { const r = await appUsage(); if (!live) return; setU(r); t = setTimeout(() => ask(2000), next); }; ask(700); return () => { live = false; clearTimeout(t); }; }, []);
  return <div className="mt-4 flex min-h-11 items-center gap-3 border-t border-line pt-3"><span className="mint-dot" aria-hidden="true" /><span className="min-w-0 flex-1"><b className="block text-[13.5px] font-semibold">OpenBlips</b><small className="block text-[13px] text-quiet">{T.loadApp}</small></span>{u && <span className="text-right tabular-nums"><b className="block text-[13.5px] font-semibold">{u.cpu === null ? '…' : u.cpu < 1 ? T.loadUnder : `${Math.round(u.cpu)}%`}</b><small className="block text-[13px] text-quiet">{Math.round(u.memory / 1048576)} MB</small></span>}</div>;
}
function Computer({ dock }: { dock: RefObject<HTMLElement | null> }) {
  const l = useStore(s => s.load);
  return <Details id="loadDetails" title={T.loadTitle} dock={dock} trigger={<button type="button" id="loadRow" className="dock-row"><span className="bars" aria-hidden="true">{(['cpu', 'memory'] as const).map(k => <span key={k}><i className={clsx(l && l[k] >= FULL[k] && 'is-bad')} style={{ transform: `scaleY(${(l?.[k] ?? 0) / 100})` }} /></span>)}</span>
    <span className="min-w-0 flex-1"><b>{l ? [T.loadLow, T.loadSome, T.loadHigh][busy(l)] : T.loadTitle}</b><small>{l ? T.loadLine(l.cpu, l.memory) : T.checkingLabel}</small></span></button>}>
    {l && <div className="mt-2 grid grid-cols-2 gap-5"><Meter name={T.processor} n={l.cpu} bad={l.cpu >= FULL.cpu} /><Meter name={T.memoryOf} n={l.memory} bad={l.memory >= FULL.memory} /></div>}<OwnUse />{l && busy(l) === 2 && <p className={NOTE}>{T.loadHint}</p>}</Details>;
}
/** Later the picture and the name of the account go here; the height of the row will not change. */
function Account() {
  const c = useStore(s => s.claude), missing = !c.ok && 'reason' in c && c.reason === 'missing', plan = c.ok && c.plan;
  return <div className="dock-row is-account"><span className={clsx('link-state', !c.ok && 'is-off')} aria-hidden="true">{c.ok ? <Check size={16} strokeWidth={2.8} /> : <CircleAlert size={16} strokeWidth={2.2} />}</span>
    <span className="min-w-0 flex-1" id="claudeState">{c.ok ? <><b><span className="wide-only">{T.claudeOn}</span><span className="narrow-only">Claude</span></b>{plan && <small>{T.planNamed(capitalize(plan))}</small>}</> : <><b>Claude</b><button type="button" className="link block text-[12.5px]" onClick={() => (missing ? openSettings('claude') : signInNow())}>{missing ? T.install : T.signInNow}</button></>}</span>
    <button type="button" id="showSettings" className="btn small on-backdrop flex-none" title="Ctrl + ," onClick={() => openSettings('general')}><Settings size={15} />{T.settings}</button></div>;
}
export function Dock() {
  const box = useRef<HTMLElement>(null);
  return <footer ref={box} id="dock" className="mr-(--gap) ml-3 flex-none border-t border-line pt-[7px] pb-[9px] low:pt-1 low:pb-1.5"><Limit dock={box} /><Computer dock={box} /><Account /></footer>;
}
