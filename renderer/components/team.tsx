// The project panel on the right (preview, team and files), its buttons in the conversation header, and the relay bar.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as Press, type ReactNode, type RefObject } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Check, ExternalLink, File, FileArchive, FileCode2, FileText, FolderOpen, Maximize2, Monitor, MonitorPlay, Music, Package, PanelRightClose, RotateCw, Smartphone, UsersRound, type LucideIcon } from 'lucide-react';
import { play, still } from '../motion.ts';
import { useStore, set, setPanel, showTab, openChat, openSettings, changeLineup, preview, openInBrowser, files as openFolder, zip, projectFiles, showFile, previewAddress } from '../store.ts';
import { activity, capitalize, locale, stateName, agentState, inRound, hasStarted, T } from '../text.ts';
import { clsx, Elapsed, AgentName, FileChange, Modal, Hint, Face, StepIcon } from './primitives.tsx';
import type { AgentKey } from '../../src/shared/agents.ts';
import type { AgentState, AnyEntry, Entry, StepsEntry } from '../../src/shared/conversation.ts';
import type { ProjectFile, WindowApi } from '../../src/shared/ipc.ts';
import type { OpenProject, Tab } from '../types.ts';

/** How much fits on the relay bar. */
type Mode = 'full' | 'names' | 'faces';

const latestSteps = (entries: Entry[], k: AgentKey) => entries.findLast(w => w.t === 'steps' && w.who === k);
/** An agent's face or name as a button to the chat with it. Before the first project it shows who is on the team. */
export const ChatLink = ({ k, children, className }: { k: AgentKey; children: ReactNode; className?: string }) => { const name = useStore(s => s.roles[k]!.name), isNew = useStore(s => s.active === null), t = isNew ? T.meet : T.showThread(name); return <button type="button" className={className} aria-label={t} title={t} onClick={() => (isNew ? showTab('progress') : openChat(k))}>{children}</button>; };

