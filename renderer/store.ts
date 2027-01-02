// The state of the window and the connection with the main process. Components only read the state and call actions.
import { useSyncExternalStore } from 'react';
import { MotionGlobalConfig } from 'motion/react';
import { T, setLanguage, setNames, setClock, timeOf } from './text.ts';
import { COLORS } from '../src/appearance.ts';
import { modelName } from '../src/model-names.ts';
import { simplify } from '../src/search.ts';
import { MAX_ROUTINES } from '../src/routines.ts';
import { INSTANT } from './motion.ts';
import { prepare } from './photos.ts';
import { inOrder } from './order.ts';
import type { RoleText } from '../src/i18n.ts';
import type { AgentChange, AgentKey, AgentViews, Mode, ModelId, ModelInfo, Note, OwnSkill, ProjectChanges, Refusal, WebSkill } from '../src/shared/agents.ts';
import type { Answer, Routine } from '../src/shared/conversation.ts';
import type { ClosingStep, LateRoutine, RoutineChange, Target, WindowApi } from '../src/shared/ipc.ts';
import type { Choices, LanguageInfo } from '../src/shared/settings.ts';
import type { OpenProject, Point, Scope, Section, SectionView, Tab, WindowDraft, WindowRole, WindowRoles, WindowState } from './types.ts';
const api = window.team, listeners = new Set<() => void>(), drafts = new Map<string | null, WindowDraft>(), deleting = new Set<string | null>();
/** The panel on the right remembers whether it was open, which tab it showed and how wide it was. */
const OLD_TABS: Record<string, string> = { podglad: 'preview', postep: 'progress', pliki: 'files' };     // saved by versions up to 0.7.1
const PANEL = ((): Pick<WindowState, 'panel' | 'tab' | 'panelWidth'> => { try { const d = JSON.parse(localStorage.getItem('panel')!) ?? {}, tab = d.tab ?? OLD_TABS[d.karta], panelWidth = d.panelWidth ?? d.szerPanelu; return { panel: d.panel === true, tab: ['preview', 'progress', 'files'].includes(tab) ? tab : 'progress', panelWidth: Number.isFinite(panelWidth) ? panelWidth : 440 }; } catch { return { panel: false, tab: 'progress', panelWidth: 440 }; } })();
let s: WindowState = { done: false, roles: {}, agents: {}, projectAgents: {}, models: [], skills: [], language: null, version: '', folder: '', settings: {} as WindowState['settings'], section: null, agent: null, scope: 'everywhere', intro: false, claude: { ok: true }, checking: false, load: null, view: 'project', projects: {}, active: null, entries: [], state: null, thinking: null, unread: {}, archive: [], filter: 'all', search: '', found: {}, toast: null, speech: null, speechDialog: false, speechProblem: null, dictation: null, routinesOfProject: null, routine: null, lateRoutines: [], preview: null, chat: null, ...PANEL, renaming: null, fresh: null, newVersion: null, update: null, updateTo: null, updateOrigin: null, updateLater: false, updatedTo: null, photos: [], opening: !INSTANT, closing: null };
const set = (z: Partial<WindowState> | ((s: WindowState) => Partial<WindowState>)) => { s = { ...s, ...(typeof z === 'function' ? z(s) : z) }; listeners.forEach(f => f()); };
const sub = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
export const useStore = <R>(f: (s: WindowState) => R) => useSyncExternalStore(sub, () => f(s));
export { set };
/** The state outside components. */
export const current = () => s;
/** Whether the update overlay covers the window now (for keyboard shortcuts). */
export const isUpdating = () => s.update === 'running' || s.update === 'done';
const field = () => document.getElementById('field') as HTMLTextAreaElement | null;
export const focusField = () => requestAnimationFrame(() => field()?.focus());

