// Settings: the sections take the place of the projects in the sidebar, the content is in the middle. The "Team" section also opens the agent editor.
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, Database, Info, Palette, Plus, RotateCw, SlidersHorizontal, UsersRound, Workflow } from 'lucide-react';
import { play } from '../motion.ts';
import { isUpdating, useStore, set, closeSettings, changeLanguage, changeTeamModel, saveBackup, loadBackup, changeMode, changeSetting, checkClaude, checkForUpdates, projectsFolder, page, signInNow, startUpdate, dontWait } from '../store.ts';
import { fromButton } from './update.tsx';
import { momentOf, due, T } from '../text.ts';
import { LANGUAGES } from '../../src/i18n.ts';
import { SIZES, THEMES } from '../../src/appearance.ts';
import { modelName } from '../../src/model-names.ts';
import { Agent, ScopeChoice } from './agent.tsx';
import { ModelList, ProjectRow } from './model.tsx';
import { clsx, AgentName, FIELD, Toggle, Face, Choice } from './primitives.tsx';
import { Connect } from './introduction.tsx';
import { Ball, Tongue } from './tongue.tsx';
import { Wordmark, LogoMark } from './logo.tsx';
import { MintButton, SpeechProgress } from './dictation.tsx';
import { deleteSpeech, stopDownload } from '../dictation.ts';
import type { Choices, LimitUse } from '../../src/shared/settings.ts';
import type { Section } from '../types.ts';

/** The settings that are only on or off. */
type Switches = { [K in keyof Choices]: Choices[K] extends boolean ? K : never }[keyof Choices];

const Spark = (p: { size: number }) => <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" /></svg>;
const SECTIONS: Record<Section, ComponentType<{ size: number }>> = { general: SlidersHorizontal, look: Palette, team: UsersRound, work: Workflow, claude: Spark, data: Database, o: Info };
const Row = ({ title, description: describe, children }: { title: string; description?: ReactNode; children: ReactNode }) => <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line py-4.5 last:border-0"><div className="min-w-[220px] flex-1"><h3 className="text-[15px] font-semibold">{title}</h3>{describe && <p className="text-[13.5px] text-quiet text-pretty">{describe}</p>}</div>{children}</div>;
const Group = ({ title, description: describe, children }: { title: string; description?: string; children: ReactNode }) => <section className="mt-9 first:mt-0"><h3 className="text-[15px] font-semibold">{title}</h3>{describe && <p className="mt-0.5 text-[13.5px] text-quiet">{describe}</p>}{children}</section>;
const SettingSwitch = ({ k, title, description: describe }: { k: Switches; title: string; description: string }) => { const v = useStore(s => s.settings[k]); return <Row title={title} description={describe}><Toggle id={`u-${k}`} label={title} enabledSwitch={v} change={x => changeSetting(k, x)} /></Row>; };