/** The stops of the bar and the links between them. `ruler` draws them just as wide, but without faces, clicking and motion: what nobody sees must not cost anything. Its clock has a fixed width, so ticking does not change the mode. */
function Stations({ mode, chat, ruler = false }: { mode: Mode; chat: AgentKey | null; ruler?: boolean }) {
  const s = useStore(x => x.state!), roles = useStore(x => x.roles), faces = mode === 'faces', Tag = ruler ? 'span' : 'button';
  return s.lineup.map((k, i) => {
    const waiting = !hasStarted(s, k), a = inRound(s, k), state = a?.state ?? 'waiting', busy = state === 'working', here = chat === k, next = s.lineup[i + 1];
    return <Fragment key={k}>
      <Tag {...(!ruler && { type: 'button', 'data-k': k, 'aria-current': here || undefined, 'aria-label': T.agentCard(roles[k]!.name, stateName(s, k)), title: roles[k]!.name, onClick: () => openChat(k) })} className={clsx(`relay-stop no-drag ag-${k} flex min-w-0 items-center gap-1.5 rounded-full text-[13px]`, faces ? 'h-[26px] flex-none' : 'h-[30px]', busy && 'working agent-tint', waiting && 'waiting', here && 'shadow-[inset_0_0_0_1px_var(--line-strong)]', (busy || here) && (faces ? 'px-1' : 'pr-[11px] pl-1'))}>
        {ruler ? <span className="w-[26px] flex-none" /> : <span className={clsx('relay-face block flex-none origin-bottom', waiting && 'opacity-45 saturate-50')}><Face k={k} state={agentState(s, k)} now={a?.now} size={faces ? 22 : 26} /></span>}
        {!faces && <b className={clsx('max-w-[14ch] min-w-0 truncate font-semibold', waiting ? 'text-quiet' : 'text-at')}>{roles[k]!.name}</b>}
        {mode === 'full' && <span className="time flex-none whitespace-nowrap text-quiet empty:hidden">{ruler && a?.from ? <span className="tabular-nums">888 min 88 s</span> : <Elapsed a={a} />}</span>}
        {!faces && busy && (ruler ? <span className="w-[23px] flex-none" /> : <span className="dots flex-none"><i /><i /><i /></span>)}
      </Tag>
      {next && <span className={`ag-${next} contents [--b:var(--a)]`}><i className={clsx(`segment ag-${k} min-w-1.5 flex-1`, !ruler && !waiting && hasStarted(s, next) && 'full')} /></span>}
    </Fragment>;
  });
}
/** When the task goes to the next agent in line, a parcel flies over in an arc and the agent catches it with a small squat. Not when a project opens: then the bar is a new one (key in the window). */
function useParcel(box: RefObject<HTMLDivElement | null>, parcel: RefObject<HTMLSpanElement | null>) {
  const holder = useStore(x => (x.state!.phase === 'work' ? x.state!.holder : null)), lineup = useStore(x => x.state!.lineup), before = useRef(holder);
  useEffect(() => {
    const from = before.current; before.current = holder; if (!from || !holder || still() || lineup.indexOf(holder) !== lineup.indexOf(from) + 1) return;
    // A frame later the names and times of the new holder have taken their places.
    const frame = requestAnimationFrame(() => {
      const left = box.current!.getBoundingClientRect().left, [a, b] = [from, holder].map(k => box.current!.querySelector(`[data-k="${k}"] .relay-face`)), x = (e: Element) => { const r = e.getBoundingClientRect(); return `translateX(${r.left + r.width / 2 - left - 11}px)`; }; if (!a || !b) return;
      play(parcel.current, [{ transform: x(a), opacity: 1 }, { transform: x(b), opacity: 1, offset: .92 }, { transform: x(b), opacity: 0 }], { duration: 760, easing: 'linear' });
      play(parcel.current!.firstElementChild, [{ transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: 'translateY(-22px) rotate(10deg)', offset: .46, easing: 'cubic-bezier(.6,0,.8,.3)' }, { transform: 'none', offset: .92 }, { transform: 'scale(.4)' }], { duration: 760, easing: 'linear' });
      play(b, [{ transform: 'none' }, { transform: 'none', offset: .84 }, { transform: 'scale(1.1,.84)', offset: .93 }, { transform: 'none' }], { duration: 860, easing: 'ease-out' });
    });
    return () => cancelAnimationFrame(frame);
  }, [holder]);
}
/** The relay bar above the conversation: agents in working order, and the link between two of them is colored once the task has moved on. When space runs out the times disappear first, then the names; the faces stay. */
export function Relay({ chat }: { chat: AgentKey | null }) {
  const exists = useStore(x => x.state!.lineup.length > 1), box = useRef<HTMLDivElement>(null), parcel = useRef<HTMLSpanElement>(null), nav = useRef<HTMLElement>(null), ruler = useRef<HTMLDivElement>(null), [mode, setMode] = useState<Mode>('faces');
  useParcel(box, parcel);
  // An invisible ruler shows how much room the stops take with and without times. Neither it nor the width of the bar depends on the mode, so measuring cannot loop.
  const measure = () => { if (!nav.current) return; const bounds = nav.current.getBoundingClientRect().width - 8, [full, names] = [...ruler.current!.children].map(e => e.getBoundingClientRect().width) as [number, number]; setMode(full <= bounds ? 'full' : names <= bounds ? 'names' : 'faces'); };
  // After every change it measures before painting, so the bar does not flash in another mode. The observer watches the width of the conversation and the loading of the font.
  useLayoutEffect(measure);
  useEffect(() => { if (!exists) return; const o = new ResizeObserver(measure); for (const e of [nav.current!, ...ruler.current!.children]) o.observe(e); return () => o.disconnect(); }, [exists]);
  if (!exists) return null;
  return <div ref={box} className="relative -m-1 min-w-0"><nav ref={nav} id="relay" data-mode={mode} aria-label={T.relay} className={clsx('flex min-w-0 items-center overflow-hidden p-1', mode === 'faces' ? 'gap-0.5' : 'gap-2')}><Stations mode={mode} chat={chat} /></nav>
    <div ref={ruler} aria-hidden="true" className="invisible absolute size-0 overflow-hidden">{(['full', 'names'] as const).map(t => <div key={t} className="flex w-max items-center gap-2"><Stations mode={t} chat={chat} ruler /></div>)}</div>
    <span ref={parcel} id="parcel" aria-hidden="true" className="no-drag pointer-events-none absolute -top-1 left-0 z-2 opacity-0"><span className="grid size-[22px] place-items-center rounded-[7px] bg-solid text-on-solid"><Package size={14} strokeWidth={2.2} /></span></span></div>;
}