/** Agent changes made before the project exists. They stay when the user looks at another project on the way. */
let newProjectChanges: ProjectChanges = {};
const NEW_PROJECT = (): OpenProject => ({ changes: newProjectChanges, phase: 'idle', name: null, lineup: ['planner'], agents: { planner: { state: 'waiting', now: ['waiting'] } }, holder: null, finished: [] });
const without = <V>(o: Record<string, V>, k: string) => { const { [k]: _, ...r } = o; return r; };
/** Remembers the unsent text and photos of the old project and puts in those of the new one. Opening the project that is already open leaves them as they are. */
function switchTo(id: string | null, rest: Partial<WindowState>) {
  const same = id === s.active && !!field(), draft = same ? { photos: s.photos } : drafts.get(id); if (field() && !same) { drafts.set(s.active, { text: field()!.value, photos: s.photos }); field()!.value = (draft as WindowDraft | undefined)?.text ?? ''; }
  set({ view: 'project', active: id, photos: draft?.photos ?? [], preview: null, chat: null, thinking: null, fresh: null, ...rest }); focusField();
}
/** Dictated text goes where the cursor is. When the user has moved to another project, it waits in the draft of the one where the recording started. */
export function addText(id: string | null, text: string) {
  const space = (t: string, before: string | undefined, after: string) => (before && !/\s$/.test(before) ? ' ' : '') + t + (after && !/^[\s.,;:!?)]/.test(after) ? ' ' : '');
  if (id === s.active && field()) { const p = field()!, at = p.selectionStart, to = p.selectionEnd; p.setRangeText(space(text, p.value.slice(0, at), p.value.slice(to)), at, to, 'end'); focusField(); return; }
  const d = drafts.get(id); drafts.set(id, { photos: [], ...d, text: (d?.text ?? '') + space(text, d?.text, '') }); notify(T.dictation.waits(s.projects[id!]?.name ?? T.newProject));
}
let attempt = 0;
/** Opens a section of the sidebar. The conversation waits underneath, so its text and its place stay. */
export const go = (view: SectionView) => { attempt++; set({ view, preview: null }); };
export async function open(id: string) {
  const ta = ++attempt, r = await api.open(id); if (!r || ta !== attempt) return;
  switchTo(id, { entries: r.entries, state: r.state, thinking: r.thinking, ...view(r.agents), unread: without(s.unread, id) });
}
export function newProject() { attempt++; switchTo(null, { entries: [], state: NEW_PROJECT(), ...view(s.agents) }); refreshProjectAgents(); }
let creating = false;
export async function sendMessage(t: string, target?: Target) {
  const photos = target ? [] : s.photos, d = { photos: photos.filter(z => z.mini).map(({ name, data, width, height, mini }) => ({ name, data, width, height, mini })), files: photos.filter(z => !z.mini).map(({ name, data }) => ({ name, data })), target, chat: s.chat };
  if (s.active) { if (!target) set({ photos: [] }); return void api.sendMessage(s.active, t, d); }
  if (creating) return; creating = true; set({ photos: [] });
  try { const id = await api.create(t, newProjectChanges); newProjectChanges = {}; await open(id); drafts.delete(null); api.sendMessage(id, t, d); } catch { if (field()) field()!.value = t; set({ photos }); } finally { creating = false; }
}
/** Photos and files for the next message. Files that cannot be opened are reported by name. */
export async function addPhotos(files: Iterable<File>) {
  const where = s.active; let invalid: string | null = null;
  for (const p of files) {
    if (s.active !== where) return; if (s.photos.length >= 8) { notify(T.tooMany); break; }
    try { const z = await prepare(p); if (s.active === where) set({ photos: [...s.photos, z] }); } catch { invalid ??= p.name; }
  }
  if (invalid !== null) notify(T.badFile(invalid)); focusField();
}
export const removePhoto = (id: number | string) => { set({ photos: s.photos.filter(z => z.id !== id) }); focusField(); };
/** A chat with one agent or, for null, the conversation of the whole team. */
export const openChat = (k: AgentKey | null) => { set({ chat: k }); focusField(); };
export function setPanel(z: Partial<Pick<WindowState, 'panel' | 'tab' | 'panelWidth'>>) { set(z); try { localStorage.setItem('panel', JSON.stringify({ panel: s.panel, tab: s.tab, panelWidth: s.panelWidth })); } catch {} }
export const showTab = (tab: Tab) => setPanel({ panel: true, tab });
export const projectFiles = () => api.projectFiles(s.active!), showFile = (p: string) => api.showFile(s.active!, p), previewAddress = () => api.preview(s.active!);
export const pick = () => api.pick(s.active!), stopPicking = () => api.stopPicking(s.active!);
export async function returnToVersion(nr: string) { const r = await api.version(s.active!, nr); if (!r.ok) notify(T.versionBusy); }
export async function zip(id?: string) { const r = await api.zip(id ?? s.active!); if (r !== null) notify(r ? T.zipReady : T.zipError); }
/* ── settings and agents. The main process returns what it really saved ── */
export async function changeSetting<K extends keyof Choices>(k: K, v: Choices[K]) { set({ settings: { ...s.settings, [k]: v } }); const w = await api.set(k, v); set({ settings: { ...s.settings, [k]: w } }); if (k === 'animations') motion(); if (k === 'clock') setClock(w as Choices['clock']); }
const TEST = new URLSearchParams(location.search).has('still');
/** Without animations: always in tests, for the user according to the setting. */
function motion() { const without = TEST || s.settings.animations === false; MotionGlobalConfig.skipAnimations = without; document.documentElement.classList.toggle('still', without); }
/** An agent the settings no longer know. It has only what is needed to draw it in an old conversation. */
const UNKNOWN = { get name() { return T.formerAgent; }, get whom() { return T.toFormerAgent; }, description: '', can: [] as string[], color: 'sand', head: 'capsule', custom: true, deleted: true, model: '' } as WindowRole;
/** Joins the dictionary with the user's changes. Colors go to a style sheet as .ag-… classes, and a project with an unknown agent is still drawn. */
function buildRoles(agents: AgentViews, models: ModelInfo[] = s.models ?? []): WindowRoles {
  const roles = Object.fromEntries(Object.entries(agents).map(([k, a]) => { const t: Partial<RoleText> & Pick<RoleText, 'can'> = T.roles[k] ?? { can: [] }; return [k, { ...t, ...a, name: a.name ?? t.name!, whom: a.name ? null : t.whom!, description: a.description ?? t.description!, modelId: a.model, model: modelName(a.model, models) }]; }));
  let sheet: HTMLElement | null = document.getElementById('colors'); if (!sheet) { sheet = document.createElement('style'); sheet.id = 'colors'; document.head.append(sheet); }
  sheet.textContent = Object.entries(roles).map(([k, r]) => { const [a, light, dark] = COLORS[r.color]; return `.ag-${k}{--a:${a};--at:light-dark(${light},${dark})}`; }).join('');
  setNames(Object.fromEntries(Object.entries(roles).map(([k, r]) => [k, { name: r.name, whom: r.whom }])));
  return new Proxy(roles, { get: (o, k) => (typeof k === 'string' && !(k in o) ? UNKNOWN : o[k as string]) });
}
/** Agents as they work in the open project: the pattern from the settings plus the changes made only here. */
const view = (projectAgents: AgentViews) => ({ projectAgents, roles: buildRoles(projectAgents) });
/** The settings are the pattern for everyone. A project with its own changes must adapt to a new pattern. */
async function refreshProjectAgents() {
  if (!Object.keys(s.state?.changes ?? {}).length) return; const where = s.active, a = await api.agentsOfProject(where, newProjectChanges); if (a && s.active === where) set(view(a));
}
const acceptAgents = (agents: AgentViews) => { set({ agents, ...(!Object.keys(s.state?.changes ?? {}).length ? view(agents) : {}) }); return refreshProjectAgents(); };
/** Changes an agent or the whole team ("*") only in the open project. Before the first message the change waits in the window. */
export async function changeInProject(k: AgentKey, z: AgentChange | null) {
  const id = s.active; if (id) { const a = await api.changeInProject(id, k, z); if (a && s.active === id) set(view(a)); return; }
  const n = { ...newProjectChanges }; if (z === null) delete n[k]; else n[k] = Object.fromEntries(Object.entries({ ...n[k], ...z }).filter(([, v]) => v !== null)); if (n[k] && !Object.keys(n[k]).length) delete n[k];
  newProjectChanges = n; set({ state: { ...s.state!, changes: n } }); const a = await api.agentsOfProject(null, n); if (a && s.active === null) set(view(a));
}
/** One model for all agents, in all projects. Null: according to the work mode. */
export async function changeTeamModel(m: ModelId | null) { const r = await api.teamModel(m); set({ settings: { ...s.settings, teamModel: r.teamModel } }); acceptAgents(r.agents); }
export const agentInstructions = (k: AgentKey, inProject?: boolean) => api.instructions(k, inProject ? s.active : null), skillContent = (id: string) => api.skillContent(id);
/** Copies a skill from the user's folder and turns it on for the agent whose screen asked for it. */
export async function addSkill(k: AgentKey) { const r = await api.addSkill(k); if (!r) return; set({ skills: r.skills }); await acceptAgents(r.agents); notify(r.id ? T.skillAdded : T.skillError[(r as Refusal).reason] ?? T.skillError.error); }
const webSkillError = (r: Refusal) => (r.reason === 'limited' ? T.webSkillError.limited(r.when ? timeOf(r.when) : null) : T.webSkillError[r.reason as 'badLink'] ?? T.webSkillError.error);
/** The skills behind a GitHub link, or `error`: what to tell the user. */
export async function findWebSkills(link: string): Promise<{ error: string } | { error?: undefined; repo: string; skills: WebSkill[] }> { const r = await api.findWebSkills(link); return r.reason ? { error: webSkillError(r as Refusal) } : r as Exclude<typeof r, Refusal>; }
/** Downloads one of the skills just found and turns it on for the agent. Returns what went wrong, or null. */
export async function addWebSkill(k: AgentKey, path: string) { const r = await api.addWebSkill(k, path); if (!r.id) return webSkillError(r as Refusal); set({ skills: r.skills }); await acceptAgents(r.agents); notify(T.skillAdded); return null; }
export const seeWebSkill = (path: string) => api.seeWebSkill(path);
export async function deleteSkill({ id, name }: Pick<OwnSkill, 'id' | 'name'>) { const r = await api.deleteSkill(id); set({ skills: r.skills }); await acceptAgents(r.agents); notify(T.skillDeleted(name)); }
export async function saveBackup() { const r = await api.saveBackup(); if (r !== null) notify(r ? T.backupSaved : T.backupError); }
export async function loadBackup() {
  const r = await api.loadBackup(); if (r === null) return; if (!r) return notify(T.backupInvalid);
  set({ settings: r.settings, skills: r.skills }); motion(); setClock(r.settings.clock); acceptLanguage(r.language, { agents: r.agents }); refreshProjectAgents(); notify(T.backupLoaded);
}
export async function saveConversation(id: string) { const r = await api.saveConversation(id); if (r !== null) notify(r ? T.conversationSaved : T.conversationError); }
export const changeAgent = async (k: AgentKey, z: AgentChange) => acceptAgents(await api.changeAgent(k, z));
/** An agent made for one project stays on the team for good. */
export async function keepAgent(d: AgentChange & { name: string }) { const r = await api.addAgent(d); await acceptAgents(r.agents); if (r.k) notify(T.agentKept(d.name)); }
export async function addAgent(d: AgentChange) { const r = await api.addAgent(d); acceptAgents(r.agents); if (r.k) set({ agent: null }); return r.k; }
/** A note disappears from the agent's memory. "Undo" writes it back. */
export async function forget(k: AgentKey, n: Note) { acceptAgents(await api.forget(k, n.id)); notify(T.forgottenNote, async () => { set({ toast: null }); acceptAgents(await api.memorize(k, n)); }); }
export async function deleteAgent(k: AgentKey) { const n = s.roles[k]!.name; set({ agent: null }); acceptAgents(await api.deleteAgent(k)); notify(T.agentDeleted(n), async () => { set({ toast: null }); acceptAgents(await api.restoreDeletedAgent(k)); }); }
/** Recommended settings that can be undone, because the wishes may have taken long to write. */
export async function resetAgent(k: AgentKey) { const { name, color, head, model, effort, wishes, skillIds: skillLibrary, web, commands } = s.agents[k]!, i = await api.instructions(k), webOn = s.settings.internet !== false; acceptAgents(await api.resetAgent(k)); notify(T.agentReset(s.roles[k]!.name), async () => { set({ toast: null }); await changeAgent(k, { name, color, head, model, effort, wishes, skillIds: skillLibrary, commands, instructions: i!.customized ? i!.content : null, ...(webOn && { web }) }); }); }
export async function changeMode(t: Mode) { set({ settings: { ...s.settings, mode: t } }); const r = await api.mode(t); acceptAgents(r.agents); set({ settings: { ...s.settings, mode: r.mode, teamModel: r.teamModel } }); }
export const changeLineup = (list: AgentKey[]) => api.lineup(s.active!, list);
/** `scope`: whether the agent's screen changes it everywhere or only in the open project. */
export const openSettings = (section: Section = 'general', agent: AgentKey | null = null, scope: Scope = 'everywhere') => set({ section, agent, scope }), closeSettings = () => { set({ section: null, agent: null, scope: 'everywhere' }); focusField(); };
export const checkForUpdates = () => api.checkForUpdates(), projectsFolder = () => api.projectsFolder(), page = (n: Parameters<WindowApi['page']>[0]) => api.page(n), installClaude = () => api.installClaude();
/** Asks Claude Code whether it is installed and whether someone is signed in. */
export async function checkClaude() { if (s.checking) return s.claude.ok; set({ checking: true }); try { set({ claude: await api.claude() }); } finally { set({ checking: false }); } return s.claude.ok; }
export function finishIntroduction() { set({ intro: false }); if (!s.settings.welcomed) changeSetting('welcomed', true); focusField(); }
export const answer = (w: string, o: Answer) => api.answer(s.active!, w, o);
export const stopOrResume = () => (s.state!.phase === 'work' ? api.stop(s.active!) : api.resume(s.active!));
export function rename(id: string, n: string) { set({ renaming: null }); n = n.trim(); if (n && n !== s.projects[id]?.name) { set({ projects: { ...s.projects, [id]: { ...s.projects[id]!, name: n } } }); api.rename(id, n); } }
export const files = (id?: string) => api.folder(id ?? s.active!), openInBrowser = () => api.openInBrowser(s.active!), signInNow = () => api.signInNow(), appUsage = () => api.appUsage();
/* ── updating. update: null, 'waiting' (until the team finishes), 'running', 'done'; in the stand-in window also 'long' and 'manually' ── */
const working = () => Object.values(s.projects).some(p => p.phase === 'work');
/** An update that waits starts when neither the team nor dictation is busy. */
export function continueUpdate() { const free = () => s.update === 'waiting' && !working() && !s.dictation; if (free()) setTimeout(() => { if (free()) { set({ update: null }); startUpdate(); } }, TEST ? 0 : 2500); }
export const painted = () => api.painted(), closingStep = (step: ClosingStep) => api.closing(step), openApp = () => api.openApp(), dontWait = () => set({ update: null });
export async function startUpdate(origin: Point | null = null) {
  if (s.update === 'running' || !s.newVersion) return; if (working() || s.dictation) return set({ update: 'waiting', updateOrigin: null, updateLater: false });
  if (field()) drafts.set(s.active, { text: field()!.value, photos: s.photos });
  set({ update: 'running', updateTo: s.newVersion, updateOrigin: origin, updateLater: false });
  const list = [...drafts].filter(([, d]) => d.text || d.photos?.length).map(([id, d]) => ({ id, text: d.text, photos: d.photos ?? [] }));
  await new Promise(r => setTimeout(r, TEST ? 0 : 1000));     // a moment for the overlay to spread
  const w = await api.installUpdate({ active: s.active, drafts: list }).catch(() => 'error');
  if (w === 'work') set({ update: 'waiting' }); else if (w !== 'running') { set({ update: null }); notify(T.update.error); }
}
export const dismissDone = () => { set({ update: null, section: null, updatedTo: s.updateTo }); focusField(); };
/** The stand-in window: only the animation, no projects. */
export async function startUpdateWindow() { const d = await api.updateWindow(); s = { ...s, settings: d.settings as WindowState['settings'] }; motion(); acceptLanguage(d.language, { models: d.models, agents: d.agents }); set({ done: true, update: 'running', updateTo: d.toVersion }); }
let clock: ReturnType<typeof setTimeout> | undefined;
/** `undo` is the action of the button, `label` its name when it is not "Undo". */
export function notify(text: string, undo?: () => unknown, label?: string) { clearTimeout(clock); set({ toast: { text, undo, label } }); clock = setTimeout(() => set({ toast: null }), 15000); }
export async function preview() { const address = await api.preview(s.active!); if (address) set({ preview: address }); else notify(T.filesMissing); }
/** A copy of the user's folder as a new project. */
export async function openExisting() { const r = await api.openFolder(); if (!r) return; if (!r.id) return notify(T.folderRefused[(r as { reason: string }).reason] ?? T.folderRefused.error); set({ toast: null }); await open(r.id); }
/** The window with the routines of a project: the whole list, one routine or a new one ("fresh"). */
export const openRoutines = (id: string, routine: string | null = null) => set({ routinesOfProject: id, routine: routine === 'fresh' && (s.projects[id]?.routines?.length ?? 0) >= MAX_ROUTINES ? null : routine });
export const setRoutine = (id: string, r: RoutineChange) => api.setRoutine(id, r);
export async function deleteRoutine(id: string, r: Routine) { await api.deleteRoutine(id, r.id); notify(T.routineDeleted, async () => { set({ toast: null }); await api.setRoutine(id, { ...r, id: undefined }); }); }
export async function runRoutine({ project, id, due }: LateRoutine) { await api.runRoutine(project, id, due); if (project !== s.active || s.view !== 'project') await open(project); }
export const skipRoutine = ({ project, id, due }: LateRoutine) => api.skipRoutine(project, id, due);
/** A pinned project is always at the top of the list. */
export function pin(id: string) { const p = s.projects[id]; if (!p) return; set({ projects: { ...s.projects, [id]: { ...p, pinned: !p.pinned } } }); api.pin(id, !p.pinned); }
/** The window searches names at once; the main process searches conversations a moment after the last letter. */
let searching: ReturnType<typeof setTimeout> | undefined;
export function search(q: string) {
  clearTimeout(searching); const long = simplify(q.trim()).length >= 2; set({ search: q, ...(!long && { found: {} }) });
  if (long) searching = setTimeout(async () => { const found = await api.search(q); if (s.search === q) set({ found }); }, 150);
}
export async function remove(id: string) {
  const p = s.projects[id]; if (!p) return; const previous = id === s.active, { view } = s;
  deleting.add(id); set({ projects: without(s.projects, id), unread: without(s.unread, id) });
  if (previous) { const n = inOrder(s.projects)[0]; if (n) await open(n.id); else newProject(); if (view !== 'project') go(view); }
  const r = await api.remove(id); deleting.delete(id);
  if (!r.ok) { set({ projects: { ...s.projects, [id]: { ...p, phase: p.phase === 'work' ? 'stop' : p.phase, asks: false } } }); return notify(r.reason === 'busy' ? T.filesBusy : T.notDeleted); }
  drafts.delete(id); notify(T.inArchive(p.name), () => restoreItem(r.archive)); refreshArchive();
}
export async function restoreItem(name: string) {
  set({ toast: null }); const w = await api.undo(name); refreshArchive();
  if (!w) return notify(T.notRestored);
  set({ projects: { ...s.projects, [w.id]: w } }); await open(w.id);
}
const refreshArchive = async () => set({ archive: await api.archive() });

