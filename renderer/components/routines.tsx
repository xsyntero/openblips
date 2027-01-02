// Project routines: the list, adding and changing, and the card that asks about a late routine.
import { useLayoutEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { useStore, set, setRoutine, deleteRoutine, runRoutine, skipRoutine } from '../store.ts';
import { momentOf, locale, due, T } from '../text.ts';
import { hourOf, MAX_ROUTINES, nextDue } from '../../src/routines.ts';
import { clsx, Modal, FIELD, Hint, Toggle } from './primitives.tsx';
import type { Routine } from '../../src/shared/conversation.ts';

const ORDER = [1, 2, 3, 4, 5, 6, 0], WORKDAYS = [1, 2, 3, 4, 5]; const day = (d: number, how: 'short' | 'long') => new Intl.DateTimeFormat(locale, { weekday: how }).format(new Date(2027, 0, 3 + d)), sunday = (g: string) => new Date(2027, 0, 3, 0, hourOf(g));     // January 3, 2027 is a Sunday
/** An hour like "07:30" in the clock the user chose. */
export const atTime = (g: string) => due(sunday(g), {});
/** Which days and at what time, in words. */
export const routineWhen = (r: Routine) => `${r.days.length === 7 ? T.everyDay : String(r.days) === String(WORKDAYS) ? T.onWorkdays : ORDER.filter(d => r.days.includes(d)).map(d => day(d, 'short')).join(', ')}, ${atTime(r.time)}`;

function QuestionForm({ id, r, end: finish, cancel }: { id: string; r: Routine | null | undefined; end: () => void; cancel: () => void }) {
  const [text, setText] = useState(r?.text ?? ''), [days, setDays] = useState(r?.days ?? [1, 2, 3, 4, 5, 6, 0]), [timeOf, setTime] = useState(r?.time ?? '09:00'), good = text.trim() && days.length && timeOf;
  const save = async (e: FormEvent) => { e.preventDefault(); if (good && await setRoutine(id, { ...(r && { id: r.id, enabled: r.enabled }), text, days, time: timeOf })) finish(); };
  return <form id="routine" onSubmit={save} className="mt-4 grid gap-4">
    <div><label htmlFor="routineText" className="font-medium">{T.routineWhat}</label><textarea id="routineText" autoFocus rows={3} maxLength={2000} className={`${FIELD} mt-1.5 max-h-40 resize-none [field-sizing:content]`} value={text} placeholder={T.routineExample} onChange={e => setText(e.target.value)} /></div>
    <fieldset><legend className="font-medium">{T.routineDays}</legend><div className="mt-1.5 flex flex-wrap gap-1.5">{ORDER.map(d => <label key={d} className="relative cursor-pointer"><input type="checkbox" className="peer sr-only" value={d} aria-label={day(d, 'long')} checked={days.includes(d)} onChange={() => setDays(days.includes(d) ? days.filter(x => x !== d) : [...days, d])} /><span className="grid h-9 min-w-11 place-items-center rounded-full px-2.5 text-[13.5px] shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors peer-checked:bg-solid peer-checked:font-medium peer-checked:text-on-solid peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">{day(d, 'short')}</span></label>)}</div></fieldset>
    <div><label htmlFor="routineTimeField" className="font-medium">{T.routineTime}</label><input id="routineTimeField" type="time" required className={`${FIELD} mt-1.5 w-auto! block tabular-nums`} value={timeOf} onChange={e => setTime(e.target.value)} /></div>
    <div className="flex items-center gap-2"><button id="routineSaveButton" className="btn primary" disabled={!good}>{T.routineSave}</button><button type="button" className="btn" onClick={cancel}>{T.cancel}</button>{r && <button type="button" id="routineDeleteButton" className="btn ml-auto" onClick={() => { deleteRoutine(id, r); finish(); }}><Trash2 size={16} />{T.routineDelete}</button>}</div>
  </form>;
}
/** The dialog of one project. It opens from the project menu. */
export function Routines() {
  const id = useStore(s => s.routinesOfProject), straight = useStore(s => s.routine), p = useStore(s => s.projects[id!]), [editing, setEditing] = useState<string | null>(null), list = p?.routines ?? []; useLayoutEffect(() => { setEditing(straight); }, [id, straight]);
  /* Opened straight on one routine, the window closes with its form. */
  const close = (o: boolean) => !o && set({ routinesOfProject: null, routine: null }), leave = () => (straight || !list.length ? close(false) : setEditing(null)), fresh = editing === 'fresh' || !list.length;
  return <Modal id="routines" open={!!p} onOpenChange={close} title={T.routinesTitle(p?.name ?? '')} description={T.routinesHint}><div className="-mr-3 min-h-0 overflow-y-auto pr-3 pl-0.5 pb-0.5">
    {p && (editing || fresh ? <QuestionForm key={String(editing)} id={id!} r={fresh ? null : list.find(r => r.id === editing)} end={() => (straight ? close(false) : setEditing(null))} cancel={leave} />
      : <><ul className="mt-4">{list.map(r => <li key={r.id} data-routine={r.id} className="flex items-center gap-2 border-t border-line py-3"><button type="button" className={clsx('min-w-0 flex-1 rounded-lg text-left hover:underline', !r.enabled && 'opacity-60')} aria-label={T.routineChange(r.text)} onClick={() => setEditing(r.id)}><span className="line-clamp-2">{r.text}</span><span className="mt-0.5 block text-[13px] text-quiet">{routineWhen(r)}{r.enabled && `. ${T.routineNext(futureMoment(nextDue(r, Date.now())!))}`}</span></button>
        <Hint t={T.routineDelete}><button type="button" className="icon-btn" aria-label={`${T.routineDelete}: ${r.text}`} onClick={() => deleteRoutine(id!, r)}><Trash2 size={16} /></button></Hint><Toggle id={`w-${r.id}`} label={r.text} enabledSwitch={r.enabled} change={v => setRoutine(id!, { ...r, enabled: v })} /></li>)}</ul>
        <button type="button" id="newRoutine" className="btn mt-3" disabled={list.length >= MAX_ROUTINES} onClick={() => setEditing('fresh')}><Plus size={16} />{T.routineAdd}</button></>)}</div></Modal>;
}
const futureMoment = (t: number) => due(t, { weekday: 'short', day: 'numeric', month: 'short' });
/** A routine whose time passed while the app was closed, the computer slept or the team was waiting for an answer. */
export function RoutineCard() {
  const z = useStore(s => s.lateRoutines[0]);
  return <AnimatePresence>{z && <motion.div key={z.id + z.due} id="late" role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24, transition: { duration: .14 } }} className="relative mx-2 mb-2 rounded-2xl bg-raised p-3.5 shadow-[inset_0_1px_0_var(--sheen),inset_0_0_0_1px_var(--line-strong)]">
    <div className="flex items-start gap-2.5"><CalendarClock size={18} className="mt-0.5 flex-none" /><div className="min-w-0"><b className="block font-semibold">{T.routineNow}</b><p className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-quiet">{T.routineLate(z.name, momentOf(z.due))} {T.quote(z.text)}</p></div></div>
    <div className="mt-3 flex gap-2"><button type="button" id="routineRunButton" className="btn primary small flex-1" onClick={() => runRoutine(z)}>{T.routineRun}</button><button type="button" id="routineSkipButton" className="btn small" onClick={() => skipRoutine(z)}>{T.routineSkip}</button></div></motion.div>}</AnimatePresence>;
}