/** An agent's card in Progress. The card of the one who works or asks has its color. During fixes someone may have finished while their stage is open again: then the word "done" is missing, so the card does not contradict the stage counter. The sentence about what they did is enough. */
function Station({ k, s, meet }: { k: AgentKey; s: OpenProject; meet: boolean }) {
  const r = useStore(x => x.roles[k]!), entries = useStore(x => x.entries), a: AgentState = inRound(s, k) ?? { state: 'waiting', now: r.description };
  const busy = a.state === 'working' || a.state === 'asks', holder = s.holder === k, after = s.finished.includes(k) && !holder, waiting = !meet && !hasStarted(s, k), kr = busy ? latestSteps(entries, k) as StepsEntry | undefined : null, latest = kr?.running ? kr.list.slice(-3) : [], withoutWord = a.state === 'finished' && s.lineup.length > 1 && !s.finished.includes(k);
  return <li className={clsx(`station ag-${k}`, busy && 'working', holder && 'holder', after && 'after')}>
    <button type="button" className={clsx('agent grid w-full grid-cols-[46px_minmax(0,1fr)] gap-x-3.5 rounded-[18px] px-3.5 py-3 text-left transition-colors', busy ? 'work-card hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--a)_70%,transparent)]' : 'bg-raised shadow-[inset_0_0_0_1px_var(--line)] [--base:var(--raised)] hover:bg-elevated hover:shadow-[inset_0_0_0_1px_var(--line-strong)] hover:[--base:var(--elevated)]')} aria-label={meet ? `${r.name}. ${T.editAgent}` : T.agentCard(r.name, (withoutWord && activity(a.now)) || stateName(s, k))} onClick={() => (meet ? openSettings('team', k) : openChat(k))}>
      <span className="relative">
        <Face k={k} state={meet ? a.state : agentState(s, k)} now={a.now} size={46} icon className={clsx(waiting && 'opacity-45 saturate-50')} />
        {holder && <motion.span layoutId="baton" transition={{ type: 'spring', stiffness: 130, damping: 18 }} title={T.hasTask} className="absolute top-7 -left-2.5 z-10 grid h-6 w-5 place-items-center rounded-[5px] bg-solid text-on-solid shadow-[0_2px_8px_rgb(0_0_0/.35)]"><FileText size={13} strokeWidth={2.4} /></motion.span>}
      </span>
      <span className="min-w-0">
        <span className="flex items-baseline gap-2"><b className={clsx('min-w-0 text-[15px] leading-snug font-semibold wrap-break-word', waiting ? 'text-quiet' : 'text-at')}>{r.name}</b><span className={clsx('state ml-auto flex-none text-[12.5px]', a.state === 'asks' ? 'rounded-full bg-solid px-2 font-semibold text-on-solid' : a.state === 'working' ? 'font-semibold text-at' : a.state === 'finished' ? 'text-good' : 'text-quiet')}>{meet || withoutWord ? '' : after ? <Check size={17} strokeWidth={2.6} className="translate-y-0.5 text-good" /> : T.state[a.state]}</span></span>
        <span className={clsx('block text-[13.5px] leading-snug', busy ? 'text-ink' : 'text-quiet', !meet && !busy && 'truncate')}>{meet ? r.description : capitalize(activity(a.now))}</span>
        {latest.length > 0 && <span className="mt-2 grid gap-1 border-t border-line pt-2">{latest.map((t, i) => <span key={kr!.list.length - latest.length + i} className="rise flex items-center gap-2 text-[13px] text-quiet"><StepIcon t={t} className="flex-none" /><span className="truncate">{capitalize(activity(t, true))}</span></span>)}</span>}
        {!meet && (busy || after || a.time! > 900) && <span className="mt-1 flex gap-4 text-[12.5px] text-quiet"><Elapsed a={a} /><span>{r.model}</span></span>}
      </span>
    </button>
  </li>;
}

