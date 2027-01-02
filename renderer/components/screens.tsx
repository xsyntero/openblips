// The screens of the sections: all projects, all routines and all skills. They cover the conversation, which stays underneath with its text and its place.
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Archive } from 'lucide-react';
import { useStore, set, open, restoreItem, setRoutine } from '../store.ts';
import { forSidebar } from '../order.ts';
import { useVisible } from '../visible.ts';
import { play } from '../motion.ts';
import { simplify } from '../../src/search.ts';
import { projectStatus, whenText, T } from '../text.ts';
import { clsx, Face, Faces, lookOf, Small, Toggle } from './primitives.tsx';
import { routineWhen } from './routines.tsx';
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
function AllRoutines() {
  const projects = useStore(s => s.projects), list = useMemo(() => forSidebar(projects).flatMap(p => (p.routines ?? []).map(r => ({ p, r }))).toSorted((a, b) => a.r.time.localeCompare(b.r.time)), [projects]);
  return <div className={`${SCREEN} overflow-y-auto pb-8`}><Title name={T.routines} about={T.routinesAbout} />
    {list.length ? <ul id="allRoutines">{list.map(({ p, r }) => <li key={p.id + r.id} className={LINE} data-routine={r.id}><Small k={p.lineup?.[0] ?? 'planner'} size={40} className={clsx(!r.enabled && 'opacity-50')} />
      <button type="button" className={clsx('min-w-0 flex-1 rounded-lg text-left hover:underline', !r.enabled && 'opacity-60')} aria-label={`${T.routineChange(r.text)} (${p.name})`} onClick={() => set({ routinesOfProject: p.id })}><b className="line-clamp-2 font-semibold">{r.text}</b><small className="mt-0.5 block text-[13.5px] text-quiet">{routineWhen(r)}, {p.name}</small></button>
      <Toggle label={r.text} enabledSwitch={r.enabled} change={on => setRoutine(p.id, { ...r, enabled: on })} /></li>)}</ul> : <p className={EMPTY}>{T.routinesNone}</p>}</div>;
}
function AllSkills() {
  const own = useStore(s => s.skills), agents = useStore(s => s.agents), roles = useStore(s => s.roles), list = useMemo(() => [...own, ...Object.entries(T.skills).map(([id, [name, description]]) => ({ id, name: name!, description: description! }))].map(x => ({ ...x, owners: Object.keys(agents).filter(k => agents[k]!.skillIds.includes(x.id)) })), [own, agents, T]);
  return <div className={`${SCREEN} overflow-y-auto pb-8`}><Title name={T.skillsTitle} about={T.skillsHint} />
    <ul id="allSkills" className="grid grid-cols-[repeat(auto-fill,minmax(min(330px,100%),1fr))] gap-x-10">{list.map(x => <li key={x.id} className={LINE}><span className="min-w-0 flex-1"><b className="block font-semibold">{x.name}</b><small className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-quiet">{x.description}</small></span>
      {x.owners.length > 0 && <span role="img" aria-label={x.owners.map(k => roles[k]!.name).join(', ')} title={x.owners.map(k => roles[k]!.name).join(', ')}><Faces look={lookOf(roles, x.owners.slice(0, 4))} n={Math.min(4, x.owners.length)} size={22} /></span>}</li>)}</ul></div>;
}
/** Where each view stands in the sidebar, from the top: a new one comes from that side. */
const ORDER: View[] = ['all', 'routines', 'skills', 'project'], SCREENS = { all: AllProjects, routines: AllRoutines, skills: AllSkills };
/** The inside of the middle island. The old screen is gone at once and the new one glides in over 16 px. */
export function Middle({ children }: { children: ReactNode }) {
  const view = useStore(s => s.view), box = useRef<HTMLDivElement>(null), before = useRef(view), Screen = view === 'project' ? null : SCREENS[view];
  useLayoutEffect(() => { const from = before.current; before.current = view; if (from === view) return; const a = play(box.current!.lastElementChild!.matches('.section-screen') ? box.current!.lastElementChild : box.current!.firstElementChild, [{ transform: `translateY(${ORDER.indexOf(view) > ORDER.indexOf(from) ? 16 : -16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 }); return () => a?.cancel(); }, [view]);
  return <div id="middle" ref={box} className="island relative min-h-0 min-w-0 overflow-hidden rounded-[22px] [--base:var(--surface)]">
    <div className="absolute inset-0 flex flex-col" inert={!!Screen} style={Screen ? { contentVisibility: 'hidden', visibility: 'hidden' } : undefined}>{children}</div>
    {Screen && <div key={view} className="section-screen absolute inset-0 flex flex-col"><div className="drag-region h-9 flex-none" /><Screen /></div>}
  </div>;
}
