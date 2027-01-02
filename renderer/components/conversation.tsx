// The middle: the team conversation or a chat with one agent.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, CalendarClock, FolderInput, ArrowRight, ArrowUp, Check, ChevronRight, CircleAlert, Clock, Files, FolderLock, FolderOpen, Gamepad2, History, FileText, MousePointerClick, PanelsTopLeft, Paperclip, PencilLine, Play, ShieldQuestion, Shuffle, Square, SquareCheckBig, X, type LucideIcon } from 'lucide-react';
import { useStore, sendMessage, answer, preview, stopOrResume, signInNow, focusField, addPhotos, removePhoto, returnToVersion, openChat, showTab, openSettings, forget, showFile, openExisting, notify, files as openFolder } from '../store.ts';
import { finishDictation } from '../dictation.ts';
import { activity, duration, capitalize, whoIs, timeOf, momentOf, agentState, due, inRound, T } from '../text.ts';
import { clsx, Elapsed, AgentName, FileChange, PILL, Hint, Face, StepIcon } from './primitives.tsx';
import { ChatLink } from './team.tsx';
import { ModelPicker } from './model.tsx';
import { Microphone } from './dictation.tsx';
import type { AgentKey } from '../../src/shared/agents.ts';
import type { Activity, AnyEntry, Entry as Item, ErrorEntry, FileChange as Change, FinalEntry, FolderEntry, HandoverEntry, MessageEntry, NoteEntry, PermissionEntry, PrivateEntry, QuestionsEntry, StepsEntry, TeamEntry, UserEntry, VersionEntry, WorkDone } from '../../src/shared/conversation.ts';

/** An entry with the steps of the work it ends. */
interface WithSteps<E> { w: E; steps?: StepsEntry | undefined }