/** The relay: who is on the team and who holds the task now. */
function Progress() {
  const s = useStore(x => x.state!), roles = useStore(x => x.roles), isNew = useStore(x => x.active === null), [change, setChanging] = useState(false), lineup = isNew ? Object.keys(roles).filter(k => !roles[k]!.deleted) : s.lineup, done = lineup.filter(k => s.finished.includes(k) && s.holder !== k).length;
  return <div id="team" className="px-4 py-5">
    {!isNew && s.lineup.length > 1 && <div className="px-2 pb-3.5"><div className="flex gap-1" aria-hidden="true">{lineup.map(k => <i key={k} className={`ag-${k} h-1.5 flex-1 overflow-hidden rounded-full bg-line`}><motion.i className="block size-full origin-left rounded-full bg-a" initial={false} animate={{ scaleX: s.finished.includes(k) && s.holder !== k ? 1 : s.holder === k ? .45 : 0 }} transition={{ duration: .6 }} /></i>)}</div><p className="mt-2 text-[13px] text-quiet">{done === lineup.length ? T.allStages : T.stages(done, lineup.length)}</p></div>}
    {isNew && <p className="px-2 pb-3.5 text-[13.5px] text-quiet">{T.plannerPicks}</p>}
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{lineup.map(k => <Station key={k} k={k} s={s} meet={isNew} />)}</ul>
    {!isNew && s.lineup.length === 1 && <p className="px-2 pt-3 text-[13.5px] text-quiet">{T.restPicked}</p>}
    {!isNew && s.lineup.length > 1 && <div className="pt-3.5"><button type="button" id="changeLineup" className="btn small" disabled={s.phase !== 'idle'} title={s.phase !== 'idle' ? T.notWhileWorking : undefined} onClick={() => setChanging(true)}><UsersRound size={15} />{T.changeLineup}</button><Modal id="lineup" open={change} onOpenChange={setChanging} title={T.changeLineup} description={T.changeLineupHint}><LineupEditor end={() => setChanging(false)} /></Modal></div>}
  </div>;
}

/** Who works on this project. The Planner and the one who builds always stay. */
function LineupEditor({ end: finish }: { end: () => void }) {
  const s = useStore(x => x.state!), roles = useStore(x => x.roles), fixedMembers = ['planner', s.lineup.find(k => k !== 'planner' && !roles[k]!.prepares) ?? s.lineup[1]], list = Object.keys(roles).filter(k => s.lineup.includes(k) || (roles[k]!.custom ? !roles[k]!.deleted : k === 'tester' || roles[k]!.optionalRole));
  const switchTo = (k: AgentKey) => changeLineup(s.lineup.includes(k) ? s.lineup.filter(x => x !== k) : [...s.lineup, k]);
  return <><ul className="mt-4 -mr-2 min-h-0 overflow-y-auto pr-2">{list.map(k => { const fixedMember = fixedMembers.includes(k), exists = s.lineup.includes(k); return <li key={k}><label className={clsx('flex items-center gap-3.5 rounded-2xl p-2', !fixedMember && 'cursor-pointer hover:bg-tint')}><Face k={k} size={38} className={clsx(!exists && 'opacity-45 saturate-50')} /><span className="min-w-0 flex-1"><AgentName k={k} /><span className="line-clamp-2 text-[13.5px] leading-snug text-quiet">{roles[k]!.description}</span></span>{fixedMember ? <span className="text-[13px] text-quiet">{T.alwaysOnTeam}</span> : <input type="checkbox" value={k} className="size-[18px] flex-none accent-[var(--solid)]" checked={exists} onChange={() => switchTo(k)} />}</label></li>; })}</ul>
    <button type="button" className="btn primary mt-4 self-end" onClick={finish}>{T.doneButton}</button></>;
}

/** Changes when someone saved files, so the preview and the file list know when to look at the disk. */
const useChanges = () => useStore(s => { const k = s.entries.findLast(w => w.t === 'steps') as StepsEntry | undefined, z = s.entries.findLast((w: AnyEntry) => w.files?.length || w.t === 'final' || w.t === 'version'); return `${z?.id ?? ''}:${k?.id ?? ''}:${k?.list.length ?? 0}`; });
const SWITCH = 'relative flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium';

