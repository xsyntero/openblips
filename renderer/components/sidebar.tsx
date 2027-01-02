// The sidebar: the mark, a new project, the sections and the list of projects. The island on the right reaches out to whatever is chosen here.
import { useEffect, useLayoutEffect, useRef, type ComponentType, type CSSProperties } from 'react';
import { Archive, Blocks, CalendarClock, FolderKanban, Plus, Settings } from 'lucide-react';
import { useStore, set, go, newProject, restoreItem, openSettings } from '../store.ts';
import { whenText, T } from '../text.ts';
import { play } from '../motion.ts';
import { BRAND, MARK, Wordmark } from './logo.tsx';
import { Modal } from './primitives.tsx';
import { ProjectList, Toast } from './projects.tsx';
import { VersionCard } from './update.tsx';
import { RoutineCard, Routines } from './routines.tsx';
import type { SectionView } from '../types.ts';

/** The mark glances at the thing just chosen below, comes back and blinks. */
function LookingMark() {
  const eyes = useRef<SVGPathElement>(null), first = useRef(true), chosen = useStore(s => `${s.view} ${s.active}`), z = MARK.small;
  useEffect(() => { if (first.current) { first.current = false; return; } const a = play(eyes.current, [{ transform: 'none' }, { transform: 'translate(8px,20px)', offset: .2 }, { transform: 'translate(8px,20px)', offset: .62 }, { transform: 'none', offset: .8 }, { transform: 'scaleY(.12)', offset: .9 }, { transform: 'none' }], { duration: 950, easing: 'ease-in-out' }); return () => a?.cancel(); }, [chosen]);
  return <svg width="28" height="28" viewBox="0 0 256 256" aria-hidden="true"><path d={z.head + z.ball} fill={BRAND.mint} /><path ref={eyes} className="mark-eyes" d={z.eyes} fill={BRAND.ink} /></svg>;
}
/** The ball of the mark hops between the rows: it squashes, flies and lands. */
function Ball({ at }: { at: number }) {
  const r = useRef<HTMLSpanElement>(null), before = useRef(at);
  useLayoutEffect(() => {
    const from = before.current; before.current = at; if (from === at) return; const y = (n: number) => `translateY(calc(${n} * var(--sec)))`, far = Math.abs(at - from), past = at < from ? -.1 : .1;
    const a = play(r.current, [{ transform: `${y(from)} scale(1)` }, { transform: `${y(from)} scale(1.35,.6)`, offset: .16, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: `${y(from + (at - from) * .55)} scale(.78,1.4)`, offset: .48, easing: 'cubic-bezier(.3,.4,.5,1)' }, { transform: `${y(at + past)} scale(1.3,.62)`, offset: .74 }, { transform: `${y(at)} scale(.92,1.1)`, offset: .88 }, { transform: `${y(at)} scale(1)` }], { duration: 360 + far * 40, easing: 'linear' });
    return () => a?.cancel();
  }, [at]);
  return <span ref={r} className="ball" style={{ transform: `translateY(calc(${at} * var(--sec)))` }} aria-hidden="true" />;
}
/** From the top to the bottom, as on the screen. */
const SECTIONS: [SectionView, ComponentType<{ size: number; strokeWidth: number }>][] = [['all', FolderKanban], ['routines', CalendarClock], ['skills', Blocks]];
function Sections() {
  const view = useStore(s => s.view), projects = useStore(s => Object.keys(s.projects).length), routines = useStore(s => Object.values(s.projects).reduce((n, p) => n + (p.routines?.length ?? 0), 0)), at = Math.max(0, SECTIONS.findIndex(([k]) => k === view));
  const names = { all: T.projects, routines: T.routines, skills: T.skillsTitle }, counts = { all: projects, routines, skills: 0 };
  return <nav id="sections" aria-label={T.mainSections} className="relative grid flex-none auto-rows-(--sec) pl-2">
    <span className="tongue of-section" data-out={view === 'project' || undefined} style={{ '--at': at } as CSSProperties} aria-hidden="true" />
    {SECTIONS.map(([k, Icon]) => <button key={k} type="button" id={`section-${k}`} className="section-row" aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><Icon size={18} strokeWidth={1.9} /><span className="flex-1">{names[k]}</span>{counts[k] > 0 && <small className="text-[12.5px] font-normal text-quiet tabular-nums">{counts[k]}</small>}</button>)}
    <Ball at={at} />
  </nav>;
}
const FOOTER = 'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-quiet hover:bg-tint hover:text-ink';
export function Sidebar() {
  const archive = useStore(s => s.archive), opened = useStore(s => s.archiveOpen), empty = useStore(s => s.active === null && s.view === 'project');
  return <aside id="sidebar" aria-label={T.sidebar} className="relative z-2 -my-(--gap) flex min-h-0 min-w-0 flex-col [--base:var(--backdrop)]">
    <header className="drag-region flex h-[58px] flex-none items-center gap-2.5 px-5 pt-1.5 short:h-12"><LookingMark /><h1><Wordmark /></h1></header>
    <div className="flex-none pr-(--gap) pb-2.5 pl-3 short:pb-1.5"><button type="button" id="newProject" className="btn on-backdrop plus-turns w-full" aria-pressed={empty} title="Ctrl + N" onClick={newProject}><Plus size={17} />{T.newProject}</button></div>
    <Sections />
    <ProjectList />
    <div className="flex-none pl-1"><Toast /><RoutineCard /><VersionCard /></div>
    <footer className="mr-(--gap) ml-3 flex-none border-t border-line py-2">
      {archive.length > 0 && <button type="button" id="showArchive" className={FOOTER} onClick={() => set({ archiveOpen: true })}><Archive size={16} />{T.archive}<span className="ml-auto text-[13px] tabular-nums">{archive.length}</span></button>}
      <button type="button" id="showSettings" className={FOOTER} title="Ctrl + ," onClick={() => openSettings('general')}><Settings size={16} />{T.settings}</button>
    </footer>
    <Routines />
    <Modal id="archive" open={opened} onOpenChange={o => set({ archiveOpen: o })} title={T.deletedTitle} description={T.deletedHint}>
      <ul id="archiveList" className="mt-4 -mr-3 min-h-0 overflow-y-auto pr-3">{archive.map(p => <li key={p.archive} className="flex items-center gap-4 border-t border-line py-2.5"><span className="min-w-0 flex-1"><b className="block truncate font-medium">{p.name}</b><small className="text-[13px] text-quiet">{T.deleted(whenText(p.deletedAt))}</small></span><button type="button" className="btn small" aria-label={T.restoreWhat(p.name)} onClick={() => restoreItem(p.archive)}>{T.restoreItem}</button></li>)}</ul>
    </Modal>
  </aside>;
}