api.listen((type, d, id) => {
  if (deleting.has(id)) return;
  if (type === 'project') {
    const previous = s.projects[id!], isNew = id !== s.active && ((d.asks && !previous?.asks) || (d.phase !== 'work' && previous?.phase === 'work'));
    set({ projects: { ...s.projects, [id!]: d }, ...(isNew && { unread: { ...s.unread, [id!]: true } }) });
    return continueUpdate();
  }
  // Without an answer the main process asks in a system window, so before the start there is none.
  if (type === 'closing') return void (s.done && set({ closing: d }));
  if (type === 'lateRoutines') return set({ lateRoutines: d });
  if (type === 'dictation') return set({ speech: d });
  if (type === 'update') return set({ newVersion: d, updateLater: d === s.newVersion && s.updateLater });
  if (type === 'updateWindow') return set({ update: d });
  if (type === 'models') return set({ models: d, roles: buildRoles(s.projectAgents, d) });
  if (type === 'agents') return void acceptAgents(d);
  if (type === 'limit') return set({ settings: { ...s.settings, limit: d } });
  if (type === 'load') return set({ load: d });
  if (type === 'show') { if (s.section) closeSettings(); return void (id !== s.active || s.view !== 'project' ? open(id!) : 0); }
  if (id !== s.active) return;
  if (type === 'agentsOfProject') return set(view(d));
  if (type === 'entry') { const i = s.entries.findIndex(x => x.id === d.id); set({ entries: i < 0 ? [...s.entries, d] : s.entries.with(i, d), fresh: d.id }); }
  else if (type === 'state') set({ state: d }); else if (type === 'thinking') set({ thinking: d });
});
function acceptLanguage(language: LanguageInfo, z: { agents?: AgentViews; models?: ModelInfo[] } = {}) { setLanguage(language); const agents = z.agents ?? s.agents, projectAgents = z.agents ?? s.projectAgents; set({ ...z, language, agents, projectAgents, roles: buildRoles(projectAgents, z.models) }); }
/** Changing the language draws the window again, so the unsent text has to be carried over. */
export async function changeLanguage(choice: string) { const t = field()?.value, j = await api.language(choice); acceptLanguage(j); requestAnimationFrame(() => { if (field() && t) field()!.value = t; }); }
export async function start() {
  // Routines and the speech model are asked for last: start() can take seconds, and a state read earlier would cover a newer one that came in the meantime.
  const r = await api.start(), [lateRoutines, speech] = await Promise.all([api.lateRoutines(), api.speech()]), projects = Object.fromEntries(r.projects.map(p => [p.id, p]));
  s = { ...s, settings: r.settings, skills: r.skills }; motion(); setClock(r.settings.clock); acceptLanguage(r.language, { models: r.models, agents: r.agents });
  set({ done: true, lateRoutines, speech, newVersion: r.newVersion, folder: r.folder, load: s.load ?? r.load, version: r.version, claude: r.claude, intro: !r.settings.welcomed && !r.projects.length, projects, ...(r.restored?.fresh && r.restored.succeeded && { update: 'done', updateTo: r.version }), ...(r.restored?.fresh && { opening: false }) });
  for (const d of r.restored?.drafts ?? []) drafts.set(d.id, { text: d.text, photos: d.photos.map((z, i) => ({ ...z, id: `p${i}` })) });
  const p = r.restored, last = p?.fresh ? s.projects[p.active!] ?? (p.fromVersion && p.active === null ? null : inOrder(s.projects)[0]) : inOrder(s.projects)[0]; if (last) await open(last.id); else newProject(); refreshArchive();
  // The draft returns to the field only once the field is on the screen.
  if (p?.drafts?.length) setTimeout(() => { const d = drafts.get(s.active); if (d && field() && !field()!.value) { field()!.value = d.text; set({ photos: d.photos }); } }, 50);
  if (p?.fresh && !p.succeeded) { painted(); notify(T.update.failed); }
}