/** The running project next to the conversation. The desktop view is scaled down so the page looks as it does on a big screen. */
function PanelPreview() {
  const active = useStore(s => s.active), big = useStore(s => !!s.preview), filesOnly = useStore(s => s.state?.preview === 'files'), snapshot = useStore(s => s.entries.findLast((w: AnyEntry) => w.files?.length || w.t === 'final' || w.t === 'version')?.id ?? null), [address, setAddress] = useState<string | null>(null), [phone, setPhone] = useState(false), [nr, setNr] = useState(0), field = useRef<HTMLDivElement>(null), [stageSize, setStageSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => { setAddress(null); }, [active]);
  useEffect(() => { let live = true; if (active) previewAddress().then(a => { if (live) { setAddress(a); setNr(n => n + 1); } }); return () => { live = false; }; }, [active, snapshot]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setStageSize({ w: e!.contentRect.width, h: e!.contentRect.height })); o.observe(field.current!); return () => o.disconnect(); }, []);
  const base = phone ? 390 : 1280, scale = stageSize ? Math.min(1, stageSize.w / base) : 1, height = stageSize ? (phone ? Math.min(844 * scale, stageSize.h) : stageSize.h) : 0;
  return <div id="previewPanel" className="flex h-full flex-col">
    <div className={clsx('flex flex-none items-center gap-1 px-4 py-3', filesOnly && !address && 'hidden')}>
      <div className="isolate flex rounded-full bg-tint p-0.5" role="group" aria-label={T.width}>{([[false, Monitor, T.computer], [true, Smartphone, T.phone]] as const).map(([v, Z, t]) => <button key={t} type="button" aria-pressed={phone === v} aria-label={t} title={t} className={SWITCH} onClick={() => setPhone(v)}>{phone === v && <motion.i layoutId="previewWidth" className="absolute inset-0 rounded-full bg-elevated shadow-[inset_0_0_0_1px_var(--line-strong)]" />}<Z size={14} className="relative z-1" /><span className="relative z-1 hidden @[420px]:inline">{t}</span></button>)}</div>
      <span className="ml-auto flex">{([[T.refresh, RotateCw, () => setNr(nr + 1)], [T.openInBrowser, ExternalLink, openInBrowser], [T.zoom, Maximize2, preview]] as const).map(([t, Z, fn]) => <Hint key={t} t={t}><button type="button" className="icon-btn" aria-label={t} disabled={!address} onClick={fn}><Z size={16} /></button></Hint>)}</span>
    </div>
    <div ref={field} className="mx-4 mb-4 grid min-h-0 flex-1 place-items-start justify-center">
      {address && stageSize && !big ? <div className={clsx('relative overflow-hidden bg-white', phone ? 'rounded-[22px] shadow-[0_0_0_5px_var(--elevated)]' : 'rounded-[18px] shadow-[0_0_0_1px_var(--line-strong)]')} style={{ width: Math.floor(base * scale), height: height }}>
        <iframe key={nr} title={T.projectPreview} src={address} sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" className="absolute top-0 left-0 origin-top-left border-0" style={{ width: base, height: Math.ceil(height / scale), transform: `scale(${scale})` }} />
      </div> : !address && <p className="mt-16 grid max-w-[28ch] justify-items-center gap-3 self-start text-center text-quiet">{filesOnly ? <><FolderOpen size={28} strokeWidth={1.6} />{T.noPreviewFiles}<button type="button" className="btn small" onClick={() => openFolder()}>{T.openFolder}</button></> : <><MonitorPlay size={28} strokeWidth={1.6} />{T.noPreview}</>}</p>}
    </div>
  </div>;
}