interface ChooseProps<K extends keyof Choices> { k: K; title: string; description?: string | Record<Choices[K] & string, string>; options: [value: Choices[K], name: string][] }
const Choose = <K extends keyof Choices>({ k, title, description: describe, options }: ChooseProps<K>) => { const v = useStore(s => s.settings[k]); return <Row title={title} description={typeof describe === 'object' ? describe[v as Choices[K] & string] : describe}><Choice name={k} label={title} value={v} change={x => changeSetting(k, x)} options={options} /></Row>; };
/** A few sentences the user wrote about themselves. Saved after a moment and on leaving. */
function AboutMe() {
  const saved = useStore(s => s.settings.aboutMe), [t, setT] = useState(saved), clock = useRef<ReturnType<typeof setTimeout>>(undefined), waiting = useRef<string | null>(null), send = () => { clearTimeout(clock.current); if (waiting.current !== null) { changeSetting('aboutMe', waiting.current.trim()); waiting.current = null; } };
  useEffect(() => send, []);
  return <div className="border-b border-line py-4.5"><label htmlFor="aboutMe" className="text-[15px] font-semibold">{T.aboutMe}</label><p className="text-[13.5px] text-quiet text-pretty">{T.aboutMeHint}</p><textarea id="aboutMe" rows={3} maxLength={2000} className={`${FIELD} mt-2.5 max-h-60 resize-none [field-sizing:content]`} value={t} placeholder={T.aboutMeExample} onChange={e => { setT(e.target.value); waiting.current = e.target.value; clearTimeout(clock.current); clock.current = setTimeout(send, 700); }} onBlur={send} /></div>;
}
function General() {
  const j = useStore(s => s.language), w = useStore(s => s.settings.sending);
  return <><Row title={T.language} description={T.languageHint}><Choice name="language" label={T.language} value={j!.choice} change={changeLanguage} options={[['auto', T.likeWindows], ...Object.entries(LANGUAGES).map(([k, x]): [string, string] => [k, x.languageName]).sort((a, b) => a[1].localeCompare(b[1]))]} /></Row>
    <Row title={T.sending} description={T.sendingHint[w]}><Choice name="sending" label={T.sending} value={w} change={v => changeSetting('sending', v)} options={Object.entries(T.sendingHow) as [Choices['sending'], string][]} /></Row>
    <AboutMe /><Choose k="clock" title={T.clock} options={(['auto', '24', '12'] as const).map(x => [x, T.clocks[x]])} />
    <SettingSwitch k="notifications" title={T.notifications} description={T.notificationsHint} /><SettingSwitch k="sound" title={T.sound} description={T.soundHint} /><SettingSwitch k="openWithWindows" title={T.openWithWindows} description={T.openWithWindowsHint} />
    <Row title={T.shortcuts}><dl className="grid w-full max-w-[380px] grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 text-[13.5px]">{T.shortcutList.map(([s, o]) => <div key={s} className="contents"><dt><kbd className="rounded-md bg-tint px-2 py-1 font-sans text-[13px] shadow-[inset_0_0_0_1px_var(--line)]">{s}</kbd></dt><dd className="text-quiet">{o}</dd></div>)}</dl></Row></>;
}
function Appearance() {
  const u = useStore(s => s.settings);
  return <><Row title={T.theme}><Choice name="look" label={T.theme} value={u.look} change={v => changeSetting('look', v)} options={THEMES.map(m => [m, T.themes[m]])} /></Row>
    <Row title={T.size} description={T.sizeHint}><Choice name="size" label={T.size} value={u.size} change={v => changeSetting('size', v)} options={SIZES.map((r, i) => [r, T.sizes[i]])} /></Row>
    <SettingSwitch k="wideView" title={T.wideView} description={T.wideViewHint} /><SettingSwitch k="animations" title={T.animations} description={T.animationsHint} /></>;
}
function WorkSection() {
  return <><Choose k="access" title={T.access} description={T.accessHint} options={(['full', 'ask'] as const).map(x => [x, T.accessLevels[x]])} /><SettingSwitch k="internet" title={T.internet} description={T.internetHint} />
    <Choose k="questions" title={T.questionsTitle} description={T.questionsHint} options={(['normalQuestions', 'fewQuestions', 'noQuestions'] as const).map(x => [x, T.questionLevels[x]])} /><SettingSwitch k="autoStart" title={T.autoStart} description={T.autoStartHint} /><SettingSwitch k="remember" title={T.remember} description={T.rememberHint} /><Choose k="fixRounds" title={T.fixRounds} description={T.fixRoundsHint} options={[[0, T.noFixRounds], [1, '1'], [2, '2'], [4, '4']]} />
    <SettingSwitch k="stayAwake" title={T.stayAwake} description={T.stayAwakeHint} /><SettingSwitch k="autoResume" title={T.autoResume} description={T.autoResumeHint} /></>;
}
function SpeechModel() {
  const speech = useStore(s => s.speech!), t = T.dictation, size = Math.round(speech.total / 1e6);
  return <Row title={t.title} description={<><span id="speechState" className="block">{t.states[speech.state](size)}</span><span className="mt-1 block">{t.credit} <button type="button" className="link" onClick={() => page('speech')}>{t.about}</button></span></>}>
    {speech.state === 'ready' ? <button type="button" id="deleteSpeech" className="btn" onClick={deleteSpeech}>{t.delete}</button> : speech.state === 'downloading' ? <><button type="button" className="btn" onClick={stopDownload}>{t.stop}</button><SpeechProgress speech={speech} /></> : <MintButton id="getSpeech" onClick={() => set({ speechDialog: true })}>{speech.done ? t.resume : t.download}</MintButton>}</Row>;
}
function DataSection() {
  const folder = useStore(s => s.folder);
  return <><Row title={T.backup} description={T.backupHint}><div className="flex flex-wrap gap-2"><button type="button" id="saveBackup" className="btn" onClick={saveBackup}>{T.backupSave}</button><button type="button" id="loadBackup" className="btn" onClick={loadBackup}>{T.backupLoad}</button></div></Row>
    <Row title={T.projectsFolder} description={<span className="selectable">{folder}</span>}><button type="button" className="btn" onClick={projectsFolder}>{T.openFolder}</button></Row><SpeechModel /></>;
}
function Team() {
  const mode = useStore(s => s.settings.mode), models = useStore(s => s.models), teamModel = useStore(s => s.settings.teamModel), agents = useStore(s => s.agents), roles = useStore(s => s.roles), list = Object.keys(agents).filter(k => !agents[k]!.deleted), packed = list.filter(k => agents[k]!.custom).length >= 6;
  return <><Group title={T.agents} description={T.agentsHint}><ul id="agents" className="mt-3 -mx-3">{list.map(k => <li key={k}><button type="button" data-k={k} className="group flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-tint" onClick={() => set({ agent: k })}><Face k={k} size={44} icon /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-2.5"><AgentName k={k} className="text-[15px]" />{agents[k]!.modified && <small className="text-[12.5px] text-quiet">{T.modified}</small>}</span><span className="block truncate text-[13.5px] text-quiet">{roles[k]!.description}</span></span><span className="flex-none text-[13.5px] text-quiet">{modelName(agents[k]!.model, models)}</span><ChevronRight size={17} className="flex-none text-quiet" /></button></li>)}
      <li><button type="button" id="addAgent" disabled={packed} className="flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors enabled:hover:bg-tint" onClick={() => set({ agent: 'new' })}><span className="grid size-11 flex-none place-items-center rounded-2xl border-[1.5px] border-dashed border-line-strong text-quiet"><Plus size={19} /></span><span><b className="block text-[15px] font-semibold">{T.addAgent}</b><span className="block text-[13.5px] text-quiet">{packed ? T.teamFull : T.addHint}</span></span></button></li></ul></Group>
    <Group title={T.mode} description={T.modeHint}><div role="radiogroup" aria-label={T.mode} className="mt-3 grid gap-1.5">{Object.entries(T.modes).map(([v, [n, o]]) => <ProjectRow key={v} fieldName="mode" v={v} yes={mode === v} change={changeMode as (v: string) => unknown} name={n} description={o} />)}</div><p className="mt-3 text-[13.5px] text-quiet">{T.modeCustom}</p></Group>
    <Group title={T.teamModel} description={T.teamModelHint}><div id="teamModel" className="mt-3"><ModelList name="teamModel" label={T.teamModel} value={teamModel} change={changeTeamModel} recommendedIds={[T.byMode, T.byModeHint]} /></div></Group></>;
}
/** The usage bar. Once the reset date has passed, the old number means nothing. */
function Usage({ title, d }: { title: string; d: LimitUse | null }) {
  if (!d) return null; const resetsAt = d.resetsAt && d.resetsAt * (d.resetsAt < 1e12 ? 1000 : 1), passed = resetsAt && resetsAt < Date.now(), n = passed ? 0 : Math.round(d.count * 100);
  return <div className="mt-4"><p className="flex items-baseline justify-between gap-4"><b className="font-medium">{title}</b><span className="text-[13.5px] tabular-nums">{passed ? T.alreadyReset : T.usedPercent(n)}</span></p><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="meter" aria-label={title} aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}><i className={clsx('block h-full rounded-full', n >= 90 ? 'bg-bad' : 'bg-ink')} style={{ width: `${n}%` }} /></div>{resetsAt && !passed && <p className="mt-1.5 text-[13.5px] text-quiet">{T.resetsOn(due(resetsAt, { weekday: 'long' }))}</p>}</div>;
}
function Claude() {
  const claude = useStore(s => s.claude), checking = useStore(s => s.checking), l = useStore(s => s.settings.limit);
  useEffect(() => { checkClaude(); }, []);
  return <><Group title={T.connection}><Connect />{claude.ok && <div className="flex flex-wrap items-center gap-2"><button type="button" className="btn small" onClick={signInNow}>{T.changeAccount}</button><button type="button" className="btn small" disabled={checking} onClick={checkClaude}><RotateCw size={14} />{checking ? T.checkingLabel : T.check}</button></div>}</Group>
    <Group title={T.limit} description={l ? T.limitAsOf(momentOf(l.when)) : T.limitUnknown}>{l && <div id="limits"><Usage title={T.limitHours} d={l.fiveHours} /><Usage title={T.limitWeek} d={l.week} /></div>}</Group>
    <div className="mt-6 border-t border-line"><SettingSwitch k="backupModel" title={T.backupModel} description={T.backupModelHint} /></div></>;
}
function AboutApp() {
  const version = useStore(s => s.version), fresh = useStore(s => s.newVersion), waiting = useStore(s => s.update === 'waiting'), [state, setState] = useState<string | null>(null), check = async () => { setState('running'); setState(await checkForUpdates()); };
  return <><div className="flex items-center gap-4 pb-5"><LogoMark size={60} /><div><Wordmark h={17} /><p className="text-quiet">{T.version} {version}</p></div></div>
    <Row title={T.updates} description={<span role="status">{waiting ? T.update.waiting : fresh ? T.update.has(fresh) : T.updateState[state as 'upToDate'] ?? T.updateHint}</span>}><button type="button" className="link" onClick={() => page('releases')}>{T.whatsNew}</button>{waiting ? <button type="button" className="btn" onClick={dontWait}>{T.cancel}</button> : fresh ? <button type="button" id="updateFromSettings" className="btn primary" onClick={e => startUpdate(fromButton(e))}>{T.update.make}</button> : <button type="button" id="checkUpdates" className="btn" disabled={state === 'running'} onClick={check}>{state === 'running' ? T.checkingLabel : T.checkUpdates}</button>}</Row>
    <Row title={T.introduction} description={T.introductionHint}><button type="button" id="showIntroduction" className="btn" onClick={() => set({ section: null, intro: true })}>{T.show}</button></Row>
    <Row title={T.code} description={T.codeHint}><button type="button" className="btn" onClick={() => page('github')}>{T.github}</button></Row></>;
}
const CONTENT = { general: General, look: Appearance, team: Team, work: WorkSection, claude: Claude, data: DataSection, o: AboutApp };

/** The list of settings sections. It takes the place of the projects in the sidebar. */
export function SettingsNav() {
  const section = useStore(s => s.section), latest = useRef<Section>('general'), list = Object.keys(SECTIONS) as Section[]; if (section) latest.current = section; const at = list.indexOf(latest.current);
  return <><header className="drag-region flex h-[58px] flex-none items-center px-3 short:h-12"><button type="button" id="closeSettings" className="btn on-backdrop small no-drag" onClick={closeSettings}><ArrowLeft size={15} />{T.backToProjects}</button></header>
    <h1 className="flex-none px-5.5 pt-2 pb-3 text-[20px] font-semibold tracking-[-.02em] short:pt-0 short:pb-2">{T.settings}</h1>
    <nav id="settingsNav" aria-label={T.settings} className="relative grid flex-none auto-rows-(--sec) pl-2"><Tongue at={at} />
      {list.map(k => { const Icon = SECTIONS[k]; return <button key={k} type="button" data-section={k} className="section-row" aria-current={section === k ? 'page' : undefined} onClick={() => set({ section: k, agent: null })}><Icon size={18} /><span>{T.sections[k]}</span></button>; })}<Ball at={at} /></nav></>;
}
/** The chosen section, or the editor of an agent, in the middle island. Escape goes one step back: from an agent to the team, from a section to where you were. */
export function SettingsScreen() {
  const section = useStore(s => s.section)!, agent = useStore(s => s.agent), stateRange = useStore(s => s.scope), isHere = useStore(s => !!s.active && !!s.agent && !!s.state?.lineup.includes(s.agent)), onlyHere = useStore(s => !!s.projectAgents[s.agent!]?.onlyHere), scope = onlyHere || (isHere && stateRange === 'project') ? 'project' : 'everywhere', project = useStore(s => s.projects[s.active!]?.name), Content = CONTENT[section], scroller = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { scroller.current!.scrollTo(0, 0); const a = play(page.current, [{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 }); return () => a?.cancel(); }, [section, agent]);
  useEffect(() => { document.querySelector<HTMLElement>('#settingsNav [aria-current]')?.focus(); }, []);
  // A dialog or a menu on top takes Escape first and marks the event as used.
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key !== 'Escape' || e.defaultPrevented || isUpdating()) return; agent ? set({ agent: null }) : closeSettings(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [agent]);
  return <section id="settings" aria-label={T.settings} className="absolute inset-0 flex flex-col"><div className="drag-region h-9 flex-none" />
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"><div ref={page} className="mx-auto max-w-[880px] px-[clamp(28px,4vw,64px)] pt-2 pb-14">
      {agent && <button type="button" id="backToAgents" className="-ml-2.5 mb-1 flex h-8 items-center gap-1.5 rounded-full pr-3.5 pl-2 text-quiet hover:bg-tint hover:text-ink" onClick={() => set({ agent: null })}><ArrowLeft size={16} />{T.sections.team}</button>}
      <h2 className="mb-5 text-[28px] leading-[1.15] font-semibold tracking-[-.03em]">{agent ? (agent === 'new' ? T.newAgent : T.editAgent) : T.sections[section]}</h2>{agent && isHere && !onlyHere && <div className="-mt-2 mb-7 flex flex-wrap items-center gap-x-4 gap-y-2"><ScopeChoice scope={scope} />{scope === 'project' && <span className="min-w-0 truncate text-[13.5px] text-quiet">{project}</span>}</div>}{agent ? <Agent key={`${agent}:${scope}`} k={agent} scope={scope} /> : <Content />}</div></div></section>;
}
