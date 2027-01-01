// Updating: the card with the new version, a full window animation and the way back. Three programs draw the same animation in turn (the old version,
// the stand-in window, the new version), so the motion follows the computer's clock, not the moment a window opened. That is why the change is invisible.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Package, X } from 'lucide-react';
import { useStore, set, startUpdate, dontWait, dismissDone, painted, openApp, page } from '../store.ts';
import { T } from '../text.ts';
import { Face } from './primitives.tsx';
import { LogoMark } from './logo.tsx';
import type { CSSProperties, MouseEvent } from 'react';
import type { Point, WindowState } from '../types.ts';

const WHO = ['planner', 'builder', 'artist', 'tester'];
/** phase: running, long, manually (the new version did not report back), done */
export function Picture({ phase, toVersion: target }: { phase: WindowState['update']; toVersion: string | null }) {
  const [clock] = useState(() => `${-(Date.now() % 1e7)}ms`), done = phase === 'done';
  return <div className="w-full max-w-[460px] text-center">
    <div className="update-scene relative mx-auto flex w-[392px] justify-between" data-done={done || undefined} style={{ '--clock': clock } as CSSProperties} aria-hidden="true">
      <span className="update-parcel"><span className="grid size-10 place-items-center rounded-xl bg-solid text-on-solid shadow-[0_4px_12px_-2px_rgb(0_0_0/.35)]"><Package size={22} strokeWidth={2} /></span></span>
      {done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} className="absolute -top-14 left-1/2 -ml-6 grid size-12 place-items-center rounded-full bg-good text-surface"><Check size={27} strokeWidth={3} /></motion.span>}
      {WHO.map((k, i) => <span key={k} className="update-blip" data-i={i}><Face k={k} size={86} state="waiting" celebrating={done} /></span>)}
    </div>
    <h2 className="mt-9 text-[26px] leading-tight font-semibold tracking-[-.025em]">{done ? T.update.done : phase === 'manually' ? T.update.manualTitle : T.update.running}</h2>
    <p className="mt-2 min-h-12 text-[15.5px] text-quiet text-balance">{done ? T.update.doneHint(target!) : phase === 'long' ? T.update.long : phase === 'manually' ? T.update.manually : T.update.runningHint}</p>
    <div className="mt-3 h-10">{phase === 'manually' && <button type="button" id="openApp" className="btn primary no-drag" onClick={openApp}>{T.update.open}</button>}</div>
  </div>;
}
const SCREEN = 'drag-region fixed inset-0 z-[60] grid place-items-center bg-surface px-6 pt-10';
const circle = (r: string, x = '50%', y = '44%') => `circle(${r} at ${x} ${y})`;
/** The overlay inside the app: it spreads from the clicked button, and after the update it shrinks and uncovers the window. */
export function UpdateOverlay() {
  const update = useStore(s => s.update), target = useStore(s => s.updateTo), origin = useStore(s => s.updateOrigin), visible = update === 'running' || update === 'done';
  useEffect(() => { if (update !== 'done') return; painted(); const t = setTimeout(dismissDone, 2300); return () => clearTimeout(t); }, [update]);
  return <AnimatePresence initial={false}>{visible && <motion.section id="updateOverlay" role="status" aria-live="polite" className={SCREEN} initial={{ clipPath: circle('0%', origin?.[0], origin?.[1]) }} animate={{ clipPath: circle('150%', origin?.[0], origin?.[1]) }} exit={{ clipPath: circle('0%') }} transition={{ duration: .6, ease: [.5, 0, .2, 1] }}><Picture phase={update} toVersion={target} /></motion.section>}</AnimatePresence>;
}
/** The whole content of the stand-in window (src/update-window.ts). */
export function UpdateScreen() {
  const phase = useStore(s => s.update), target = useStore(s => s.updateTo); useEffect(() => { const t = setTimeout(painted, 60); return () => clearTimeout(t); }, []);
  return <section id="updateOverlay" role="status" aria-live="polite" className={SCREEN}><Picture phase={phase} toVersion={target} /></section>;
}

const CARD = 'relative mx-2 mb-2 rounded-2xl bg-raised p-3.5 shadow-[inset_0_1px_0_var(--sheen),inset_0_0_0_1px_var(--line-strong)]';
const POP_IN = { initial: { opacity: 0, y: 48, scale: .92 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 24, transition: { duration: .14 } }, transition: { type: 'spring', stiffness: 320, damping: 20 } } as const;
/** The place of the click from which the overlay spreads. */
export const fromButton = (e: MouseEvent<HTMLElement>): Point => { const b = e.currentTarget.getBoundingClientRect(); return [`${Math.round(b.left + b.width / 2)}px`, `${Math.round(b.top + b.height / 2)}px`]; };
/** The bottom left corner: there is a new version, only the button after "Later", waiting for the team, or just updated. */
export function VersionCard() {
  const fresh = useStore(s => s.newVersion), update = useStore(s => s.update), later = useStore(s => s.updateLater), freshEntry = useStore(s => s.updatedTo);
  if (fresh && !later && update !== 'done') return <AnimatePresence><motion.div key={fresh} id="update" role="status" className={CARD} {...POP_IN}>
    <div className="flex items-start gap-3"><span className="flex-none"><LogoMark size={34} /></span><div className="min-w-0"><b className="block font-semibold">{T.update.has(fresh)}</b><p className="mt-0.5 text-[13px] leading-snug text-quiet">{update === 'waiting' ? T.update.waiting : T.update.availableHint}</p></div></div>
    {update === 'waiting' ? <button type="button" id="dontWait" className="btn small mt-3 w-full" onClick={dontWait}>{T.cancel}</button>
      : <div className="mt-3 flex gap-2"><button type="button" id="startUpdate" className="btn primary small flex-1" onClick={e => startUpdate(fromButton(e))}>{T.update.make}</button><button type="button" id="later" className="btn small" onClick={() => set({ updateLater: true })}>{T.update.later}</button></div>}
  </motion.div></AnimatePresence>;
  if (fresh && later && !update) return <motion.div className="m-2" {...POP_IN}><button type="button" id="postponed" className="btn primary small w-full" onClick={e => startUpdate(fromButton(e))}>{T.update.updateToVersion(fresh)}</button></motion.div>;     // after "Later" the button stays in the corner
  if (freshEntry && !update) return <motion.div id="updatedTo" className={`${CARD} flex items-center gap-2.5`} {...POP_IN}><Check size={17} strokeWidth={2.8} className="flex-none text-good" /><p className="min-w-0 flex-1 text-[13.5px]">{T.update.youHave(freshEntry)} <button type="button" className="link" onClick={() => page('releases')}>{T.whatsNew}</button></p><button type="button" className="icon-btn -mr-1.5 size-7!" aria-label={T.close} onClick={() => set({ updatedTo: null })}><X size={15} /></button></motion.div>;
  return null;
}
