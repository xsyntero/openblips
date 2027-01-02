// The window layout: projects, conversation, team and the screens on top.
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowUp, ExternalLink, FileArchive, FolderOpen, Monitor, MousePointerClick, RotateCw, Smartphone, X } from 'lucide-react';
import { current, isUpdating, useStore, set, setPanel, newProject, openSettings, openInBrowser, files, focusField, sendMessage, pick, stopPicking, zip } from '../store.ts';
import { teamStatus, agentState, inRound, T } from '../text.ts';
import { clsx, AgentName, Hint, Hints, Face } from './primitives.tsx';
import { Sidebar } from './sidebar.tsx';
import { Middle } from './screens.tsx';
import { Conversation } from './conversation.tsx';
import { Panel, PanelTabs, OUTSIDE_PANEL, Relay } from './team.tsx';
import { Blocker, Introduction } from './introduction.tsx';
import { UpdateOverlay } from './update.tsx';
import { SpeechDialog } from './dictation.tsx';
import type { Target } from '../../src/shared/ipc.ts';
import type { AgentState } from '../../src/shared/conversation.ts';

const mq = matchMedia('(min-width:1120px)'), useWideView = () => useSyncExternalStore(f => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, () => mq.matches);

function Preview({ address }: { address: string }) {
  const [phone, setPhone] = useState(false), [nr, setNr] = useState(0), name = useStore(s => s.state!.name || s.state!.title), close = () => { set({ preview: null }); focusField(); };
  // Picking: null, 'searches' or the chosen place { name, description }.
  const [target, setTarget] = useState<Target | 'searches' | null>(null), attempt = useRef(0), cancel = () => { attempt.current++; stopPicking(); setTarget(null); };
  const search = async () => { if (target === 'searches') return cancel(); const ta = ++attempt.current; setTarget('searches'); document.querySelector<HTMLIFrameElement>('#frame iframe')?.focus(); const r = await pick(); if (ta === attempt.current) setTarget(r); };
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const t = (new FormData(e.currentTarget).get('change') as string).trim(); if (!t) return; close(); sendMessage(t, target as Target); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') target ? cancel() : close(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [target]);
  return <motion.section id="preview" aria-label={T.projectPreview} className="no-drag fixed inset-0 z-20 grid grid-rows-[52px_minmax(0,1fr)] bg-side" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20, transition: { duration: .12 } }}>
    <header className="drag-region flex items-center gap-2 pr-[150px] pl-3"><button type="button" id="back" className="btn primary small no-drag" onClick={close}><ArrowLeft size={15} />{T.back}</button><b className="ml-2 min-w-0 flex-1 truncate font-medium">{name}</b>
      <button type="button" id="pick" className="btn small no-drag mr-2" aria-pressed={!!target} onClick={search}><MousePointerClick size={15} />{T.pick}</button>
      <div className="no-drag isolate flex rounded-full bg-tint p-0.5" role="group" aria-label={T.width}>{([[false, 'computer', Monitor, T.computer], [true, 'phone', Smartphone, T.phone]] as const).map(([v, id, Z, t]) => <button key={id} id={id} type="button" aria-pressed={phone === v} className="relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium" onClick={() => setPhone(v)}>{phone === v && <motion.i layoutId="width" className="absolute inset-0 rounded-full bg-elevated shadow-[inset_0_0_0_1px_var(--line-strong)]" />}<Z size={14} className="relative z-1" /><span className="relative z-1">{t}</span></button>)}</div>
      <div className="no-drag ml-2 flex">{([[T.refresh, RotateCw, () => { cancel(); setNr(nr + 1); }], [T.openInBrowser, ExternalLink, openInBrowser], [T.showFiles, FolderOpen, () => files()], [T.saveZip, FileArchive, () => zip()]] as const).map(([t, Z, fn]) => <Hint key={t} t={t}><button type="button" className="icon-btn" aria-label={t} onClick={fn}><Z size={16} /></button></Hint>)}</div></header>
    <div id="frame" className="grid min-h-0 place-items-center px-2 pb-2"><iframe key={nr} title={T.projectPreview} src={address} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className={clsx('border-0 bg-white', phone ? 'h-[min(844px,100%)] w-[390px] rounded-[28px] shadow-[0_0_0_6px_var(--elevated)]' : 'size-full rounded-xl')} ref={f => { f?.focus(); }} /></div>
    {target === 'searches' && <p role="status" className="rise absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-solid py-2 pr-2 pl-5 font-medium text-on-solid shadow-[0_12px_32px_-8px_rgb(0_0_0/.5)]">{T.pickHint}<button type="button" className="h-8 rounded-full px-3.5 text-[13.5px] underline underline-offset-4" onClick={cancel}>{T.cancel}</button></p>}
    {(target as Target | null)?.description && <form id="changeHere" onSubmit={send} className="rise absolute bottom-6 left-1/2 w-[min(560px,calc(100%-48px))] -translate-x-1/2 rounded-3xl bg-elevated p-3 shadow-[inset_0_0_0_1px_var(--line-strong),0_16px_40px_-10px_rgb(0_0_0/.55)]">
      <div className="flex items-center gap-2 pb-2 pl-2 text-[13.5px] text-quiet"><MousePointerClick size={15} className="flex-none" /><span className="min-w-0 flex-1 truncate">{T.picked((target as Target).name)}</span><button type="button" className="icon-btn size-7!" aria-label={T.cancel} onClick={cancel}><X size={15} /></button></div>
      <div className="flex gap-2"><input name="change" autoFocus autoComplete="off" maxLength={2000} aria-label={T.whatToChange} placeholder={T.whatToChange} className="h-11 min-w-0 flex-1 rounded-full bg-surface px-4.5 shadow-[inset_0_0_0_1px_var(--line-strong)] outline-none placeholder:text-quiet focus:shadow-[inset_0_0_0_1.5px_var(--ink)]" /><button aria-label={T.send} className="grid size-11 flex-none place-items-center rounded-full bg-solid text-on-solid"><ArrowUp size={19} strokeWidth={2.4} /></button></div></form>}
  </motion.section>;
}
/** The state of the team next to the name. In a narrow header only a screen reader gets it: the bar below and the sidebar show the same. */
const SENTENCE = 'sr-only @[540px]:not-sr-only @[540px]:min-w-0 @[540px]:truncate text-[14px] text-quiet';
export function AppWindow() {
  const done = useStore(s => s.done && !!s.state), active = useStore(s => s.active), isNew = active === null, blocker = useStore(s => !s.claude.ok && !s.section), intro = useStore(s => s.intro), state = useStore(s => s.state), roles = useStore(s => s.roles), address = useStore(s => s.preview), panel = useStore(s => s.panel), width = useStore(s => s.panelWidth), chat = useStore(s => s.chat), project = useStore(s => s.view === 'project' && !s.section), wideView = useWideView();
  const name = state?.name || state?.title; useEffect(() => { document.title = name ? `${name} – OpenBlips` : 'OpenBlips'; }, [name]);
  const shortcuts = useRef<(e: KeyboardEvent) => void>(undefined); useEffect(() => { const f = (e: KeyboardEvent) => shortcuts.current?.(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  if (!done) return <div className="drag-region h-full" />;
  const beside = wideView && panel, a = chat && inRound(state!, chat);
  shortcuts.current = e => { if (!e.ctrlKey || e.altKey || e.shiftKey || intro || blocker || address || isUpdating() || current().closing) return; const what = ({ n: () => { set({ section: null, agent: null }); newProject(); }, ',': () => openSettings(), k: () => { set({ section: null, agent: null, scope: 'everywhere' }); setTimeout(() => document.getElementById('search')?.focus()); }, b: () => !project || setPanel({ panel: !panel }) } as Record<string, () => unknown>)[e.key.toLowerCase()]; if (what) { e.preventDefault(); what(); } };
  return <Hints><div id="window" className="grid h-full grid-rows-[minmax(0,1fr)] py-(--gap) pr-(--gap)" style={{ gridTemplateColumns: `var(--side) minmax(0,1fr)${project && beside ? ` calc(clamp(320px, ${width}px, calc(100vw - ${OUTSIDE_PANEL}px)) + var(--gap))` : ''}` }}>
    <div className="drag-region fixed inset-x-0 top-0 h-(--gap)" />
    <Sidebar />
    <Middle><header className={clsx('drag-region flex flex-none flex-col gap-[13px] border-b px-6 pt-[15px] pb-[15px] short:gap-2 short:px-3.5 short:pt-2 short:pb-2', isNew ? 'border-transparent' : 'border-line')}>
      <div className={clsx('@container flex min-h-8 items-center gap-3', !beside && 'pr-[114px] short:pr-[124px]')}>
        {chat ? <><Face k={chat} state={agentState(state!, chat)} now={(a as AgentState | null | undefined)?.now} size={28} /><h2 id="name" className="min-w-0 truncate text-[18px] tracking-[-.015em]"><AgentName k={chat} /></h2><p id="sentence" role="status" className={SENTENCE}>{name}</p></>
          : <><h2 id="name" className={clsx('min-w-[calc-size(max-content,min(size,9ch))] shrink-[99999] truncate text-[18px] font-semibold tracking-[-.015em]', isNew && 'sr-only')}>{name || T.newProject}</h2><p id="sentence" role="status" className={SENTENCE}>{isNew ? '' : teamStatus(state!, roles)}</p></>}
        <PanelTabs />
      </div>
      <Relay key={active} chat={chat} />
    </header><Conversation /></Middle>
    {project && beside && <div className="grid min-h-0 pl-(--gap)"><Panel /></div>}
    {project && panel && !wideView && <div className="fixed top-[calc(var(--gap)+55px)] right-(--gap) bottom-(--gap) z-10 w-[min(420px,calc(100vw-120px))] rounded-[22px] shadow-[0_0_0_1px_var(--line-strong),-12px_0_32px_-12px_rgb(0_0_0/.3)] short:top-[calc(var(--gap)+44px)]"><Panel overlay /></div>}
    <AnimatePresence>{address && <Preview key="preview" address={address} />}</AnimatePresence>
    <SpeechDialog />
    {intro ? <Introduction /> : blocker && <Blocker />}
    <UpdateOverlay />
  </div></Hints>;
}
