// The list of projects in the sidebar, and under the open project its team and the chats with its agents.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, CalendarClock, Check, FileArchive, FileText, FolderOpen, PencilLine, Pin, PinOff, Search, X } from 'lucide-react';
import { useStore, set, open, remove, files, rename, pin, search, zip, saveConversation, openSettings, openChat } from '../store.ts';
import { forSidebar } from '../order.ts';
import { useVisible } from '../visible.ts';
import { play } from '../motion.ts';
import { simplify } from '../../src/search.ts';
import { activity, capitalize, whenText, stateName, projectStatus, agentState, inRound, T } from '../text.ts';
import { clsx, Menu, Hint, MenuItem, Face, Small, Faces, lookOf } from './primitives.tsx';
import type { ProjectRow as Row } from '../../src/shared/ipc.ts';

function RenameField({ p }: { p: Row }) {
  const r = useRef<HTMLInputElement>(null), finish = useRef(false); useEffect(() => { r.current!.focus(); r.current!.select(); }, []);
  const close = (save: boolean) => { if (finish.current) return; finish.current = true; save ? rename(p.id, r.current!.value) : set({ renaming: null }); };
  return <input ref={r} defaultValue={p.name} maxLength={60} aria-label={T.projectName} className="name-field mx-0.5 my-1.5 block h-10 w-[calc(100%-var(--gap)-5px)] rounded-xl bg-surface px-3 font-medium shadow-[inset_0_0_0_1.5px_var(--ink)] outline-none"
    onBlur={() => close(true)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter'); } }} />;
}
const CONVERSATION = 'flex w-full items-center gap-[11px] rounded-[13px] pr-2.5 pl-1.5 text-left transition-colors', SELECTED = 'bg-raised shadow-[inset_0_0_0_1px_var(--line)] [--base:var(--raised)]';
/** The two lines of a row: who is doing what now. */
const Lines = ({ who, what, className }: { who: string; what: string; className?: string }) => <span className="min-w-0 flex-1"><b className={clsx('block truncate leading-[1.3] font-semibold', className)}>{who}</b><small className="block truncate text-[12.5px] leading-[1.35] text-quiet">{what}</small></span>;
/** Conversations of the open project: the whole team and each agent separately. */
function Conversations({ name }: { name: string }) {
  const projectState = useStore(s => s.state!), { lineup, finished, holder } = projectState, roles = useStore(s => s.roles), chat = useStore(s => s.chat), n = lineup.length, done = lineup.filter(k => finished.includes(k) && holder !== k).length;
  if (n < 2) return null;
  return <ul id="conversations" aria-label={T.chats(name)} className="pr-2.5 pl-1.5">
    <li className="h-[46px]"><button type="button" id="team-chat" className={clsx(CONVERSATION, 'h-11', chat === null ? SELECTED : 'hover:bg-tint')} aria-current={chat === null || undefined} onClick={() => openChat(null)}>
      <span className="faces grid w-[30px] flex-none grid-cols-[15px_15px] place-content-center" aria-hidden="true">{lineup.slice(0, n > 4 ? 3 : 4).map(k => <Small key={k} k={k} size={15} />)}{n > 4 && <span className="rest grid place-items-center text-[11px] leading-none text-quiet">+{n - 3}</span>}</span>
      <Lines who={T.wholeTeam} what={done >= n ? T.allStages : T.stages(done, n)} />
    </button></li>
    {lineup.map(k => { const a = inRound(projectState, k), state = a?.state ?? 'waiting', chosenOne = chat === k, now = capitalize(activity(a?.now)), icon = state === 'working' ? <span className="dots"><i /><i /><i /></span> : state === 'asks' ? <span className="rounded-full bg-solid px-2 text-[12px] font-semibold text-on-solid">{T.state.asks}</span> : finished.includes(k) && holder !== k ? <Check size={15} strokeWidth={2.6} className="text-good" /> : null; return <li key={k} className={`ag-${k} group/a relative h-[42px]`}>
      <button type="button" className={clsx('chat-row h-full', CONVERSATION, chosenOne ? SELECTED : 'hover:bg-tint')} data-k={k} aria-current={chosenOne || undefined} aria-label={T.agentCard(roles[k]!.name, stateName(projectState, k))} aria-description={now || undefined} onClick={() => openChat(k)}>
        <Face k={k} size={30} state={agentState(projectState, k)} now={a?.now} /><Lines who={roles[k]!.name} what={now} className="text-at" />
        {/* Without an icon the space on the right appears only for the pencil, so the text has the full width. A former agent has no pencil, so its icon stays. */}
        {(icon || !roles[k]!.deleted) && <span className={clsx('flex-none items-center', !roles[k]!.deleted && 'group-hover/a:invisible group-focus-within/a:invisible', icon ? 'flex' : 'hidden w-[15px] group-hover/a:flex group-focus-within/a:flex')}>{icon}</span>}
      </button>
      {!roles[k]!.deleted && <Hint t={T.editAgent} side="right"><button type="button" className="edit icon-btn absolute! top-1/2 right-1 size-7! -translate-y-1/2 opacity-0 group-hover/a:opacity-100 focus-visible:opacity-100" aria-label={`${T.editAgent}: ${roles[k]!.name}`} onClick={() => openSettings('team', k)}><PencilLine size={14} /></button></Hint>}
    </li>; })}
  </ul>;
}
/** Heights of the rows in pixels. The list counts with them instead of measuring, so the components below must keep to them. */
const ROW = 54, FOUND = 20, cardHeight = (agents: number) => 56 + 14 + (agents > 1 ? 46 + 42 * agents : 0);
/** The card of a project that has no conversation yet. */
const DRAFT = cardHeight(1);
/** The space above the first row: the hollow corner of a card needs it. */
const ABOVE = 16;
const lineupOf = (p: Row) => p.lineup ?? ['planner'];
/** The island reaches out to the chosen row: its background comes from the right and the content after it. Nothing slides while the window is still opening. */
let settled = false; const slideOut = (card: HTMLElement | null) => { if (!settled || !card) return; play(card.previousElementSibling, [{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); play(card, [{ transform: 'translateX(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 50 }); };
const Tongue = () => <span className="tongue of-card" aria-hidden="true" />;
const HIDES = 'flex-none text-quiet group-hover:invisible';
/** One project. The open one is a card with its conversations. Everything comes ready from the list, as plain values, so the row draws again only when something about this project changes. `look`: the picture of its team. */
const ProjectRow = memo(function ProjectRow({ p, found, active, status: t, look, isNew, editing }: { p: Row; found: string | null; active: boolean; status: string; look: string; isNew: boolean; editing: boolean }) {
  const card = useRef<HTMLDivElement>(null); useLayoutEffect(() => { if (active) slideOut(card.current); }, [active]);
  const [menu, setMenu] = useState<boolean | null>(null), change = useRef(false), lineup = lineupOf(p), hides = clsx(HIDES, menu && 'invisible');
  // A menu is heavy and rows come and go while scrolling, so a row gets it only when someone first asks for it. Until then the button is plain.
  const dots = <button type="button" className={clsx('more-btn icon-btn absolute! size-7! opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100', active ? 'top-2 right-2.5' : 'top-0.5 right-4.5')} aria-label={T.options(p.name)} aria-haspopup="menu"
    {...(menu === null && { onPointerDown: (e: PointerEvent) => { if (e.button === 0) { e.preventDefault(); setMenu(true); } }, onKeyDown: (e: KeyboardEvent) => { if (['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); setMenu(true); } } })}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg></button>;
  return <>{active && <Tongue />}<div ref={card} className={clsx('group relative', active && '[--base:var(--surface)]')} onContextMenu={e => { if (editing) return; e.preventDefault(); setMenu(true); }}>
    {editing ? <RenameField p={p} /> : <><button type="button" className={clsx('project-row block rounded-[14px] pl-3 text-left transition-colors', active ? 'min-h-14 w-full pt-[9px] pr-4 -outline-offset-3!' : 'min-h-[52px] w-[calc(100%-var(--gap)-1px)] pt-1.5 pr-3 hover:bg-tint')} data-id={p.id} aria-current={active || undefined} aria-label={isNew ? `${p.name}, ${t}, ${T.newLabel}` : undefined} title={p.name} onClick={() => open(p.id)}>
      <span className="flex items-baseline gap-2 leading-[1.35]"><b className={clsx('min-w-0 flex-1 truncate', active ? 'text-[16px] font-semibold' : 'font-medium')}>{p.name}</b>{p.routines?.some(r => r.enabled) && <CalendarClock size={12} role="img" aria-label={T.hasRoutines} className={`has-routines self-center ${hides}`} />}{p.pinned && <Pin size={12} role="img" aria-label={T.pinned} className={`pinned self-center ${hides}`} />}<time className={`text-xs tabular-nums ${hides}`}>{whenText(p.changedAt)}</time></span>
      {found ? <small className="found mt-px line-clamp-2 text-[12.5px] leading-[1.45] text-quiet">{found}</small> : <span className="mt-px flex items-center gap-2"><small className={clsx('min-w-0 flex-1 truncate text-[12.5px]', p.asks ? 'font-semibold text-ink' : p.who ? `ag-${p.who} text-at` : 'text-quiet')}>{t}</small>
        {isNew && <i className="size-2 rounded-full bg-ink" />}
        {!(active && lineup.length > 1) && (p.who ? <span className="flex">{lineup.map((k, i) => (p.who === k ? <Face key={k} k={k} size={18} state={p.asks ? 'asks' : 'working'} className={clsx(i && '-ml-1')} /> : <Small key={k} k={k} size={18} className={clsx(i && '-ml-1', p.phase === 'work' && 'opacity-40')} />))}</span> : <Faces look={look} n={lineup.length} size={18} className={clsx(p.phase === 'work' && 'opacity-40')} />)}</span>}
    </button>
    {menu === null ? dots : <Menu open={menu} onOpenChange={setMenu} trigger={dots} onCloseAutoFocus={e => { if (change.current) { e.preventDefault(); change.current = false; set({ renaming: p.id }); } }}>
      <MenuItem id="menuRename" Icon={PencilLine} onSelect={() => { change.current = true; }}>{T.changeName}</MenuItem><MenuItem id="menuPin" Icon={p.pinned ? PinOff : Pin} onSelect={() => pin(p.id)}>{p.pinned ? T.unpin : T.pin}</MenuItem><MenuItem id="menuRoutines" Icon={CalendarClock} onSelect={() => set({ routinesOfProject: p.id })}>{T.routines}</MenuItem><MenuItem id="menuFiles" Icon={FolderOpen} onSelect={() => files(p.id)}>{T.showFiles}</MenuItem><MenuItem id="menuZip" Icon={FileArchive} onSelect={() => zip(p.id)}>{T.saveZip}</MenuItem><MenuItem id="menuConversation" Icon={FileText} onSelect={() => saveConversation(p.id)}>{T.saveConversation}</MenuItem><MenuItem id="menuDelete" Icon={Archive} onSelect={() => remove(p.id)}>{T.deleteProject}</MenuItem>
    </Menu>}</>}
    {active && <Conversations name={p.name} />}
  </div></>;
});
/** A new project has no row yet, so until its first message this card stands at the top of the list. */
function Draft() { const card = useRef<HTMLDivElement>(null); useLayoutEffect(() => slideOut(card.current), []); return <><Tongue /><div ref={card} id="draft" className="relative h-14 pt-[9px] pr-4 pl-3"><b className="block truncate text-[16px] leading-[1.35] font-semibold">{T.newProject}</b><small className="mt-px block truncate text-[12.5px] text-quiet">{T.noNameYet}</small></div></>; }
/** The list with the search field above it. Only the rows in view exist, and also the open project and the one being renamed, so that scrolling away loses neither the focus nor the typed name. Its scroll bar is on the left, so that the open project can join the island on the right. */
export function ProjectList() {
  const projects = useStore(s => s.projects), q = useStore(s => s.search), inContent = useStore(s => s.found), active = useStore(s => (s.view === 'project' ? s.active : null)), isNew = useStore(s => s.view === 'project' && s.active === null), agents = useStore(s => s.state?.lineup.length ?? 1), renaming = useStore(s => s.renaming), roles = useStore(s => s.roles), unread = useStore(s => s.unread), box = useRef<HTMLDivElement>(null), all = useMemo(() => forSidebar(projects), [projects]), wantedText = simplify(q.trim());
  const list = useMemo(() => all.map(p => ({ p, found: !wantedText || simplify(p.name).includes(wantedText) ? null : inContent[p.id] })).filter((x): x is { p: Row; found: string | null } => x.found !== undefined), [all, wantedText, inContent]), draft = isNew && !wantedText ? 1 : 0;
  const heights = useMemo(() => [...(draft ? [DRAFT] : []), ...list.map(({ p, found }) => (p.id === active ? cardHeight(agents) : ROW) + (found ? FOUND : 0))], [list, active, agents, draft]), v = useVisible(box, heights), at = list.findIndex(x => x.p.id === active) + draft;
  // The project just opened moves into view.
  useLayoutEffect(() => { const e = box.current!; if (draft) { e.scrollTop = 0; return; } if (at < 0) return; const top = v.tops[at]!, bottom = v.tops[at + 1]! + ABOVE; if (top < e.scrollTop) e.scrollTop = top; else if (bottom > e.scrollTop + e.clientHeight) e.scrollTop = Math.min(top, bottom - e.clientHeight); }, [active, draft]);
  useEffect(() => { const t = setTimeout(() => { settled = true; }, 600); return () => clearTimeout(t); }, []);
  return <>
    <div className="relative mr-(--gap) mb-1 ml-3 min-h-2.5 flex-none text-quiet">{(all.length >= 5 || q) && <><Search size={15} className="pointer-events-none absolute top-[19px] left-3" /><input id="search" type="text" role="searchbox" autoComplete="off" spellCheck={false} maxLength={80} value={q} placeholder={T.search} aria-label={T.searchHint} title="Ctrl + K" className="mt-2.5 block h-8 w-full rounded-full bg-tint pr-9 pl-9 text-[13.5px] text-ink outline-none placeholder:text-quiet focus-visible:shadow-[inset_0_0_0_1.5px_var(--ink)]" onChange={e => search(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && q) { e.stopPropagation(); search(''); } else if (e.key === 'Enter' && wantedText && list[0]) { e.preventDefault(); search(''); open(list[0].p.id); } }} />{q && <button type="button" id="searchClear" aria-label={T.clear} className="icon-btn absolute! top-3 right-0.5 size-7!" onClick={() => { search(''); document.getElementById('search')!.focus(); }}><X size={14} /></button>}</>}</div>
    <div ref={box} className="list-box on-left -mr-px min-h-0 flex-1 pt-4" onScroll={v.onScroll}>
      {(list.length > 0 || draft > 0) && <ul id="projects" className="relative" aria-label={T.projects} style={{ height: v.total }}>{draft > 0 && <li key="draft" className="list-row is-open" style={{ height: DRAFT }}><Draft /></li>}{list.map(({ p, found }, n) => { const i = n + draft; return ((i >= v.first && i < v.last) || i === at || p.id === renaming) && <li key={p.id} className={clsx('list-row', p.id === active && 'is-open')} aria-setsize={list.length} aria-posinset={n + 1} style={{ transform: `translateY(${v.tops[i]}px)`, height: heights[i] }}><ProjectRow p={p} found={found} active={p.id === active} status={projectStatus(p, roles)} look={lookOf(roles, lineupOf(p))} isNew={!!unread[p.id]} editing={p.id === renaming} /></li>; })}</ul>}
      {!list.length && <p id="noProjects" role="status" className="py-2 pr-5 pl-3 text-[13.5px] text-pretty text-quiet">{wantedText ? T.notFound : T.noProjects}</p>}
    </div></>;
}
/** A short message above the footer of the left column. The same one shows in the settings. */
export const Toast = () => { const toast = useStore(s => s.toast); return <AnimatePresence>{toast && <motion.div key={toast.text} id="notify" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mx-2 mb-2 flex items-center gap-3 rounded-2xl bg-solid px-4 py-3 text-[13.5px] leading-snug text-on-solid"><span className="min-w-0 flex-1 selectable">{toast.text}</span>{toast.undo && <button type="button" id="undo" className="flex-none font-semibold underline underline-offset-4" onClick={toast.undo}>{toast.label ?? T.undo}</button>}</motion.div>}</AnimatePresence>; };
