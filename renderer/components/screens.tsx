// The screens of the sections: all projects, all routines and all skills. They cover the conversation, which stays underneath with its text and its place.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Archive, FolderGit2, FolderPlus, Plus, type LucideIcon } from 'lucide-react';
import { useStore, set, open, openRoutines, addSkill, restoreItem, setRoutine } from '../store.ts';
import { forSidebar } from '../order.ts';
import { useVisible } from '../visible.ts';
import { play } from '../motion.ts';
import { dayPart, ofToday, placeStops } from '../day.ts';
import { simplify } from '../../src/search.ts';
import { projectStatus, whenText, T } from '../text.ts';
import { agentIcon, clsx, Face, Faces, FIELD, lookOf, Menu, MenuItem, Modal, Small, Toggle } from './primitives.tsx';
import { atTime, routineWhen } from './routines.tsx';
import { SettingsScreen } from './settings.tsx';
import { SkillContent, type AnySkill } from './skill-content.tsx';
import { WebSkillWindow } from './web-skill.tsx';
import type { AgentKey } from '../../src/shared/agents.ts';
import type { Routine } from '../../src/shared/conversation.ts';
import type { ProjectRow } from '../../src/shared/ipc.ts';
import type { ProjectFilter, View } from '../types.ts';

const Title = ({ name, about, children }: { name: string; about?: string; children?: ReactNode }) => <header className="mb-6 flex flex-none flex-wrap items-end gap-x-2 gap-y-3"><div className="flex-[1_1_300px]"><h2 className="text-[28px] leading-[1.15] font-semibold tracking-[-.03em]">{name}</h2>{about && <p className="mt-1.5 max-w-[60ch] text-pretty text-quiet">{about}</p>}</div>{children}</header>;
const SCREEN = 'min-h-0 flex-1 px-[clamp(28px,4vw,64px)] pt-2', LINE = 'flex min-h-[66px] items-center gap-4 border-t border-line py-2.5', EMPTY = 'py-6 text-[15px] text-pretty text-quiet';