const PICTURES = /\.(png|jpe?g|webp|gif|svg|avif|ico)$/i, CODE = /\.(html?|css|m?js|json)$/i, SOUND = /\.(mp3|wav|ogg)$/i;
const size = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toLocaleString(locale, { maximumFractionDigits: n < 10240 ? 1 : 0 })} KB` : `${(n / 1048576).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`);
/** What is in the project folder. A click shows the file in Explorer. */
function Files() {
  const active = useStore(s => s.active), change = useChanges(), latest = useStore(s => (s.entries as AnyEntry[]).findLast(w => w.files?.length)?.files), [d, setD] = useState<Awaited<ReturnType<WindowApi['projectFiles']>>>(null);
  useEffect(() => { setD(null); }, [active]);
  useEffect(() => { let live = true; if (active) projectFiles().then(x => { if (live) setD(x); }); return () => { live = false; }; }, [active, change]);
  const how = Object.fromEntries((latest ?? []).map(p => [p.file, p.how])), groups = new Map<string, (ProjectFile & { name: string })[]>();
  for (const p of d?.files ?? []) { const i = p.path.lastIndexOf('/'), f = i < 0 ? '' : p.path.slice(0, i); groups.set(f, [...(groups.get(f) ?? []), { ...p, name: p.path.slice(i + 1) }]); }
  if (!d?.files.length) return <p id="files" className="mx-auto mt-16 grid max-w-[28ch] justify-items-center gap-3 px-4 text-center text-quiet"><FolderOpen size={28} strokeWidth={1.6} />{d ? T.noProjectFiles : ''}</p>;
  return <div id="files" className="flex h-full flex-col">
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{[...groups].map(([f, list]) => <section key={f}>{f && <h3 className="flex items-center gap-2 px-2.5 pt-3 pb-1 text-[13px] text-quiet"><FolderOpen size={14} />{f}</h3>}
      <ul>{list.map(p => { const Z = CODE.test(p.name) ? FileCode2 : SOUND.test(p.name) ? Music : /\.(txt|md)$/i.test(p.name) ? FileText : File; return <li key={p.path}><button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left hover:bg-tint" title={T.showInFolder(p.name)} onClick={() => showFile(p.path)}>
        {PICTURES.test(p.name) ? <img src={`${d.address}${p.path.split('/').map(encodeURIComponent).join('/')}?v=${Math.round(p.changedAt)}`} alt="" loading="lazy" className="size-7 flex-none rounded-md bg-tint object-cover" /> : <span className="grid size-7 flex-none place-items-center rounded-md bg-tint text-quiet"><Z size={15} /></span>}
        <span className="min-w-0 flex-1 truncate">{p.name}</span>{how[p.path] && <FileChange how={how[p.path]!} />}<span className="w-16 flex-none text-right text-[12.5px] text-quiet tabular-nums">{size(p.size)}</span></button></li>; })}</ul></section>)}</div>
    <footer className="flex flex-none flex-wrap items-center gap-2 border-t border-line px-4 py-3"><span className="mr-auto text-[13px] text-quiet">{T.fileCount(d.files.length)}</span><button type="button" className="btn small" onClick={() => openFolder()}><FolderOpen size={15} />{T.openFolder}</button><button type="button" className="btn small" onClick={() => zip()}><FileArchive size={15} />{T.saveZip}</button></footer>
  </div>;
}

const CARDS: [Tab, LucideIcon][] = [['preview', MonitorPlay], ['progress', UsersRound], ['files', FolderOpen]];
/** Before the first message there is no preview and no files yet, so only the team is left. */
const useTabs = (): [cards: typeof CARDS, tab: Tab] => { const isNew = useStore(s => s.active === null), tab = useStore(s => s.tab); return isNew ? [CARDS.slice(1, 2), 'progress'] : [CARDS, tab]; };
/** The buttons in the conversation header. Each opens its part of the panel, and a second click closes it. The dot next to the team has the color of whoever is working. In a narrow header only the icons stay. */
export function PanelTabs() {
  const working = useStore(s => (s.state?.phase === 'work' ? s.state.holder ?? 'planner' : null)), open = useStore(s => s.panel), [tabs, tab] = useTabs();
  return <div id="panelTabs" role="group" aria-label={T.projectPanel} className="no-drag ml-auto flex flex-none gap-0.5">
    {tabs.map(([k, Z]) => { const on = open && tab === k; return <button key={k} type="button" id={`tab-${k}`} aria-pressed={on} aria-label={T.tabs[k]} title={T.tabs[k]} className={clsx('relative flex h-8 min-w-8 items-center justify-center gap-1 rounded-full px-1.5 text-[13.5px] font-medium transition-colors @[400px]:px-2.5', on ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]' : 'text-quiet hover:bg-tint hover:text-ink')} onClick={() => (on ? setPanel({ panel: false }) : showTab(k))}>
      <span className="relative grid size-5 place-items-center"><Z size={16} strokeWidth={1.9} />{k === 'progress' && working && <i className={`working-dot ag-${working} absolute top-0 right-0 size-[7px] rounded-full bg-a shadow-[0_0_0_2px_var(--surface)]`} />}</span><span className="hidden @[400px]:inline">{T.tabs[k]}</span></button>; })}
  </div>;
}
/** This much of the window stays outside the panel: the conversation of at least 440, the widest sidebar 304 and two gaps of 10. */
export const OUTSIDE_PANEL = 766;
/** The edge of the panel, which can be dragged with the mouse or moved with the arrow keys. */
function ResizeHandle() {
  const target = (width: number) => set({ panelWidth: Math.round(Math.min(Math.max(width, 320), Math.max(320, innerWidth - OUTSIDE_PANEL))) }), width = useStore(s => s.panelWidth);
  const drag = (e: Press<HTMLDivElement>) => { e.preventDefault(); const u = e.currentTarget, { left, right } = u.parentElement!.getBoundingClientRect(), grip = e.clientX - left, motion = (x: PointerEvent) => target(right - x.clientX + grip), finish = () => { u.removeEventListener('pointermove', motion); u.removeEventListener('pointerup', finish); u.removeEventListener('pointercancel', finish); setPanel({}); };
    u.setPointerCapture(e.pointerId); u.addEventListener('pointermove', motion); u.addEventListener('pointerup', finish); u.addEventListener('pointercancel', finish); };
  return <div id="handle" role="separator" aria-orientation="vertical" aria-label={T.panelWidth} aria-valuenow={width} tabIndex={0} className="no-drag absolute inset-y-0 left-0 z-10 w-2 cursor-col-resize transition-colors hover:bg-line-strong focus-visible:bg-line-strong active:bg-line-strong" onPointerDown={drag} onKeyDown={e => { const o = ({ ArrowLeft: 32, ArrowRight: -32 } as Record<string, number>)[e.key]; if (o) { e.preventDefault(); target(width + o); setPanel({}); } }} />;
}
/** Beside the conversation, or in a narrow window on top of it, just under the buttons that open it. */
export function Panel({ overlay = false }) {
  const [, tab] = useTabs(), isNew = useStore(s => s.active === null), title = tab === 'preview' ? T.projectPreview : tab === 'files' ? T.projectFiles : isNew ? T.meet : T.projectTeam, card = useRef<HTMLElement>(null);
  useLayoutEffect(() => { play(card.current, [{ transform: overlay ? 'translateY(-10px)' : 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 }); }, []);
  const close = () => { setPanel({ panel: false }); document.getElementById(`tab-${tab}`)?.focus(); };
  return <LayoutGroup id={overlay ? 'overlay' : 'beside'}><aside ref={card} id="panel" aria-label={title} className="no-drag island @container relative flex h-full min-h-0 flex-col overflow-hidden rounded-[22px]">
    <header className={clsx('flex flex-none items-center gap-1.5 border-b border-line pl-2.5', overlay ? 'h-12 pr-4' : 'drag-region h-16 pr-[136px] short:h-13')}>
      <Hint t={T.collapsePanel}><button type="button" id="collapsePanel" className="icon-btn no-drag" aria-label={T.collapsePanel} title="Ctrl + B" onClick={close}><PanelRightClose size={17} /></button></Hint>
      <h2 className="min-w-0 truncate text-[16px] font-semibold tracking-[-.01em]">{title}</h2>
    </header>
    <div className="min-h-0 flex-1">{tab === 'preview' ? <PanelPreview /> : tab === 'files' ? <Files /> : <div className="h-full overflow-x-hidden overflow-y-auto"><Progress /></div>}</div>
    {/* After the header: Windows takes the areas in element order, so an earlier handle lost to dragging the window. */}
    {!overlay && <ResizeHandle />}
  </aside></LayoutGroup>;
}
