// The sidebar: the mark, a new project, the sections and the list of projects. The island on the right reaches out to whatever is chosen here.
import { useEffect, useRef, type ComponentType } from 'react';
import { Blocks, CalendarClock, FolderKanban, Plus } from 'lucide-react';
import { useStore, go, newProject } from '../store.ts';
import { T } from '../text.ts';
import { play } from '../motion.ts';
import { BRAND, MARK, Wordmark } from './logo.tsx';
import { ProjectList, Toast } from './projects.tsx';
import { VersionCard } from './update.tsx';
import { RoutineCard, Routines } from './routines.tsx';
import { Dock } from './dock.tsx';
import { Ball, Tongue } from './tongue.tsx';
import { SettingsNav } from './settings.tsx';
import type { SectionView } from '../types.ts';

/** The mark glances at the thing just chosen below, comes back and blinks. */
function LookingMark() {
  const eyes = useRef<SVGPathElement>(null), first = useRef(true), chosen = useStore(s => `${s.view} ${s.active}`), z = MARK.small;
  useEffect(() => { if (first.current) { first.current = false; return; } const a = play(eyes.current, [{ transform: 'none' }, { transform: 'translate(8px,20px)', offset: .2 }, { transform: 'translate(8px,20px)', offset: .62 }, { transform: 'none', offset: .8 }, { transform: 'scaleY(.12)', offset: .9 }, { transform: 'none' }], { duration: 950, easing: 'ease-in-out' }); return () => a?.cancel(); }, [chosen]);
  return <svg width="28" height="28" viewBox="0 0 256 256" aria-hidden="true"><path d={z.head + z.ball} fill={BRAND.mint} /><path ref={eyes} className="mark-eyes" d={z.eyes} fill={BRAND.ink} /></svg>;
}
/** From the top to the bottom, as on the screen. */
const SECTIONS: [SectionView, ComponentType<{ size: number; strokeWidth: number }>][] = [['all', FolderKanban], ['routines', CalendarClock], ['skills', Blocks]];
function Sections() {
  const view = useStore(s => s.view), projects = useStore(s => Object.keys(s.projects).length), routines = useStore(s => Object.values(s.projects).reduce((n, p) => n + (p.routines?.length ?? 0), 0)), at = Math.max(0, SECTIONS.findIndex(([k]) => k === view));
  const names = { all: T.projects, routines: T.routines, skills: T.skillsTitle }, counts = { all: projects, routines, skills: 0 };
  return <nav id="sections" aria-label={T.mainSections} className="relative grid flex-none auto-rows-(--sec) pl-2">
    <Tongue at={at} out={view === 'project'} />
    {SECTIONS.map(([k, Icon]) => <button key={k} type="button" id={`section-${k}`} className="section-row" aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><Icon size={18} strokeWidth={1.9} /><span className="flex-1">{names[k]}</span>{counts[k] > 0 && <small className="text-[12.5px] font-normal text-quiet tabular-nums">{counts[k]}</small>}</button>)}
    <Ball at={at} />
  </nav>;
}
export function Sidebar() {
  const empty = useStore(s => s.active === null && s.view === 'project'), settings = useStore(s => !!s.section), were = useRef(settings);
  // Back from the settings: the message field gets the focus, and under a section screen, where there is no field, the button that opened them.
  useEffect(() => { const closed = were.current && !settings; were.current = settings; if (!closed) return; const wait = setTimeout(() => { if (document.activeElement === document.body || document.activeElement?.closest('[inert]')) document.getElementById('showSettings')?.focus(); }, 80); return () => clearTimeout(wait); }, [settings]);
  return <aside id="sidebar" aria-label={T.sidebar} className="relative z-2 -my-(--gap) min-h-0 min-w-0 [--base:var(--backdrop)]">
    {/* The projects and the settings pass each other. The hidden one can't be reached with the keyboard. */}
    <div className="side-pane" inert={settings} data-away={settings || undefined}>
    <header className="drag-region flex h-[58px] flex-none items-center gap-2.5 px-5 pt-1.5 short:h-12"><LookingMark /><h1><Wordmark /></h1></header>
    <div className="flex-none pr-(--gap) pb-2.5 pl-3 short:pb-1.5"><button type="button" id="newProject" className="btn on-backdrop plus-turns w-full" aria-pressed={empty} title="Ctrl + N" onClick={newProject}><Plus size={17} />{T.newProject}</button></div>
    <Sections />
    <ProjectList />
    {/* In a low window the cards lie over the end of the list, so that the list keeps its height. */}
    <div className="relative z-3 flex-none pl-1 low:h-0"><div className="low:absolute low:inset-x-0 low:bottom-0 low:pl-1">{!settings && <Toast />}<RoutineCard /><VersionCard /></div></div>
    <Dock />
    </div>
    <div className="side-pane" inert={!settings} data-away={!settings || undefined}><SettingsNav /><div className="mt-auto flex-none pl-1">{settings && <Toast />}</div></div>
    <Routines />
  </aside>;
}