const ROW = 68, FILTERS: [ProjectFilter, (p: ProjectRow) => boolean][] = [['all', () => true], ['working', p => p.phase === 'work' && !p.asks], ['asks', p => !!p.asks]];
function AllProjects() {
  const projects = useStore(s => s.projects), archive = useStore(s => s.archive), filter = useStore(s => s.filter), roles = useStore(s => s.roles), q = simplify(useStore(s => s.search).trim()), found = useStore(s => s.found), box = useRef<HTMLDivElement>(null), all = useMemo(() => forSidebar(projects), [projects]), deleted = filter === 'deleted';
  const names = { all: T.filterAll, working: T.filterWorking, asks: T.filterAsks, deleted: T.filterDeleted }, counts = { ...Object.fromEntries(FILTERS.map(([k, test]) => [k, all.filter(test).length])), deleted: archive.length } as Record<ProjectFilter, number>;
  const list = useMemo(() => (deleted ? archive.filter(p => !q || simplify(p.name).includes(q)).map(p => ({ id: p.archive, gone: p, p: null })) : all.filter(p => FILTERS.find(([k]) => k === filter)![1](p) && (!q || simplify(p.name).includes(q) || found[p.id] !== undefined)).map(p => ({ id: p.id, gone: null, p }))), [all, archive, filter, q, found]), v = useVisible(box, useMemo(() => list.map(() => ROW), [list]));
  useLayoutEffect(() => { box.current!.scrollTop = 0; }, [filter]);
  return <div className={`${SCREEN} flex flex-col`}><Title name={T.projects} {...(deleted && { about: T.deletedHint })}>
    <div role="group" aria-label={T.showWhich} className="flex flex-wrap gap-1">{(Object.keys(names) as ProjectFilter[]).map(k => <button key={k} type="button" id={`filter-${k}`} className="pill" aria-pressed={filter === k} onClick={() => set({ filter: k })}>{k === 'deleted' && <Archive size={15} />}{names[k]}{counts[k] > 0 && <small>{counts[k]}</small>}</button>)}</div></Title>
    <div ref={box} className="list-box -mx-3.5 min-h-0 flex-1" onScroll={v.onScroll}>{list.length ? <ul id={deleted ? 'archiveList' : 'allProjects'} className="relative" aria-label={deleted ? T.deletedTitle : T.projects} style={{ height: v.total + 16 }}>{list.slice(v.first, v.last).map(({ id, p, gone }, j) => <li key={id} className="list-row" aria-setsize={list.length} aria-posinset={v.first + j + 1} style={{ transform: `translateY(${v.tops[v.first + j]}px)`, height: ROW }}>
      {p ? <button type="button" className="wide-row flex h-16 w-full items-center gap-4.5 rounded-2xl px-3.5 text-left -outline-offset-3! transition-colors hover:bg-tint" data-id={p.id} onClick={() => open(p.id)}>
        <span className="w-[130px] flex-none">{p.who ? <Face k={p.who} size={30} state={p.asks ? 'asks' : 'working'} /> : <Faces look={lookOf(roles, p.lineup ?? ['planner'])} n={p.lineup?.length ?? 1} size={30} />}</span>
        <span className="min-w-0 flex-1"><b className="block truncate leading-[1.3] font-semibold">{p.name}</b><small className={clsx('block truncate text-[13.5px]', p.asks ? 'font-semibold text-ink' : p.who ? `ag-${p.who} text-at` : 'text-quiet')}>{projectStatus(p, roles)}</small></span><time className="flex-none text-[13px] text-quiet tabular-nums">{whenText(p.changedAt)}</time></button>
        : <div className="flex h-16 items-center gap-4.5 px-3.5"><span className="min-w-0 flex-1"><b className="block truncate leading-[1.3] font-semibold">{gone.name}</b><small className="block truncate text-[13.5px] text-quiet">{T.deleted(whenText(gone.deletedAt))}</small></span><button type="button" className="btn small" aria-label={T.restoreWhat(gone.name)} onClick={() => restoreItem(gone.archive)}>{T.restoreItem}</button></div>}</li>)}</ul> : <p className={`${EMPTY} px-3.5`}>{q ? T.notFound : filter === 'all' ? T.noProjects : T.filterEmpty}</p>}</div></div>;
}
/** Whose face stands for a project: the first one after the Planner, who is in every team. */
const faceOf = (p: ProjectRow) => p.lineup?.find(k => k !== 'planner') ?? 'planner';
/** The day from left to right with the agents at the hours of today's routines. It moves on once a minute. */
function DayLine({ list }: { list: RoutineOf[] }) {
  const [now, setNow] = useState(Date.now), [width, setWidth] = useState(0), line = useRef<HTMLDivElement>(null), x = dayPart(now) * width;
  useEffect(() => { const t = setTimeout(() => setNow(Date.now()), 60_050 - Date.now() % 60_000); return () => clearTimeout(t); }, [now]);
  useLayoutEffect(() => { const e = line.current!, see = () => setWidth(e.clientWidth), o = new ResizeObserver(see); see(); o.observe(e); return () => o.disconnect(); }, []);
  const today = useMemo(() => ofToday(list.map(({ p, r }) => ({ ...r, p })), now), [list, now]), stops = useMemo(() => placeStops(today, width), [today, width]), high = stops.some(s => s.row), letters = /[a-z]/i.test(atTime('12:00'));
  // The line fills up to this moment and the agents come up one after another, as the time passes them. Only once, when the screen opens.
  const shown = useRef(false); useLayoutEffect(() => { if (shown.current || !width) return; shown.current = true; const e = line.current!; play(e.querySelector('.past'), [{ transform: 'scaleX(0)' }, { transform: `scaleX(${dayPart(now)})` }], { duration: 620 }); for (const f of e.querySelectorAll<HTMLElement>('.stop')) play(f.firstElementChild, [{ transform: 'translateY(14px) scale(.8)', opacity: 0 }, { transform: 'none' }], { duration: 300, delay: 60 + Number(f.dataset.at) * 420, easing: 'cubic-bezier(.3,1.25,.5,1)' }); }, [width]);
  return <div id="dayLine" className="mb-7 px-8 pb-7" style={{ paddingTop: high ? 128 : 66 }} role="img" aria-label={today.length ? T.dayLine(today.map(({ r }) => atTime(r.time)).join(', ')) : T.dayEmpty}>
    <div ref={line} className="relative h-1 rounded-full bg-line-strong"><i className="past absolute inset-0 origin-left rounded-full bg-quiet" style={{ transform: `scaleX(${dayPart(now)})` }} />
      {stops.map(({ r, at, x, row, more }) => <span key={r.p.id + r.id} className="stop absolute bottom-0" data-at={at} data-row={row} style={{ transform: `translateX(${x}px)` }}><span className={clsx('absolute bottom-1 left-0 -ml-6 grid w-12 origin-bottom justify-items-center gap-3', !r.enabled && 'opacity-45')} style={row ? { bottom: 66 } : undefined}><small className="text-[12.5px] leading-none font-semibold whitespace-nowrap tabular-nums">{atTime(r.time)}{more > 0 && ` +${more}`}</small><Small k={faceOf(r.p)} size={32} /></span></span>)}
      {stops.map(({ r, at }) => <i key={r.p.id + r.id} className="absolute top-0 h-1 w-0.5 bg-surface" style={{ left: at * width - 1 }} />)}
      {!today.length && width > 0 && <span className="absolute inset-x-0 bottom-5 text-center text-[13.5px] text-quiet">{T.dayEmpty}</span>}
      <span className="absolute -top-[5px] left-0 h-3.5 w-0.5 rounded-full bg-ink" style={{ transform: `translateX(${x - 1}px)` }}><small className="absolute top-5 -left-7 w-14 text-center text-[12.5px] leading-none font-semibold">{T.nowMark}</small></span>
      {[0, 6, 12, 18, 24].map(h => Math.abs(h / 24 * width - x) > (letters ? 58 : 44) && <small key={h} className="absolute top-[15px] -ml-8 w-16 text-center text-[12.5px] leading-none text-quiet tabular-nums" style={{ left: `${h / 24 * 100}%` }}>{h === 24 && !letters ? '24:00' : atTime(`${h % 24}:00`)}</small>)}</div></div>;
}
interface RoutineOf { p: ProjectRow; r: Routine }
/** A new routine belongs to one project, so with more of them the window asks which one. */
function NewRoutine() {
  const projects = useStore(s => s.projects), all = useMemo(() => forSidebar(projects), [projects]), [asking, setAsking] = useState(false), [q, setQ] = useState(''), typed = simplify(q.trim()), found = all.filter(p => simplify(p.name).includes(typed)), choose = (id: string) => { setAsking(false); openRoutines(id, 'fresh'); };
  if (!all.length) return null;
  return <><button type="button" id="addRoutine" className="btn primary" onClick={() => { if (all.length === 1) return choose(all[0]!.id); setQ(''); setAsking(true); }}><Plus size={16} />{T.routineNew}</button>
    <Modal id="routineWhere" open={asking} onOpenChange={setAsking} title={T.routineWhere} description={T.routineWhereHint}>{all.length > 7 && <input className={`${FIELD} mt-4 flex-none`} autoFocus autoComplete="off" value={q} placeholder={T.search} aria-label={T.search} onChange={e => setQ(e.target.value)} />}
      <ul className="-mx-2 mt-3 min-h-0 overflow-y-auto">{found.slice(0, 40).map(p => <li key={p.id}><button type="button" className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left -outline-offset-3! hover:bg-tint" data-id={p.id} onClick={() => choose(p.id)}><Small k={faceOf(p)} size={28} /><span className="min-w-0 flex-1 truncate font-medium">{p.name}</span><time className="flex-none text-[13px] text-quiet tabular-nums">{whenText(p.changedAt)}</time></button></li>)}</ul>{!found.length && <p className="py-2 text-quiet">{T.notFound}</p>}</Modal></>;
}
function AllRoutines() {
  const projects = useStore(s => s.projects), list = useMemo<RoutineOf[]>(() => forSidebar(projects).flatMap(p => (p.routines ?? []).map(r => ({ p, r }))).toSorted((a, b) => a.r.time.localeCompare(b.r.time)), [projects]);
  return <div className={`${SCREEN} overflow-y-auto pb-8`}><Title name={T.routines} about={T.routinesAbout}><NewRoutine /></Title>
    {list.length ? <><DayLine list={list} /><ul id="allRoutines">{list.map(({ p, r }) => <li key={p.id + r.id} className={LINE} data-routine={r.id}><Small k={faceOf(p)} size={40} className={clsx(!r.enabled && 'opacity-50')} />
      <button type="button" className={clsx('min-w-0 flex-1 rounded-lg text-left hover:underline', !r.enabled && 'opacity-60')} aria-label={`${T.routineChange(r.text)} (${p.name})`} onClick={() => openRoutines(p.id, r.id)}><b className="line-clamp-2 font-semibold">{r.text}</b><small className="mt-0.5 block text-[13.5px] text-quiet">{p.name}, {routineWhen(r).replace(/^./, c => c.toLowerCase())}</small></button>
      <Toggle label={r.text} enabledSwitch={r.enabled} change={on => setRoutine(p.id, { ...r, enabled: on })} /></li>)}</ul></> : <p className={EMPTY}>{Object.keys(projects).length ? T.routinesFirst : T.routinesNone}</p>}</div>;
}
/** Adds a skill to one agent: the one from the filter, or the one chosen from a menu. */
function AddSkill({ id, Icon, name, who, add }: { id: string; Icon: LucideIcon; name: string; who: AgentKey | null; add: (k: AgentKey) => void }) {
  const agents = useStore(s => s.agents), roles = useStore(s => s.roles), [open, setOpen] = useState(false), inside = <><Icon size={16} />{name}</>;
  return who ? <button type="button" id={id} className="btn" onClick={() => add(who)}>{inside}</button>
    : <Menu title={T.skillFor} align="end" open={open} onOpenChange={setOpen} trigger={<button type="button" id={id} className="btn">{inside}</button>}>{Object.keys(agents).filter(k => !agents[k]!.deleted).map(k => <MenuItem key={k} id={`for-${k}`} Icon={agentIcon(k)} onSelect={() => add(k)}>{roles[k]!.name}</MenuItem>)}</Menu>;
}
function AllSkills() {
  const own = useStore(s => s.skills), agents = useStore(s => s.agents), roles = useStore(s => s.roles), [who, setWho] = useState<AgentKey | null>(null), [seen, setSeen] = useState<AnySkill | null>(null), [web, setWeb] = useState<{ k: AgentKey; open: boolean }>({ k: 'planner', open: false }), [folder, setFolder] = useState(false);
  const list = useMemo(() => [...own, ...Object.entries(T.skills).map(([id, [name, description]]): AnySkill => ({ id, name: name!, description: description! }))].map(x => ({ x, owners: Object.keys(agents).filter(k => !agents[k]!.deleted && agents[k]!.skillIds.includes(x.id)) })), [own, agents, T]), having = Object.keys(agents).filter(k => list.some(z => z.owners.includes(k))), shown = who ? list.filter(z => z.owners.includes(who)) : list;
  const fromFolder = async (k: AgentKey) => { if (folder) return; setFolder(true); try { await addSkill(k); } finally { setFolder(false); } };
  return <div className={`${SCREEN} overflow-y-auto pb-8`}><Title name={T.skillsTitle} about={T.skillsHint}><AddSkill id="skillFromFolder" Icon={FolderPlus} name={T.addOwnSkill} who={who} add={fromFolder} /><AddSkill id="skillFromWeb" Icon={FolderGit2} name={T.addWebSkill} who={who} add={k => setWeb({ k, open: true })} /></Title>
    <div role="group" aria-label={T.skillsWhose} className="-ml-3 mb-4 flex flex-wrap gap-1"><button type="button" id="skills-everyone" className="pill" aria-pressed={!who} onClick={() => setWho(null)}>{T.everyone}</button>{having.map(k => <button key={k} type="button" id={`skills-${k}`} className="pill" aria-pressed={who === k} onClick={() => setWho(k)}><Small k={k} size={20} />{roles[k]!.name}</button>)}</div>
    <ul id="allSkills" className="grid grid-cols-[repeat(auto-fill,minmax(min(330px,100%),1fr))] gap-x-10">{shown.map(({ x, owners }) => <li key={x.id} className={LINE} data-skill={x.id}><button type="button" className="group min-w-0 flex-1 rounded-lg text-left" aria-label={T.skillContent(x.name)} onClick={() => setSeen(x)}><b className="block font-semibold wrap-anywhere group-hover:underline">{x.name}</b><small className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-quiet">{x.description || T.noDescription}</small>{x.source && <small className="block truncate text-[13px] text-quiet">{T.webSkill.from(x.source)}</small>}</button>
      {owners.length > 0 && <span role="img" aria-label={owners.map(k => roles[k]!.name).join(', ')} title={owners.map(k => roles[k]!.name).join(', ')}><Faces look={lookOf(roles, owners.slice(0, 4))} n={Math.min(4, owners.length)} size={22} /></span>}</li>)}</ul>
    <SkillContent x={seen} close={() => setSeen(null)} /><WebSkillWindow k={web.k} open={web.open} onOpenChange={open => setWeb({ ...web, open })} /></div>;
}
/** Where each view stands in the sidebar, from the top: a new one comes from that side. */
const ORDER: View[] = ['all', 'routines', 'skills', 'project'], SCREENS = { all: AllProjects, routines: AllRoutines, skills: AllSkills };
const HIDDEN = { contentVisibility: 'hidden', visibility: 'hidden' } as const;
/** The inside of the middle island. The old screen is gone at once and the new one glides in over 16 px. The settings come from the side, and what they cover waits underneath as it was. */
export function Middle({ children }: { children: ReactNode }) {
  const view = useStore(s => s.view), settings = useStore(s => !!s.section), box = useRef<HTMLDivElement>(null), before = useRef({ view, settings }), Screen = view === 'project' ? null : SCREENS[view];
  useLayoutEffect(() => {
    const from = before.current; before.current = { view, settings }; if (settings || (from.view === view && !from.settings)) return;
    const a = play(box.current!.querySelector(':scope > .section-screen') ?? box.current!.firstElementChild, [{ transform: from.view === view ? 'translateX(-18px)' : `translateY(${ORDER.indexOf(view) > ORDER.indexOf(from.view) ? 16 : -16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 }); return () => a?.cancel();
  }, [view, settings]);
  return <div id="middle" ref={box} className="island relative min-h-0 min-w-0 overflow-hidden rounded-[22px] [--base:var(--surface)]">
    <div className="absolute inset-0 flex flex-col" inert={!!Screen || settings} style={Screen || settings ? HIDDEN : undefined}>{children}</div>
    {Screen && <div key={view} className="section-screen absolute inset-0 flex flex-col" inert={settings} style={settings ? HIDDEN : undefined}><div className="drag-region h-9 flex-none" /><Screen /></div>}
    {settings && <SettingsScreen />}
  </div>;
}