const toBottom: { fn: () => void; release?: () => void } = { fn: () => {} };
const isFresh = (w: Item) => Date.now() - w.time < 3000;
const List = ({ t, ok, bad, className = 'mt-2' }: { t: string[]; ok?: boolean | undefined; bad?: boolean; className?: string }) => <ul className={clsx('grid gap-1.5', className)}>{t.map((x, i) => <li key={i} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">{ok ? <Check size={16} strokeWidth={2.6} className="mt-[3px] text-good" /> : <i className={clsx('mt-[9px] ml-1 size-1.5 rounded-full', bad ? 'bg-bad' : 'bg-quiet')} />}<span>{x}</span></li>)}</ul>;
const CARD = 'card rounded-[22px] bg-raised p-5 shadow-[inset_0_1px_0_var(--sheen),inset_0_0_0_1px_var(--line)] [--base:var(--raised)]', ROW = 'grid grid-cols-[44px_minmax(0,1fr)] gap-x-3';
/* An agent's bubble and the cards inside it. A card sits one level higher, so it stands out from the bubble in both themes.
   Only a wide bubble measures its own width (@container): a narrow one is as wide as its content, and measuring would collapse it to zero. */
const BUBBLE = 'bubble selectable min-w-0 rounded-[8px_22px_22px_22px] bg-raised px-[18px] py-4 shadow-[inset_0_1px_0_var(--sheen),inset_0_0_0_1px_var(--line)] [--base:var(--raised)]', TILE = 'tile rounded-[14px] bg-elevated shadow-[inset_0_0_0_1px_var(--line)] [--base:var(--elevated)]';
/** The line above a bubble: the name in a pill, then what the agent is doing. It is `relative` so that text for screen readers stays inside the scrolled list. */
const Caption = ({ k, children, className }: { k: AgentKey; children: ReactNode; className?: string | undefined }) => <p className={clsx('who relative flex flex-wrap items-center gap-[7px] text-[13.5px] text-quiet', className)}><ChatLink k={k} className={`answer-pill agent-tint ag-${k} inline-flex h-6 max-w-full items-center rounded-full px-2.5 hover:underline`}><AgentName k={k} className="truncate" /></ChatLink>{children}</p>;
const Working = ({ k, what = T.isWorkingLabel, className }: { k: AgentKey; what?: string; className?: string }) => <Caption k={k} className={className}><span>{what}</span><span className={`dots ag-${k}`}><i /><i /><i /></span></Caption>;
/** An agent's message: face, a line with the name and time, the bubble. `beside` continues the line (who gets the work), `under` goes below the bubble. */
interface BubbleProps { w: MessageEntry | FinalEntry | HandoverEntry; who?: AgentKey; celebrating?: boolean | undefined; beside?: ReactNode; wide?: boolean | undefined; className?: string; under?: ReactNode; children: ReactNode }
const Bubble = ({ w, who = (w as MessageEntry).who, celebrating, beside, wide, className, under, children }: BubbleProps) => <><ChatLink k={who} className="mt-0.5 self-start rounded-xl"><Face k={who} state="waiting" size={44} celebrating={celebrating} /></ChatLink>
  <div className="min-w-0"><Caption k={who} className="mb-[7px]">{beside}<time>{timeOf(w.time)}</time></Caption>
    <div className={clsx(BUBBLE, className, wide ? '@container w-full' : 'w-fit max-w-full')}>{children}</div>{under}</div></>;
const Empty = ({ k, children }: { k: AgentKey; children: ReactNode }) => <><span className="mt-0.5"><Face k={k} state="asks" size={44} /></span><div className="min-w-0">{children}</div></>;
const StepList = ({ list, className }: { list: Activity[]; className?: string }) => <ul className={clsx('grid gap-1.5', className)}>{list.map((x, i) => <li key={i} className="flex items-start gap-2.5"><StepIcon t={x} className="mt-[3px] flex-none text-quiet" />{capitalize(activity(x, true))}</li>)}</ul>;
/** How long the work took and how many steps it had. The steps unfold on click. */
function WorkSection({ w, steps }: WithSteps<Omit<WorkDone, 'thumbnail'>>) {
  const n = steps?.list.length ?? w.stepCount ?? 0, describe = [w.lasted! > 900 && duration(w.lasted!), n > 0 && T.steps(n)].filter(Boolean).join(' · ');
  if (!describe) return null;
  return steps?.list.length ? <details className="work group mt-3 text-[13px]"><summary className="inline-flex items-center gap-1.5 text-quiet hover:text-ink" onClick={() => toBottom.release?.()}><Clock size={13} />{describe}<ChevronRight size={13} className="transition-transform group-open:rotate-90" /></summary><StepList list={steps.list} className="mt-2 border-l-2 border-line pl-3.5" /></details>
    : <p className="work mt-3 flex items-center gap-1.5 text-[13px] text-quiet"><Clock size={13} />{describe}</p>;
}
/** A card with the files the agent created or changed. */
function ChangedFiles({ files, className }: { files: Change[]; className?: string }) {
  const [whole, setWhole] = useState(false), visible = whole ? files : files.slice(0, 4);
  return <div className={clsx(TILE, 'files min-w-0 p-3.5', className)}><button type="button" className="mb-2 flex items-center gap-2 text-[13px] font-medium hover:underline" onClick={() => showTab('files')}><Files size={14} className="text-quiet" />{T.changedFilesTitle(files.length)}</button>
    <ul className="grid gap-1.5 text-[13.5px]">{visible.map(p => <li key={p.file} className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate" title={p.file}>{p.file}</span><FileChange how={p.how} /></li>)}</ul>
    {!whole && files.length > 4 && <button type="button" className="link mt-2 text-[13px]" onClick={() => { toBottom.release?.(); setWhole(true); }}>{T.more(files.length - 4)}</button>}</div>;
}
const Thumbnail = ({ src, className }: { src: string; className?: string }) => <button type="button" className={clsx(TILE, 'mini block overflow-hidden', className)} aria-label={T.tabs.preview} title={T.tabs.preview} onClick={() => showTab('preview')}><img src={src} alt={T.thumbnail} className="aspect-[16/10] size-full object-cover object-top" /></button>;

/* The label is `relative`; otherwise the hidden radio input lies outside the scrolled list and focus moves the whole window. The margin fits the whole pill above the message field. */
function Questions({ w }: { w: QuestionsEntry }) {
  const [selected, setSelected] = useState<(number | string)[]>(() => w.questions.map(() => 'delay')), [ownText, setOwnText] = useState<Record<number, string>>({}), [sent, setSent] = useState(false);
  if (w.answer !== undefined || w.interrupted) return <div className="card answered rounded-2xl border border-line px-4 py-3 text-[13.5px]">{w.questions.map((p, i) => <p key={i} className="flex flex-wrap justify-between gap-x-6 py-0.5"><span className="text-quiet">{p.question}</span>{Array.isArray(w.answer) && <b className="font-medium">{w.answer[i] ?? T.chooseForMe}</b>}</p>)}</div>;
  const send = (e: FormEvent) => { e.preventDefault(); setSent(true); toBottom.fn(); answer(w.id, w.questions.map((p, i) => (typeof selected[i] === 'number' ? p.answers[selected[i] as number] : selected[i] === 'otherAnswer' ? ownText[i]?.trim() || null : null))); };
  return <div className={CARD}><form onSubmit={send} className="grid gap-5">{w.questions.map((p, i) => <fieldset key={i} className="min-w-0"><legend className="mb-2.5 text-[15.5px] font-semibold">{p.question}</legend>
    <div className="flex flex-wrap gap-2">{([...p.answers.map((o, n) => [n, o]), ['delay', T.chooseForMe], ['otherAnswer', T.otherAnswer]] as [v: number | string, o: string][]).map(([v, o]) => <label key={v} className="relative cursor-pointer"><input type="radio" className="peer sr-only scroll-mb-10" name={`${w.id}-${i}`} checked={selected[i] === v} onChange={() => setSelected(x => x.with(i, v))} /><span className={PILL}>{o}</span></label>)}</div>
    {selected[i] === 'otherAnswer' && <input autoFocus maxLength={300} aria-label={T.ownAnswer(p.question)} placeholder={T.yourAnswer} className="mt-2.5 h-10 w-full rounded-xl bg-elevated px-3.5 shadow-[inset_0_0_0_1px_var(--line-strong)] outline-none focus:shadow-[inset_0_0_0_1.5px_var(--ink)]" value={ownText[i] ?? ''} onChange={e => setOwnText({ ...ownText, [i]: e.target.value })} />}</fieldset>)}
    <button type="submit" className="btn primary justify-self-start" disabled={sent}>{T.next}</button></form></div>;
}
function TeamCard({ w }: { w: TeamEntry }) {
  const roles = useStore(s => s.roles), access = useStore(s => (s.settings.access === 'ask' ? 'ask' : 'full')), [change, setChanging] = useState(false), [sent, setSent] = useState(false), [selected, setSelected] = useState(() => w.stages.filter(e => e.enabled).map(e => e.role));
  if (w.interrupted || typeof w.answer === 'string') return <p className="text-[13.5px] text-quiet">{w.interrupted ? T.proposalInterrupted : T.fixingPlan}</p>;
  if (w.answer) return <div className="card answered flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-line px-4 py-3">{['planner', ...w.stages.filter(e => !e.option || w.answer!.includes(e.role)).map(e => e.role)].map(k => <span key={k} className="flex items-center gap-2 text-[13.5px]"><Face k={k} size={22} />{roles[k]!.name}</span>)}</div>;
  const visibleOnes = ([{ role: 'planner' }, ...w.stages] as TeamEntry['stages']).filter(e => change || !e.option || selected.includes(e.role));
  return <div className={CARD}><h3 className="text-[19px] leading-snug font-semibold tracking-[-.01em]">{T.suchTeam}</h3>{w.type === 'other' && <p className="notice mt-1.5 text-quiet">{T.customTeamNote}</p>}
    <ol className="mt-3 grid gap-1.5">{w.plan.map((x, i) => <li key={i} className="grid grid-cols-[20px_minmax(0,1fr)] gap-1"><span className="text-quiet tabular-nums">{i + 1}.</span>{x}</li>)}</ol>
    <ul className="lineup mt-4 grid gap-1 border-t border-line pt-3">{visibleOnes.map(e => { const ownText = !e.option || selected.includes(e.role); return <li key={e.role}><label className={clsx('flex items-center gap-3.5 rounded-2xl py-1.5', change && e.option && 'cursor-pointer')}><Face k={e.role} size={38} icon className={clsx(!ownText && 'opacity-45 saturate-50')} /><span className="min-w-0 flex-1"><AgentName k={e.role} /><span className="block text-[13.5px] leading-snug text-quiet">{roles[e.role]!.description}</span></span>{change && e.option && <input type="checkbox" className="size-[18px] accent-[var(--solid)]" aria-label={roles[e.role]!.name} checked={ownText} onChange={() => setSelected(x => (ownText ? x.filter(y => y !== e.role) : [...x, e.role]))} />}</label></li>; })}</ul>
    <p className="access mt-3 flex flex-wrap items-center gap-x-2 border-t border-line pt-3 text-[13px] text-quiet"><FolderLock size={15} className="flex-none" /><span>{T.cardAccess[access]}</span><button type="button" className="link" onClick={() => openSettings('work')}>{T.changeAccess}</button></p>
    <div className="mt-4 flex items-center gap-5"><button type="button" className="btn primary" disabled={sent} onClick={() => { setSent(true); toBottom.fn(); answer(w.id, selected); }}>{T.startButton}</button>{!change && <button type="button" className="link" onClick={() => setChanging(true)}>{T.changeTeam}</button>}</div></div>;
}
/** Someone passes the work on. The bubble holds what they hand over: the task, a description of the changes, files and a thumbnail. */
function Handover({ w, steps }: WithSteps<HandoverEntry>) {
  const task = w.from === 'planner', beside = <><span>{(w.isFix ? T.sentBack : task ? T.handed : T.finishedWork).trim()}</span><ArrowRight size={14} aria-hidden="true" className="flex-none" /><span className="sr-only">{T.toWhom}</span>
    <ChatLink k={w.to} className={`whom agent-tint ag-${w.to} inline-flex h-6 max-w-full items-center gap-1.5 rounded-full pr-2.5 pl-1 hover:underline`}><Face k={w.to} size={18} /><AgentName k={w.to} className="truncate" /></ChatLink></>;
  return <Bubble w={w} who={w.from} beside={beside} wide={task || !!w.thumbnail || w.files?.length! > 0}>
    <h3 className="text-base leading-snug font-semibold">{w.title ?? T.toFix(w.points.length)}</h3>{(w.summary || w.description) && <p className="mt-1 text-quiet">{w.summary || w.description}</p>}
    {w.points?.length > 0 && (w.isFix ? <div className={`${TILE} mt-3 p-3.5`}><List t={w.points} bad className="" /></div> : <details className="group mt-2.5 text-[13.5px]"><summary className="inline-flex items-center gap-1.5 text-quiet hover:text-ink"><ChevronRight size={14} className="transition-transform group-open:rotate-90" />{T.doneWhen(w.points.length)}</summary><List t={w.points} /></details>)}
    {(w.thumbnail || w.files?.length! > 0) && <div className="mt-3 grid items-start gap-2.5 @[460px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">{w.thumbnail && <Thumbnail src={w.thumbnail} />}{w.files?.length! > 0 && <ChangedFiles files={w.files!} className={clsx(!w.thumbnail && '@[460px]:col-span-2')} />}</div>}
    <WorkSection w={w} steps={steps} />
  </Bubble>;
}
/** Work in progress: the latest steps and what the agent is doing right now. */
function LiveSteps({ w }: { w: StepsEntry }) {
  const count = Math.max(0, w.list.length - 3);
  return <><ChatLink k={w.who} className="mt-0.5 self-start rounded-xl"><Face k={w.who} state="working" now={w.now} size={44} /></ChatLink>
    <div className="min-w-0"><Working k={w.who} className="mb-[7px]" />
      <div className={clsx(BUBBLE, 'w-fit max-w-full min-w-[min(300px,100%)] text-[13.5px]')}>
        {count > 0 && <details className="group mb-2"><summary className="inline-flex items-center gap-1.5 text-[13px] text-quiet hover:text-ink" onClick={() => toBottom.release?.()}><ChevronRight size={13} className="transition-transform group-open:rotate-90" />{T.earlier(count)}</summary><StepList list={w.list.slice(0, count)} className="mt-2 text-quiet" /></details>}
        <StepList list={w.list.slice(count)} className="text-quiet" />
        <p className={clsx('flex items-start gap-2.5', w.list.length > 0 && 'mt-1.5')}><StepIcon t={w.now} className="mt-[3px] flex-none text-at" /><span className="current live-text">{capitalize(activity(w.now)) || T.starts}</span></p>
      </div></div></>;
}
const Steps = ({ w }: { w: StepsEntry }) => <details className="group ml-14 text-[13.5px]"><summary className="inline-flex max-w-full items-center gap-2 rounded-full py-1 text-quiet hover:text-ink" onClick={() => toBottom.release?.()}><ChevronRight size={14} className="flex-none transition-transform group-open:rotate-90" /><span className="flex-none"><AgentName k={w.who} className="font-medium" />: {w.list.length ? T.steps(w.list.length) : T.starts}</span></summary>
  <StepList list={w.list} className="mt-1.5 mb-1 ml-1.5 border-l-2 border-line pl-4" /></details>;
const bold = (t: string) => t.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));
function Message({ w, steps }: WithSteps<MessageEntry>) {
  return <Bubble w={w} wide={w.points?.length! > 0}><p className="whitespace-pre-line">{bold(w.text)}</p>
    {w.points?.length! > 0 && <div className={`${TILE} mt-3 p-3.5`}><h4 className="text-[13px] font-medium">{w.ok ? T.checkedTitle : T.stillBroken}</h4><List t={w.points!} ok={w.ok} bad={!w.ok} /></div>}
    <WorkSection w={w} steps={steps} /></Bubble>;
}
const insert = (t: string) => { const p = document.getElementById('field') as HTMLTextAreaElement; p.value = t; focusField(); };
/** The result: what was made, what was checked, what is worth knowing. Each thing in its own card. */
function Final({ w, steps }: WithSteps<FinalEntry>) {
  const last = useStore(s => s.state!.phase === 'idle' && s.entries.at(-1)?.id === w.id), restored = useStore(s => s.state!.phase !== 'work' && !!s.state!.versions?.includes(w.id) && s.state!.currentVersion !== w.id);
  const inspect = T.preview[w.preview] ?? (w.preview || T.preview.other), [freshly] = useState(() => isFresh(w)), [running, setRunning] = useState(freshly); useEffect((): void | (() => void) => { if (running) { const t = setTimeout(() => setRunning(false), 6000); return () => clearTimeout(t); } }, [running]);
  const bad = w.checked === false, hasItems = w.finished?.length > 0, remarks = w.remarks?.length > 0, folder = w.preview === 'files';
  return <Bubble w={w} celebrating={running} wide className="final" under={last && w.nextIdeas?.length > 0 && <div className="next-ideas mt-4"><p className="mb-2 text-[13.5px] text-quiet">{T.whatNext}</p><div className="flex flex-wrap gap-2">{w.nextIdeas.map(t => <button key={t} type="button" className={`${PILL} text-left`} onClick={() => insert(t)}>{t}</button>)}</div></div>}>
    <p className="text-[16.5px] leading-snug font-medium">{w.text}</p>
    {w.thumbnail && <button type="button" className={`${TILE} mt-3 block w-full overflow-hidden`} aria-label={inspect} onClick={preview}><img src={w.thumbnail} alt={T.thumbnail} className="aspect-[16/9] w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]" /></button>}
    {(hasItems || remarks) && <div className={clsx('mt-2.5 grid items-start gap-2.5', hasItems && remarks && '@[560px]:grid-cols-2')}>
      {hasItems && <section className={`${TILE} finished p-3.5`}><h4 className="text-[13px] font-medium">{w.checked ? T.checkedTitle : T.whatsDone}</h4><List t={w.finished} ok /></section>}
      {remarks && <section className={`${TILE} remarks p-3.5`}><h4 className="text-[13px] font-medium">{bad ? T.stillBroken : T.goodToKnow}</h4><div className="text-[13.5px] text-quiet"><List t={w.remarks} bad={bad} /></div></section>}</div>}
    {w.files?.length! > 0 && <ChangedFiles files={w.files!} className="mt-2.5" />}
    <WorkSection w={w} steps={steps} />
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn primary" onClick={folder ? () => openFolder() : preview}>{folder ? <FolderOpen size={16} /> : <Play size={15} fill="currentColor" />}{inspect}</button><button type="button" className="btn" onClick={() => showTab('files')}><Files size={16} />{T.showFiles}</button>{restored && <button type="button" className="version btn" onClick={() => returnToVersion(w.id)}><History size={16} />{T.returnToVersion}</button>}</div>
  </Bubble>;
}
/** A trace in the team conversation of a message sent directly to an agent. */
const PrivateTrace = ({ w }: { w: PrivateEntry }) => <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1"><Face k={w.who} size={18} /><span>{T.youWrote(whoIs(w.who))}</span><span className="max-w-[38ch] truncate text-ink">{T.quote(w.text)}</span><button type="button" className="link" onClick={() => openChat(w.who)}>{T.openConversation}</button></span>;
/** The user's message: the picked place, photos and text. It sits on a solid background, so the quieter text is a dimmed bubble color, not --quiet. */
const UserMessage = ({ w }: { w: UserEntry }) => <>{w.routine && <span className="routine mb-1 flex items-center gap-1.5 text-[13px] opacity-80"><CalendarClock size={14} className="flex-none" />{T.fromRoutine}</span>}{w.target !== undefined && <span className="mb-1 flex items-center gap-1.5 text-[13px] opacity-80"><MousePointerClick size={14} className="flex-none" />{T.picked(w.target)}</span>}
  {w.photos?.length! > 0 && <span className={clsx('flex flex-wrap justify-end gap-1.5', w.text && 'mb-2')}>{w.photos!.map(z => (z.mini ? <img key={z.file} src={z.mini} alt={T.photo} title={z.file} className="size-24 rounded-xl object-cover" /> : <span key={z.file} className="text-[13px] opacity-80">{z.file}</span>))}</span>}
  {w.attached?.length! > 0 && <span className={clsx('attached flex flex-wrap justify-end gap-1.5', w.text && 'mb-2')}>{w.attached!.map(z => <button key={z.file} type="button" title={T.showInFolder(z.file.split('/').pop()!)} className="flex max-w-full items-center gap-2 rounded-xl bg-[color-mix(in_srgb,var(--on-solid)_10%,transparent)] px-3 py-1.5 text-left text-[13px] hover:underline" onClick={() => showFile(z.file)}><FileText size={15} className="flex-none" /><span className="truncate">{z.file.split('/').pop()}</span></button>)}</span>}{w.text}</>;
/** The start of a project made from an existing folder. This state can be restored. */
function ExistingFolder({ w }: { w: FolderEntry }) { const restored = useStore(s => s.state!.phase !== 'work' && !!s.state!.versions?.includes(w.id) && s.state!.currentVersion !== w.id); return <>{T.copiedFiles(w.count, w.name)}{w.skipped! > 0 && ` ${T.withoutKeys(w.skipped!)}`}{restored && <button type="button" className="version link ml-2" onClick={() => returnToVersion(w.id)}>{T.returnToVersion}</button>}</>; }
/** The agent noted something for good. You see what it is at once and can undo it with one click. */
function NoteCard({ w }: { w: NoteEntry }) {
  const n = useStore(s => s.agents[w.for]?.notes?.find(x => x.id === w.noteId || x.text === w.text));
  return <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1"><Face k={w.for} size={18} /><span>{T.memorized(whoIs(w.for))}</span><span className={clsx('max-w-[60ch] text-pretty', n ? 'text-ink' : 'line-through')}>{T.quote(w.text)}</span>{n ? <button type="button" className="forget link" onClick={() => forget(w.for, n)}>{T.forget}</button> : <span>{T.forgotten}</span>}</span>;
}
function Restored({ w }: { w: VersionEntry }) {
  const allowed = useStore(s => s.state!.phase !== 'work' && s.entries.at(-1)?.id === w.id && !!s.state!.versions?.includes(w.before));
  return <><History size={14} className="mr-1.5 inline align-[-2px]" />{w.reverted ? T.returnUndone : T.versionRestored(momentOf(w.versionDate))}{allowed && <button type="button" className="restore-version link ml-2" onClick={() => returnToVersion(w.before)}>{T.undo}</button>}</>;
}
const Problem = ({ Icon, title, children }: { Icon: LucideIcon; title: string; children: ReactNode }) => <div className="error flex gap-3.5 rounded-2xl bg-raised p-4 shadow-[inset_0_0_0_1px_var(--line-strong)]"><Icon size={20} className="mt-0.5 flex-none text-bad" /><div className="selectable min-w-0"><b className="font-semibold">{title}</b><div className="text-quiet">{children}</div></div></div>;

const errorText = (w: ErrorEntry) => { const b = T.error[w.code!]; return typeof b === 'function' ? b(whoIs(w.arg!)) : b ?? w.text; };
/** What the agent asks for. Permission that can cover the whole task is about files in the project, a single one about files outside it. */
const whatIsAsked = (w: PermissionEntry) => (w.lasting && T.permissionsInProject[w.action]) || (T.permissions[w.action] ?? w.what!);
/** For each kind of entry: the classes of its row and its content. */
const RENDER: { [K in Item['t']]: (w: Extract<Item, { t: K }>, steps?: StepsEntry) => [className: string, content: ReactNode] } = {
  user: w => ['own-message max-w-[82%] justify-self-end whitespace-pre-line selectable rounded-[22px_22px_8px_22px] bg-solid px-[18px] py-2.5 font-medium text-on-solid selection:bg-[color-mix(in_srgb,var(--on-solid)_22%,transparent)]', <UserMessage w={w} />],
  version: w => ['aside-note justify-self-center text-center text-[13px] text-quiet', <Restored w={w} />],
  info: w => { const x = T.info[w.code]; return ['aside-note justify-self-center text-center text-[13px] text-quiet text-balance', typeof x === 'function' ? x(whoIs(w.who!)) : x ?? w.text]; },
  folder: w => ['aside-note folder justify-self-center text-center text-[13px] text-quiet text-balance', <ExistingFolder w={w} />],
  note: w => ['aside-note note justify-self-center text-center text-[13px] text-quiet', <NoteCard w={w} />],
  private: w => ['aside-note private-trace justify-self-center text-center text-[13px] text-quiet', <PrivateTrace w={w} />],
  message: (w, steps) => [ROW, <Message w={w} steps={steps} />],
  steps: w => (w.running ? [`steps ${ROW}`, <LiveSteps w={w} />] : ['steps', <Steps w={w} />]),
  handover: (w, steps) => [`handover ${ROW}`, <Handover w={w} steps={steps} />],
  questions: w => (w.answer !== undefined || w.interrupted ? ['ml-14', <Questions w={w} />] : [ROW, <Empty k={w.who}><Questions w={w} /></Empty>]),
  team: w => (w.answer !== undefined || w.interrupted ? ['ml-14', <TeamCard w={w} />] : [ROW, <Empty k={w.who}><TeamCard w={w} /></Empty>]),
  permission: w => (w.interrupted || w.answer !== undefined ? ['permission answered ml-14 text-[13.5px] text-quiet', `${w.answer === 'task' ? T.allowedForTask : w.answer === true ? T.allowedLabel : T.notAllowed}: ${whatIsAsked(w)} (${w.target})`]
    : [`permission ${ROW}`, <Empty k={w.who}><div className={CARD}><p className="flex items-center gap-2 text-[13.5px] text-quiet"><ShieldQuestion size={16} /><span><AgentName k={w.who} />{T.asksPermission}</span></p><h3 className="mt-1.5 text-[17px] leading-snug font-semibold">{T.wants(whatIsAsked(w))}</h3><p className={clsx('selectable mt-1 text-quiet', w.action === 'PowerShell' && 'max-h-40 overflow-y-auto rounded-xl bg-elevated px-3.5 py-2.5 font-mono text-[13px] whitespace-pre-wrap shadow-[inset_0_0_0_1px_var(--line)]')}>{w.target}</p><div className="btn-row mt-4 flex flex-wrap gap-2"><button type="button" className="btn primary" onClick={() => answer(w.id, true)}>{T.allow}</button>{w.lasting && <button type="button" className="allow-for-task btn" onClick={() => answer(w.id, 'task')}>{T.allowForTask}</button>}<button type="button" className="btn" onClick={() => answer(w.id, false)}>{T.dontAllow}</button></div></div></Empty>]),
  final: (w, steps) => [ROW, <Final w={w} steps={steps} />],
  limit: w => { const k = w.when ? new Date(w.when < 1e12 ? w.when * 1000 : w.when) : null; return ['', <Problem Icon={Clock} title={T.limitTitle}>{k ? T.willReset(due(k, { weekday: 'long' })) : ''}{T.limitHint}</Problem>]; },
  error: w => ['', w.signIn ? <Problem Icon={CircleAlert} title={T.signInTitle}>{T.signedOut}<div className="mt-3"><button type="button" className="btn small text-ink" onClick={signInNow}>{T.signInNow}</button></div></Problem> : <Problem Icon={CircleAlert} title={T.interruptedTitle}>{errorText(w)} {T.tryAgain}</Problem>],
};
const Entry = memo(function Entry({ w, steps }: WithSteps<Item>) { const [isNew] = useState(() => isFresh(w)), [kl, content] = (RENDER[w.t] as (w: Item, steps?: StepsEntry) => [string, ReactNode])(w, steps); return <li data-id={w.id} data-t={w.t} className={clsx(kl, isNew && 'rise')}>{content}</li>; });

const Welcome = () => { const roles = useStore(s => s.roles), list = Object.keys(roles).filter(k => !roles[k]!.deleted); return <div className="blank mx-auto w-full max-w-[620px] px-6 pb-7 text-center"><div className="mx-auto mb-6 flex flex-wrap justify-center gap-3" style={{ maxWidth: Math.ceil(list.length / Math.ceil(list.length / 9)) * 62 }}>{list.map(k => <ChatLink key={k} k={k} className="rounded-2xl transition-transform hover:-translate-y-1"><Face k={k} state="finished" size={50} className="align-bottom" /></ChatLink>)}</div>
  <h2 className="text-[32px] leading-[1.15] font-semibold tracking-[-.025em] text-balance">{T.welcome}</h2><p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] text-quiet text-pretty">{T.welcomeHint}</p></div>; };
/** Ideas to start with: always a website, a game and a tool. */
const KINDS = [PanelsTopLeft, Gamepad2, SquareCheckBig];
function Ideas() {
  const [from, setFrom] = useState(0);
  return <div id="ideas" className="mb-auto flex flex-wrap justify-center gap-2 px-7 pb-10">{KINDS.map((Z, i) => { const t = T.ideas[from + i]!; return <button key={t} type="button" className="idea btn rise" onClick={() => insert(t)}><Z size={16} className="text-quiet" />{t}</button>; })}<Hint t={T.otherIdeas}><button type="button" id="otherIdeas" className="icon-btn size-[38px]!" aria-label={T.otherIdeas} onClick={() => setFrom((from + 3) % T.ideas.length)}><Shuffle size={17} /></button></Hint>
    <Hint t={T.openExistingHint}><button type="button" id="openExisting" className="btn" onClick={openExisting}><FolderInput size={16} className="text-quiet" />{T.openExisting}</button></Hint></div>;
}

/** Which entries belong to which conversation. A chat with an agent is its part of the team's work plus what was written to it directly. */
const WORK = ['handover', 'steps', 'message', 'permission'];
const inConversation = (w: AnyEntry, chat: AgentKey | null) => (chat === null ? !w.chat || w.t === 'final'
  : chat === 'planner' ? !w.chat && (w.t !== 'private' && !WORK.includes(w.t) || w.who === 'planner' || w.from === 'planner')
  : w.chat === chat || ((WORK.includes(w.t) || w.t === 'final') && (w.who === chat || w.from === chat || w.to === chat)));
/** Finished steps hide inside the bubble with which the agent handed that work in. Returns: bubble id → steps, and the ids of the hidden entries.
    The search ends at this agent's first bubble: older saves have no work time and their steps stay separate. */
const author = (w: AnyEntry) => (w.t === 'handover' ? w.from : w.t === 'message' || w.t === 'final' ? w.who : null);
function merge(list: AnyEntry[]) {
  const steps = new Map<string, StepsEntry>(), stashed = new Set<string>();
  list.forEach((w, i) => { if (w.t !== 'steps' || w.running) return;
    for (const n of list.slice(i + 1)) { if (n.t === 'steps' && n.who === w.who) return; if (author(n) !== w.who) continue;
      if (n.lasted !== undefined && (n.chat ?? null) === (w.chat ?? null) && !steps.has(n.id)) { steps.set(n.id, w as StepsEntry); stashed.add(w.id); } return; } });
  return { steps, stashed };
}
/** The agent's card at the top of a chat with it: who it is, what it can do and what it is busy with. The glow has its color.
    Sizes depend on the width of the card, not the window: on a wide one the face is big and the skills sit next to it. On a narrow one and in a low window everything is smaller and the skills go below the face. */
function Profile({ k, isEmpty }: { k: AgentKey; isEmpty: boolean }) {
  const r = useStore(s => s.roles[k]!), s = useStore(x => x.state!), a = inRound(s, k);
  return <li id="profile" className={`ag-${k} @container mb-2 rounded-[22px] px-[22px] py-5 shadow-[inset_0_1px_0_var(--sheen),inset_0_0_0_1px_var(--line)] [--base:var(--raised)] [background:radial-gradient(420px_220px_at_60px_40px,color-mix(in_srgb,var(--a)_var(--strength-glow),transparent),transparent),var(--raised)]`}>
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 @md:not-short:grid-rows-[auto_1fr]"><Face k={k} state={agentState(s, k)} now={a?.now} size={56} className={clsx('@md:not-short:size-21! @md:not-short:[&_.blip]:size-21', r.can.length > 0 && '@md:not-short:row-span-2 @md:not-short:self-start')} /><div><h2 className="text-[21px] leading-tight font-semibold tracking-[-.02em] wrap-anywhere text-at @md:not-short:text-[26px]">{r.name}</h2><p className="mt-1 text-[13.5px] leading-snug text-quiet">{r.description}</p></div>
      {!r.deleted && <Hint t={T.editAgent}><button type="button" id="editAgent" className="icon-btn self-start" aria-label={T.editAgent} onClick={() => openSettings('team', k)}><PencilLine size={16} /></button></Hint>}
      {r.can.length > 0 && <ul className="col-span-full mt-4 flex flex-wrap gap-1.5 @md:not-short:col-span-1 @md:not-short:col-start-2 @md:not-short:mt-3">{r.can.map(x => <li key={x} className="rounded-full bg-tint px-2.5 py-1 text-[13px]">{x}</li>)}</ul>}</div>
    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13.5px]"><div className="flex gap-2"><dt className="text-quiet">{T.nowLabel}</dt><dd>{a ? capitalize(activity(a.now)) : T.willJoin}</dd></div>{a && (a.time! > 900 || a.from) && <div className="flex gap-2"><dt className="text-quiet">{T.workTime}</dt><dd><Elapsed a={a} /></dd></div>}<div className="flex gap-2"><dt className="text-quiet">{T.model}</dt><dd>{r.model}</dd></div></dl>
    {isEmpty && <p className="mt-4 text-quiet">{T.youWillSee(r.name)}</p>}
  </li>;
}

function Typing({ last, chat }: { last: Item | undefined; chat: AgentKey | null }) {
  const k = useStore(s => s.thinking), s = useStore(x => x.state!); if (!k || s.phase !== 'work' || s.agents[k]?.state !== 'working') return null;
  const where = s.chat ?? null;     // the conversation in which work is going on
  if (chat === null ? where !== null : chat === 'planner' ? k !== 'planner' || where !== null : where !== chat && k !== chat) return chat === null ? <li className="in-separate-chat flex flex-wrap items-center justify-center gap-x-2 text-[13px] text-quiet"><Face k={k} state="working" now={['thinking']} size={20} /><span><AgentName k={k} />{T.inSeparateChat}</span><button type="button" className="link" onClick={() => openChat(where)}>{T.openConversation}</button></li> : null;
  if (last?.t === 'final' || (last?.t === 'steps' && last.running)) return null;
  return <li className={`typing ag-${k} ${ROW} items-center`}><Face k={k} state="working" now={[k === 'planner' ? 'writes' : 'thinking']} size={44} /><Working k={k} what={k === 'planner' ? T.writes : T.isWorkingLabel} /></li>;
}
/** Who gets the message: the whole team or one agent (`k`). It is a label, not a button. In a low or very narrow window it disappears and the placeholder of the field says it instead. */
function AgentChip({ k }: { k: AgentKey | null }) {
  const lineup = useStore(s => s.state!.lineup), roles = useStore(s => s.roles), n = lineup.length, faces = k ? [k] : lineup.slice(0, n > 4 ? 3 : 4);
  return <span id="chip" className="inline-flex max-[760px]:hidden max-w-full justify-self-start h-[30px] min-w-0 items-center gap-[7px] rounded-full pr-[11px] pl-[5px] text-[13.5px] shadow-[inset_0_0_0_1px_var(--line)]"><span className="flex flex-none items-center" aria-hidden="true">{faces.map(x => <Face key={x} k={x} size={20} />)}{!k && n > 4 && <span className="ml-1 text-[12px] text-quiet">+{n - 3}</span>}</span><span className="truncate">{k ? roles[k]!.name : T.wholeTeam}</span></span>;
}
export function Conversation() {
  const all = useStore(s => s.entries), active = useStore(s => s.active), chat = useStore(s => s.chat), state = useStore(s => s.state!), middle = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null), content = useRef<HTMLOListElement>(null), composing = useRef<HTMLDivElement>(null), sticky = useRef(true), [unstuck, setUnstuck] = useState(false), isNew = active === null && !all.length, ctrl = useStore(s => s.settings.sending === 'ctrl'), photos = useStore(s => s.photos), choice = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), width = useStore(s => (s.settings.wideView ? 1080 : 780));
  const entries = useMemo(() => all.filter(w => RENDER[w.t] && inConversation(w, chat)), [all, chat]), { steps, stashed } = useMemo(() => merge(entries), [entries]);
  // The conversation sticks to the bottom. While it holds only the agent's card nothing scrolls it: it opens from the top and stays where the user left it.
  const onlyCard = () => content.current!.lastElementChild?.id === 'profile';
  const scrollToEnd = useCallback(() => { const l = list.current; if (sticky.current && l && !onlyCard()) l.scrollTop = l.scrollHeight; }, []);
  // The field floats over the conversation, so the conversation must know its height: that much room stays below the last entry.
  const measure = useCallback(() => { middle.current!.style.setProperty('--field', `${Math.ceil(composing.current!.getBoundingClientRect().height)}px`); scrollToEnd(); }, [scrollToEnd]);
  const check = useCallback(() => setTimeout(() => { const l = list.current; if (!l) return; sticky.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; setUnstuck(!sticky.current); }, 60), []);
  const scrollDown = useCallback(() => { sticky.current = true; setUnstuck(false); scrollToEnd(); }, [scrollToEnd]);
  toBottom.fn = scrollDown; toBottom.release = () => { sticky.current = false; check(); };
  useLayoutEffect(() => { measure(); scrollDown(); if (onlyCard()) list.current!.scrollTop = 0; }, [active, chat, isNew, measure, scrollDown]);
  useEffect(() => { const o = new ResizeObserver(measure); o.observe(content.current!); for (const r of [list, composing]) o.observe(r.current!, { box: 'border-box' }); return () => o.disconnect(); }, [measure, active, chat]);
  const stopped = ['stop', 'limit', 'error'].includes(state.phase), works = state.phase === 'work', allowed = !chat || state.lineup.includes(chat);
  // The recipient: the agent being talked to, or the project's only agent. Without one the message goes to the team.
  const roles = useStore(s => s.roles), recipient = chat ?? (active && state.lineup.length === 1 ? state.lineup[0]! : null), writeTo = recipient && T.writeTo(roles[recipient]!);
  // While dictating, "send" only ends the recording: the user reads the text first.
  const dictating = useStore(s => !!s.dictation), send = (e: FormEvent) => { e.preventDefault(); if (dictating) return finishDictation(); const p = document.getElementById('field') as HTMLTextAreaElement, t = p.value.trim(); if (t.length > 4000) return notify(T.dictation.tooLong); if (!allowed || (!t && !photos.length)) return p.focus(); p.value = ''; scrollDown(); sendMessage(t); };
  const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
  return <main ref={middle} className={clsx('relative flex min-h-0 min-w-0 flex-1 flex-col', isNew && 'overflow-y-auto')} onDragOver={e => { if (hasFiles(e)) { e.preventDefault(); setOver(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={e => { if (!hasFiles(e)) return; e.preventDefault(); setOver(false); addPhotos([...e.dataTransfer.files]); }}>
    {over && <div id="drop" className="pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-line-strong bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] text-[17px] font-semibold"><span className="flex items-center gap-2.5"><Paperclip size={22} />{T.drop}</span></div>}
    <div ref={list} id="list" role="log" aria-label={chat ? T.showThread(whoIs(chat).name) : T.conversation} tabIndex={0} className={clsx('flex flex-col outline-none', isNew ? 'mt-auto flex-none pt-4' : 'min-h-0 flex-1 scroll-pb-(--field) overflow-x-hidden overflow-y-auto overscroll-contain')} onWheel={check} onPointerUp={check} onKeyUp={check} onTouchEnd={check}>
      {isNew && <Welcome />}
      <ol ref={content} key={`${active}:${chat}`} className="entries mx-auto grid w-full gap-5 px-6 pt-[22px] pb-(--field) empty:p-0" style={{ maxWidth: width }}>{chat && <Profile k={chat} isEmpty={!entries.length} />}{entries.map(w => !stashed.has(w.id) && <Entry key={w.id} w={w} steps={steps.get(w.id)} />)}<Typing last={entries.at(-1)} chat={chat} /></ol>
    </div>
    {/* On the new project screen the field sits in the normal flow. It is the same element, so the draft and focus survive switching projects. */}
    <div ref={composing} id={isNew ? undefined : 'composing'} className={isNew ? 'relative px-6 pb-5' : 'pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,var(--surface)_44%)] px-6 pt-6 pb-[18px] short:px-3 short:pb-2.5'}><div className="relative mx-auto" style={{ maxWidth: isNew ? 780 : width }}>
      {unstuck && entries.length > 0 && <button type="button" id="newest" className="rise pointer-events-auto absolute bottom-full left-1/2 mb-2.5 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-elevated px-4 text-[13.5px] font-medium whitespace-nowrap shadow-[inset_0_0_0_1px_var(--line-strong),0_6px_20px_-6px_rgb(0_0_0/.4)]" onClick={scrollDown}><ArrowDown size={15} />{T.newest}</button>}
      {!allowed && <p id="notOnTeam" className="pointer-events-auto mx-auto mb-2 w-fit rounded-2xl bg-surface px-3 py-1 text-center text-[13px] text-quiet">{T.notOnTeam}</p>}
      <form id="composer" onSubmit={send} className="pointer-events-auto rounded-[26px] bg-elevated p-3 shadow-[inset_0_1px_0_var(--sheen),0_0_0_1px_var(--line-strong),0_22px_44px_-18px_var(--shade)] transition-shadow focus-within:shadow-[inset_0_1px_0_var(--sheen),0_0_0_1.5px_var(--quiet),0_22px_44px_-18px_var(--shade)] short:p-[7px]" onClick={e => { if (!(e.target as Element).closest('button, input')) document.getElementById('field')!.focus(); }}>
        <input ref={choice} id="photoInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,.txt,.csv,.tsv,.md,.json,.pdf" multiple hidden onChange={e => { addPhotos([...e.target.files!]); e.target.value = ''; }} />
        {photos.length > 0 && <ul id="photos" className="mb-1.5 flex max-h-[max(80px,14vh)] flex-wrap gap-2 overflow-y-auto px-2 pt-1.5 pb-2">{photos.map(z => <li key={z.id} className="relative">{z.mini ? <img src={z.mini} alt={z.name} className="size-16 rounded-xl object-cover shadow-[inset_0_0_0_1px_var(--line)]" /> : <span className="file flex h-16 max-w-52 items-center gap-2.5 rounded-xl bg-tint pr-5 pl-3 text-[13px]" title={z.name}><FileText size={18} className="flex-none text-quiet" /><span className="line-clamp-2 wrap-anywhere">{z.name}</span></span>}<button type="button" aria-label={T.removePhoto(z.name)} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-solid text-on-solid" onClick={() => removePhoto(z.id)}><X size={13} strokeWidth={2.6} /></button></li>)}</ul>}
        {/* Two rows, or one in a low window. `reading-flow` leads Tab the way it looks, because the photo button then stands before the field. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-x-2 gap-y-[13px] pt-[3px] short:items-end short:gap-x-1.5 short:pt-0 short:[reading-flow:grid-rows]">
          <textarea id="field" rows={1} maxLength={4000} autoComplete="off" disabled={!allowed} aria-label={writeTo ?? T.message} placeholder={!active ? T.example : writeTo ?? T.sendMessage} className="max-h-[min(160px,20vh)] col-span-full w-full min-w-0 resize-none bg-transparent px-1.5 leading-6 outline-none placeholder:text-quiet short:col-span-1 short:col-start-2 short:row-start-1 short:my-2 short:px-0" onPaste={e => { const p = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (p.length) { e.preventDefault(); addPhotos(p); } }} onKeyDown={e => { if (e.key === 'Enter' && (ctrl ? e.ctrlKey : !e.shiftKey) && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
          <Hint t={T.addPhotos} side="top"><button type="button" id="addPhotos" className="icon-btn short:col-start-1 short:row-start-1 short:mb-1" aria-label={T.addPhotos} onClick={() => choice.current!.click()}><Paperclip size={18} /></button></Hint>
          <div className="flex min-w-0 items-center gap-1.5 short:hidden">{!isNew && <AgentChip k={recipient} />}<ModelPicker k={chat} /></div>
          <button type="button" id="stop" hidden={!works && !stopped} className={clsx('btn col-start-3 short:row-start-1 short:mb-px', stopped && 'main', dictating && 'max-[1000px]:hidden! short:hidden!')} onClick={stopOrResume}>{stopped ? <Play size={14} fill="currentColor" /> : <Square size={12} fill="currentColor" />}<span id="stopText">{stopped ? T.resume : T.stop}</span></button>
          <Microphone disabled={!allowed} className="col-start-4 short:row-start-1" />
          <button id="send" aria-label={T.send} disabled={!allowed} className={clsx('col-start-5 grid size-10 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-40 short:row-start-1', stopped ? 'bg-tint text-ink' : 'bg-solid text-on-solid')}><ArrowUp size={19} strokeWidth={2.4} /></button>
        </div></form></div></div>
    {isNew && <Ideas />}
  </main>;
}
