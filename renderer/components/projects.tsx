// The left column: projects, and under the open project its team and the chats with its agents.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, CalendarClock, Check, Ellipsis, FileArchive, FileText, FolderOpen, PencilLine, Pin, PinOff, Plus, Search, Settings, X } from 'lucide-react';
import { useStore, set, open, newProject, remove, files, rename, pin, searchConversations, restoreItem, zip, saveConversation, openSettings, openChat } from '../store.ts';
import { forSidebar } from '../order.ts';
import { simplify } from '../../src/search.ts';
import { activity, capitalize, whenText, stateName, projectStatus, agentState, inRound, T } from '../text.ts';
import { clsx, Menu, Modal, Hint, MenuItem, Face, Small } from './primitives.tsx';
import { Wordmark, LogoMark } from './logo.tsx';
import { VersionCard } from './update.tsx';
import { RoutineCard, Routines } from './routines.tsx';
import type { ProjectRow as Row } from '../../src/shared/ipc.ts';

function RenameField({ p }: { p: Row }) {
  const r = useRef<HTMLInputElement>(null), finish = useRef(false); useEffect(() => { r.current!.focus(); r.current!.select(); }, []);
  const close = (save: boolean) => { if (finish.current) return; finish.current = true; save ? rename(p.id, r.current!.value) : set({ renaming: null }); };
  return <input ref={r} defaultValue={p.name} maxLength={60} aria-label={T.projectName} className="name-field my-1 h-10 w-full rounded-xl bg-surface px-3 font-medium shadow-[inset_0_0_0_1.5px_var(--ink)] outline-none"
    onBlur={() => close(true)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter'); } }} />;
}
const CONVERSATION = 'flex w-full items-center gap-[11px] rounded-[14px] px-2 py-[7px] text-left transition-colors', SELECTED = 'bg-raised shadow-[inset_0_0_0_1px_var(--line)] [--base:var(--raised)]';
/** The two lines of a row: who is doing what now. */
const Lines = ({ who, what, className, wrap = false }: { who: string; what: string; className?: string; wrap?: boolean }) => <span className="min-w-0 flex-1"><b className={clsx('block truncate leading-[1.3] font-semibold', className)}>{who}</b><small className={clsx('text-[12.5px] leading-[1.35] text-quiet', wrap ? 'line-clamp-2' : 'block truncate')}>{what}</small></span>;
/** Conversations of the open project: the whole team and each agent separately. */
function Conversations({ name }: { name: string }) {
  const projectState = useStore(s => s.state!), { lineup, finished, holder } = projectState, roles = useStore(s => s.roles), chat = useStore(s => s.chat), n = lineup.length;
  if (n < 2) return null;
  return <ul id="conversations" aria-label={T.chats(name)} className="mt-2.5 grid grid-cols-[minmax(0,1fr)] gap-0.5">
    <li><button type="button" id="team-chat" className={clsx(CONVERSATION, chat === null ? SELECTED : 'hover:bg-tint')} aria-current={chat === null || undefined} onClick={() => openChat(null)}>
      <span className="faces grid size-[34px] flex-none grid-cols-[16px_16px] place-content-center gap-px" aria-hidden="true">{lineup.slice(0, n > 4 ? 3 : 4).map(k => <Small key={k} k={k} size={16} />)}{n > 4 && <span className="rest grid place-items-center text-[11px] leading-none text-quiet">+{n - 3}</span>}</span>
      <Lines wrap who={T.wholeTeam} what={T.teamSize(n, lineup.filter(k => finished.includes(k) && holder !== k).length)} />
    </button></li>
    {lineup.map(k => { const a = inRound(projectState, k), state = a?.state ?? 'waiting', chosenOne = chat === k, now = capitalize(activity(a?.now)), icon = state === 'working' ? <span className="dots"><i /><i /><i /></span> : state === 'asks' ? <span className="rounded-full bg-solid px-2 text-[12px] font-semibold text-on-solid">{T.state.asks}</span> : finished.includes(k) && holder !== k ? <Check size={15} strokeWidth={2.6} className="text-good" /> : null; return <li key={k} className={`ag-${k} group/a relative`}>
      <button type="button" className={clsx('chat-row', CONVERSATION, chosenOne ? SELECTED : 'hover:bg-tint')} data-k={k} aria-current={chosenOne || undefined} aria-label={T.agentCard(roles[k]!.name, stateName(projectState, k))} aria-description={now || undefined} onClick={() => openChat(k)}>
        <Face k={k} size={34} state={agentState(projectState, k)} now={a?.now} /><Lines who={roles[k]!.name} what={now} className="text-at" />
        {/* Without an icon the space on the right appears only for the pencil, so the text has the full width. A former agent has no pencil, so its icon stays. */}
        {(icon || !roles[k]!.deleted) && <span className={clsx('flex-none items-center', !roles[k]!.deleted && 'group-hover/a:invisible group-focus-within/a:invisible', icon ? 'flex' : 'hidden w-[15px] group-hover/a:flex group-focus-within/a:flex')}>{icon}</span>}
      </button>
      {!roles[k]!.deleted && <Hint t={T.editAgent} side="right"><button type="button" className="edit icon-btn absolute! top-1/2 right-1 size-7! -translate-y-1/2 opacity-0 group-hover/a:opacity-100 focus-visible:opacity-100" aria-label={`${T.editAgent}: ${roles[k]!.name}`} onClick={() => openSettings('team', k)}><PencilLine size={14} /></button></Hint>}
    </li>; })}
  </ul>;
}
function ProjectRow({ p, found }: { p: Row; found: string | null | undefined }) {
  const roles = useStore(s => s.roles), active = useStore(s => s.active === p.id), isNew = useStore(s => !!s.unread[p.id]), editing = useStore(s => s.renaming === p.id), [menu, setMenu] = useState(false), change = useRef(false);
  if (editing) return <li><RenameField p={p} /></li>;
  const t = projectStatus(p, roles), lineup = p.lineup ?? ['planner'];
  return <motion.li layout="position" className={clsx('group relative', active && 'island mb-1.5 rounded-[18px] px-2 pt-3.5 pb-2 [--base:var(--surface)]')} onContextMenu={e => { e.preventDefault(); setMenu(true); }}>
    <button type="button" className={clsx('project-row block w-full text-left transition-colors', active ? 'rounded-xl px-2' : 'rounded-[18px] px-4 py-2.5 hover:bg-surface')} data-id={p.id} aria-current={active || undefined} aria-label={isNew ? `${p.name}, ${t}, ${T.newLabel}` : undefined} title={p.name} onClick={() => open(p.id)}>
      <span className="flex items-baseline gap-2"><b className={clsx('min-w-0 flex-1 truncate', active ? 'text-[16px] font-semibold' : 'font-medium')}>{p.name}</b>{p.routines?.some(r => r.enabled) && <CalendarClock size={12} role="img" aria-label={T.hasRoutines} className="has-routines flex-none self-center text-quiet group-hover:invisible group-has-[.more-btn[data-state=open]]:invisible" />}{p.pinned && <Pin size={12} role="img" aria-label={T.pinned} className="pinned flex-none self-center text-quiet group-hover:invisible group-has-[.more-btn[data-state=open]]:invisible" />}<time className="text-xs text-quiet group-hover:invisible group-has-[.more-btn[data-state=open]]:invisible">{whenText(p.changedAt)}</time></span>
      {found ? <small className="found mt-1 line-clamp-2 text-[13px] leading-snug text-quiet">{found}</small> : <span className="mt-1 flex items-center gap-2"><small className={clsx('min-w-0 flex-1 truncate text-[13px]', p.asks ? 'font-semibold text-ink' : p.who ? `ag-${p.who} text-at` : 'text-quiet')}>{t}</small>
        {isNew && <i className="size-2 rounded-full bg-ink" />}
        {!(active && lineup.length > 1) && <span className="flex">{lineup.map((k, i) => (p.who === k ? <Face key={k} k={k} size={18} state={p.asks ? 'asks' : 'working'} className={clsx(i && '-ml-1')} /> : <Small key={k} k={k} size={18} className={clsx(i && '-ml-1', p.phase === 'work' && 'opacity-40')} />))}</span>}</span>}
    </button>
    <Menu open={menu} onOpenChange={setMenu} onCloseAutoFocus={e => { if (change.current) { e.preventDefault(); change.current = false; set({ renaming: p.id }); } }}
      trigger={<button type="button" className={clsx('more-btn icon-btn absolute! right-2.5 size-7! opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100', active ? 'top-3' : 'top-1.5')} aria-label={T.options(p.name)}><Ellipsis size={17} /></button>}>
      <MenuItem id="menuRename" Icon={PencilLine} onSelect={() => { change.current = true; }}>{T.changeName}</MenuItem><MenuItem id="menuPin" Icon={p.pinned ? PinOff : Pin} onSelect={() => pin(p.id)}>{p.pinned ? T.unpin : T.pin}</MenuItem><MenuItem id="menuRoutines" Icon={CalendarClock} onSelect={() => set({ routinesOfProject: p.id })}>{T.routines}</MenuItem><MenuItem id="menuFiles" Icon={FolderOpen} onSelect={() => files(p.id)}>{T.showFiles}</MenuItem><MenuItem id="menuZip" Icon={FileArchive} onSelect={() => zip(p.id)}>{T.saveZip}</MenuItem><MenuItem id="menuConversation" Icon={FileText} onSelect={() => saveConversation(p.id)}>{T.saveConversation}</MenuItem><MenuItem id="menuDelete" Icon={Archive} onSelect={() => remove(p.id)}>{T.deleteProject}</MenuItem>
    </Menu>
    {active && <Conversations name={p.name} />}
  </motion.li>;
}
const FOOTER = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-quiet hover:bg-tint hover:text-ink';
/** A short message above the footer of the left column. The same one shows in the settings. */
export const Toast = () => { const toast = useStore(s => s.toast); return <AnimatePresence>{toast && <motion.div key={toast.text} id="notify" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mx-2 mb-2 flex items-center gap-3 rounded-2xl bg-solid px-4 py-3 text-[13.5px] leading-snug text-on-solid"><span className="min-w-0 flex-1 selectable">{toast.text}</span>{toast.undo && <button type="button" id="undo" className="flex-none font-semibold underline underline-offset-4" onClick={toast.undo}>{toast.label ?? T.undo}</button>}</motion.div>}</AnimatePresence>; };
export function Projects() {
  const all = forSidebar(useStore(s => s.projects)), [q, setQ] = useState(''), [inContent, setInContent] = useState<Record<string, string>>({}), wantedText = simplify(q.trim()), archive = useStore(s => s.archive), opened = useStore(s => s.archiveOpen), empty = useStore(s => s.active === null);
  // The window searches names at once; the main process searches conversations a moment after the last letter.
  useEffect(() => { if (wantedText.length < 2) return setInContent({}); let live = true; const t = setTimeout(() => searchConversations(q).then(w => { if (live) setInContent(w); }), 150); return () => { live = false; clearTimeout(t); }; }, [wantedText]);
  const inName = (p: Row) => simplify(p.name).includes(wantedText), list = wantedText ? all.filter(p => inName(p) || inContent[p.id]) : all, hasField = all.length >= 5 || q;
  return <aside className="flex min-h-0 flex-col [--base:var(--backdrop)]">
    <header className="drag-region flex h-13 flex-none items-center gap-2.5 px-4"><LogoMark /><h1><Wordmark /></h1></header>
    <div className="px-3 pt-1 pb-3"><button type="button" id="newProject" className="btn on-backdrop w-full" aria-pressed={empty} onClick={newProject}><Plus size={17} />{T.newProject}</button></div>
    {hasField && <div className="relative mx-3 mb-2 text-quiet"><Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" /><input id="search" type="text" role="searchbox" autoComplete="off" spellCheck={false} maxLength={80} value={q} placeholder={T.search} aria-label={T.searchHint} title="Ctrl + K" className="h-9 w-full rounded-full bg-tint pr-9 pl-9 text-[13.5px] text-ink outline-none placeholder:text-quiet focus-visible:shadow-[inset_0_0_0_1.5px_var(--ink)]" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && q) { e.stopPropagation(); setQ(''); } else if (e.key === 'Enter' && wantedText && list[0]) { e.preventDefault(); setQ(''); open(list[0].id); } }} />{q && <button type="button" id="searchClear" aria-label={T.clear} className="icon-btn absolute! top-1/2 right-1 size-7! -translate-y-1/2" onClick={() => { setQ(''); document.getElementById('search')!.focus(); }}><X size={14} /></button>}</div>}
    <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label={T.projects}>
      {list.length ? <ul id="projects" className="grid grid-cols-[minmax(0,1fr)] gap-0.5">{list.map(p => <ProjectRow key={p.id} p={p} found={wantedText && !inName(p) ? inContent[p.id] : null} />)}</ul> : <p id="noProjects" role="status" className="px-3 py-2 text-quiet">{wantedText ? T.notFound : T.noProjects}</p>}
    </nav>
    <Toast />
    <RoutineCard />
    <VersionCard />
    <footer className="flex-none border-t border-line p-2">
      {archive.length > 0 && <button type="button" id="showArchive" className={FOOTER} onClick={() => set({ archiveOpen: true })}><Archive size={16} />{T.archive}<span className="ml-auto text-[13px] tabular-nums">{archive.length}</span></button>}
      <button type="button" id="showSettings" className={FOOTER} title="Ctrl + ," onClick={() => openSettings('general')}><Settings size={16} />{T.settings}</button>
    </footer>
    <Routines />
    <Modal id="archive" open={opened} onOpenChange={o => set({ archiveOpen: o })} title={T.deletedTitle} description={T.deletedHint}>
      <ul id="archiveList" className="mt-4 -mr-3 min-h-0 overflow-y-auto pr-3">{archive.map(p => <li key={p.archive} className="flex items-center gap-4 border-t border-line py-2.5"><span className="min-w-0 flex-1"><b className="block truncate font-medium">{p.name}</b><small className="text-[13px] text-quiet">{T.deleted(whenText(p.deletedAt))}</small></span><button type="button" className="btn small" aria-label={T.restoreWhat(p.name)} onClick={() => restoreItem(p.archive)}>{T.restoreItem}</button></li>)}</ul>
    </Modal>
  </aside>;
}
