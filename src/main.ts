// The main process: the window, project folders and the link between the interface and the team engine.
import { app, BrowserWindow, ipcMain, type MediaAccessPermissionRequest, type Session, type WebContents, net, powerSaveBlocker, protocol, screen, session, shell, nativeTheme, dialog, Notification, utilityProcess } from 'electron';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { watchLoad } from './load.ts';
import { Team, isInside, type RateLimit, type TeamOptions } from './team.ts';
import { Browser } from './browser.ts';
import { fileResponse } from './file-response.ts';
import { Storage } from './storage.ts';
import { isOldSettings, keepOriginal, readSettings } from './legacy-format.ts';
import { Archive } from './archive.ts';
import { Versions } from './versions.ts';
import { pick, cancelPicking } from './element-picker.ts';
import { savePhotos } from './photos.ts';
import { saveFiles } from './attachments.ts';
import { fragment } from './search.ts';
import { inspect, copyFiles } from './folder.ts';
import { dueRoutines } from './routines.ts';
import { saveZip } from './zip.ts';
import { Agents, MODES } from './agents.ts';
import { SkillLibrary } from './skills.ts';
import { findSkills, downloadSkill, type FoundSkills } from './github-skill.ts';
import { Models } from './models.ts';
import { gather, accept, conversation } from './settings-backup.ts';
import { resumeDelay } from './update-schedule.ts';
import { THEMES, SIZES, type Size, type Theme } from './appearance.ts';
import { LANGUAGES } from './i18n.ts';
import { watchUpdates, type Install } from './updates.ts';
import { UpdateHandover, setBoundsExactly } from './update-handover.ts';
import { Closing } from './closing.ts';
import { Dictation } from './dictation.ts';
import type { Failure } from './shared/common.ts';
import type { AnyEntry, Phase, SavedConversation } from './shared/conversation.ts';
import type { ClaudeStatus, Handlers, LateRoutine, ProjectFile, ProjectRow, WindowApi } from './shared/ipc.ts';
import type { Choices, LanguageInfo, Settings, WindowSettings } from './shared/settings.ts';
import type { Bounds, Draft, Restored } from './shared/update.ts';

const HERE = import.meta.dirname, HIDDEN = process.argv.includes('--hidden');
// Installed app: projects in Documents, conversations in the app data. Development and tests: everything in one folder.
// Names on disk stay Polish in the whole app (rozmowy = conversations, projekty = projects, wersje = versions, umiejetnosci = skills, ustawienia = settings, modele = models, dziennik = log):
// installed copies already have these files, so a new name would hide the user's projects.
const separateRoot = process.argv.find(a => a.startsWith('--root='))?.slice(7), installed = app.isPackaged && !separateRoot;
const ROOT = separateRoot ?? (installed ? app.getPath('userData') : path.dirname(HERE)), PROJECTS = installed ? path.join(app.getPath('documents'), app.getName()) : path.join(ROOT, 'projekty');
// A separate window profile, so development and tests do not block the installed app.
if (separateRoot) app.setPath('userData', path.join(separateRoot, 'window')); else if (!app.isPackaged) app.setPath('userData', path.join(app.getPath('appData'), 'OpenBlips-dev'));
if (installed) app.setAppUserModelId('app.openblips.desktop');     // the installer's shortcut has the same id; without it Windows shows no notifications
const runFile = promisify(execFile);
const KINDS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; form-action 'self'";

// "projekt" (project) is part of every project's address, and the browser keeps game scores and other saved data by address. Renaming it would erase them.
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const folders = new Map<string, string>();     // host → project folder
function serve(s: Session) {
  if (s.protocol.isProtocolHandled('projekt')) return;
  s.protocol.handle('projekt', async req => {
    const u = new URL(req.url), folder = folders.get(u.host), nothing = (code: number) => new Response('', { status: code });
    if (!folder) return nothing(404);
    const target = path.join(folder, decodeURIComponent(u.pathname) === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!isInside(folder, target)) return nothing(403);
    try { return fileResponse(await fs.promises.readFile(target), { 'content-type': KINDS[path.extname(target).toLowerCase()] ?? 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-store' }, req.headers.get('range')); } catch { return nothing(404); }
  });
}

const BACKDROP = () => (nativeTheme.shouldUseDarkColors ? '#111013' : '#efedf3'), SCREEN = () => (nativeTheme.shouldUseDarkColors ? '#1c1b1e' : '#ffffff'), TITLE_BAR = () => ({ color: '#00000000', symbolColor: nativeTheme.shouldUseDarkColors ? '#a9a6ae' : '#1b1a1f', height: Math.round(52 * settings.size) });
let foundSkills: FoundSkills | null = null, win: BrowserWindow | null | undefined, claude: string | null = null, closing = false, install: Install | null = null, newVersion: string | null = null;
const logLine = (...t: unknown[]) => { const l = `${new Date().toISOString().slice(11, 19)} ${t.join(' ')}`; console.log(l); fs.promises.appendFile(path.join(ROOT, 'dziennik.log'), `${l}\n`).catch(() => {}); };
fs.mkdirSync(PROJECTS, { recursive: true });
try { const d = path.join(ROOT, 'dziennik.log'); if (fs.statSync(d).size > 2e6) fs.renameSync(d, `${d}.stary`); } catch {}

/* ── language: the user's choice or the language of Windows ── */
const SETTINGS_FILE = path.join(ROOT, 'ustawienia.json'), fromArgument = process.argv.find(a => a.startsWith('--lang='))?.slice(7);
/** Default settings and the values that may be saved. */
const BOOLEAN = (v: unknown) => typeof v === 'boolean', ALLOWED: Record<keyof Choices, (v: unknown) => boolean> = { notifications: BOOLEAN, sound: BOOLEAN, animations: BOOLEAN, backupModel: BOOLEAN, welcomed: BOOLEAN, look: v => THEMES.includes(v as Theme), size: v => SIZES.includes(v as Size), sending: v => ['enter', 'ctrl'].includes(v as string),
  wideView: BOOLEAN, clock: v => ['auto', '12', '24'].includes(v as string), aboutMe: v => typeof v === 'string' && v.length <= 2000, access: v => ['full', 'ask'].includes(v as string), internet: BOOLEAN, questions: v => ['normalQuestions', 'fewQuestions', 'noQuestions'].includes(v as string), fixRounds: v => [0, 1, 2, 4].includes(v as number), autoStart: BOOLEAN, remember: BOOLEAN, stayAwake: BOOLEAN, autoResume: BOOLEAN, openWithWindows: BOOLEAN };
const DEFAULTS: Omit<Settings, 'agents' | 'mode' | 'teamModel' | 'memory'> = { language: 'auto', look: 'auto', size: 1, animations: true, sending: 'enter', notifications: true, sound: true, backupModel: true, welcomed: false, limit: null,
  wideView: false, clock: 'auto', aboutMe: '', access: 'full', internet: true, questions: 'normalQuestions', fixRounds: 2, autoStart: false, remember: true, stayAwake: true, autoResume: false, openWithWindows: false };
/** What goes into a settings backup. Starting with Windows and what concerns only this computer stays out. */
const IN_BACKUP = [...Object.keys(ALLOWED).filter(k => !['openWithWindows', 'welcomed'].includes(k)), 'language'];
/** `agents`, `mode`, `teamModel` and `memory` are filled in below by the Agents class. */
let settings = { ...DEFAULTS } as Settings;
try { const saved: unknown = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); if (isOldSettings(saved)) keepOriginal(SETTINGS_FILE, path.join(ROOT, 'ustawienia-old-format.json')); settings = { ...settings, ...readSettings(saved) as Partial<Settings> }; } catch {}
for (const [k, ok] of Object.entries(ALLOWED)) if (!ok(settings[k as keyof Choices])) (settings as Record<keyof Choices, unknown>)[k as keyof Choices] = DEFAULTS[k as keyof Choices];
if (fromArgument) settings.language = fromArgument;
const language = () => (LANGUAGES[settings.language as 'pl'] ? settings.language as LanguageInfo['language'] : /^pl\b/i.test(app.getPreferredSystemLanguages()[0] ?? '') ? 'pl' : 'en'), T = () => LANGUAGES[language()];
/** How dates and times are written. English follows the habits set in Windows (AM/PM or 24 hours). */
const languageInfo = (): LanguageInfo => ({ choice: LANGUAGES[settings.language as 'pl'] ? settings.language : 'auto', language: language(), locale: language() === 'pl' ? 'pl-PL' : /^en\b/i.test(app.getSystemLocale()) ? app.getSystemLocale() : 'en-GB' });
function saveSettings() {
  try { fs.writeFileSync(`${SETTINGS_FILE}.nowy`, JSON.stringify(settings)); fs.renameSync(`${SETTINGS_FILE}.nowy`, SETTINGS_FILE); } catch (e) { logLine('settings not saved', (e as Error).message); }
}
const skillLibrary = new SkillLibrary(path.join(ROOT, 'umiejetnosci'), logLine), models = new Models(path.join(ROOT, 'modele.json'), { log: logLine, folder: ROOT }), agents = new Agents(settings, saveSettings, { skills: () => skillLibrary.known(), models: () => models.known() });
/** Asks Claude Code about the account's models. When the list is new, the window gets it at once. */
async function refreshModels() { if (await models.refresh(claude) && win && !win.isDestroyed()) win.webContents.send('event', 'models', models.list(), null); }
const dictation = new Dictation({ root: path.join(ROOT, 'modele-mowy'), log: logLine, fetch: (u, o) => net.fetch(u, o), fork: folder => utilityProcess.fork(path.join(HERE, 'dictation-worker.ts'), [folder], { serviceName: 'OpenBlips dictation', stdio: 'ignore' }), tell: d => { if (win && !win.isDestroyed()) win.webContents.send('event', 'dictation', d, null); } });
const updateHandover = new UpdateHandover({ root: ROOT, updateWindow: separateRoot ? path.join(ROOT, 'update-window') : path.join(app.getPath('temp'), `${app.getName()}-update`), log: logLine });
/** Where we come back from after an update. The installer adds `--updated`, also when the previous version could not remember anything yet. */
const restored: Restored | null = updateHandover.collect(app.getVersion()) ?? (process.argv.includes('--updated') ? { fromVersion: null, fresh: true, succeeded: true } : null), afterUpdate = !!restored?.fresh;
/** The window background. The window opens under a cover, and after a successful update under the overlay, so until it shows it has their color. Otherwise another one would flash before the first frame. */
let covered = afterUpdate ? !!restored!.succeeded : !HIDDEN; const WINDOW_BACKDROP = () => (covered ? SCREEN() : BACKDROP());
if (restored) logLine('after update', `${restored.fromVersion ?? '?'} → ${app.getVersion()}`);
nativeTheme.themeSource = ({ light: 'light', dark: 'dark' } as const)[settings.look as 'light'] ?? 'system';
/** One setting from the window. Theme and size work at once. */
function set<K extends keyof Choices>(key: K, v: unknown): Choices[K] {
  if (!Object.hasOwn(ALLOWED, key) || !ALLOWED[key](v)) return settings[key];
  (settings as Choices)[key] = v as Choices[K]; saveSettings();
  if (key === 'look') nativeTheme.themeSource = ({ light: 'light', dark: 'dark' } as const)[v as 'light'] ?? 'system';
  if (key === 'size') zoom(); if (key === 'openWithWindows' && installed) app.setLoginItemSettings({ openAtLogin: v as boolean });
  if (key === 'stayAwake') keepAwake(); if (key === 'autoResume') for (const id of projects.keys()) scheduleResume(id);
  if (key === 'internet') broadcastAgents(); return v as Choices[K];
}
const zoom = () => { if (!win || win.isDestroyed()) return; win.webContents.setZoomFactor(settings.size); win.setTitleBarOverlay(TITLE_BAR()); };
/** How much of the limit is used. Claude Code reports it with every piece of work, so the number is from the last turn. */
function storeLimit(i: RateLimit) {
  const o = i?.unifiedWindows; if (!o) return; const field = (x: NonNullable<RateLimit['unifiedWindows']>['five_hour']) => (typeof x?.utilization === 'number' ? { count: Math.min(1, Math.max(0, x.utilization)), resetsAt: x.resetsAt ?? null } : null);
  settings.limit = { when: Date.now(), fiveHours: field(o.five_hour), week: field(o.seven_day) }; saveSettings(); if (win && !win.isDestroyed()) win.webContents.send('event', 'limit', settings.limit, null);
}
function changeLanguage(j: string) { settings.language = LANGUAGES[j as 'pl'] ? j : 'auto'; saveSettings(); return languageInfo(); }
const storage = new Storage(path.join(ROOT, 'rozmowy'), logLine);
const archive = new Archive(installed ? path.join(PROJECTS, '_archive') : path.join(ROOT, '_archiwum', 'projekty'));
const versions = new Versions(installed ? path.join(PROJECTS, '_versions') : path.join(ROOT, 'wersje'));
const projects = new Map<string, { team: Team; browser: Browser; address: string }>();    // id → { team, browser, address }; teams work no matter which project is on the screen

/** Looks for the official Claude Code and asks it about sign-in. The app does not touch the sign-in data. */
async function checkClaude(): Promise<ClaudeStatus> {
  const candidates = [path.join(os.homedir(), '.local', 'bin', 'claude.exe')];
  try { candidates.push(...(await runFile('where.exe', ['claude'], { windowsHide: true })).stdout.split(/\r?\n/).filter(x => x.toLowerCase().endsWith('.exe'))); } catch {}
  claude = candidates.find(k => fs.existsSync(k)) ?? null;
  if (!claude) return { ok: false, reason: 'missing' };
  try { const s: { loggedIn?: unknown; subscriptionType?: unknown } = JSON.parse((await runFile(claude, ['auth', 'status', '--json'], { windowsHide: true, timeout: 20000 })).stdout); return s.loggedIn ? { ok: true, plan: typeof s.subscriptionType === 'string' ? s.subscriptionType.slice(0, 30) : null } : { ok: false, reason: 'signIn' }; }
  catch { return { ok: false, reason: 'signIn' }; }
}

/** Opens the official Claude Code sign-in in a separate window. Only Claude Code sees the password and the code. */
function signInNow() {
  if (!claude) return false;
  inWindow(T().signInWindow, `"${claude}" auth login`); return true;
}
const inWindow = (title: string, command: string) => spawn('cmd.exe', ['/d', '/s', '/c', `"start "${title}" ${command}"`], { windowsVerbatimArguments: true, windowsHide: true, detached: true, stdio: 'ignore' }).unref();
/** The official command from code.claude.com/docs/en/setup, in a visible window that stays open so that any error can be read. */
function installClaude() { logLine('installing Claude Code'); inWindow(T().installWindow, `powershell.exe -NoLogo -NoProfile -NoExit -Command "irm https://claude.ai/install.ps1 | iex"`); }

/** A row of the project list. */
function row(id: string): ProjectRow {
  const { state, changedAt } = projects.get(id)!.team, who = Object.keys(state.agents).find(k => ['working', 'asks'].includes(state.agents[k]!.state));
  return { id, name: state.name || state.title, phase: state.phase, who: state.phase === 'work' ? who ?? 'planner' : null, asks: state.phase === 'work' && state.agents[who!]?.state === 'asks', lineup: state.lineup, finishedTeam: state.lineup.length > 1 && state.lineup.every(k => state.finished.includes(k)), pinned: state.pinned === true, routines: state.routines ?? [], changedAt };
}
/** A Windows notification when the team has finished or is asking something while the window is hidden. */
function notify(id: string) {
  if (!settings.notifications || !win || win.isDestroyed() || (win.isFocused() && !HIDDEN)) return;
  const { state, entries } = projects.get(id)!.team, w = row(id), last: AnyEntry | undefined = entries.findLast(x => !['info', 'steps'].includes(x.t));
  const body = w.asks ? T().notifyQuestion : state.phase === 'limit' ? T().limitTitle : state.phase === 'error' ? T().interruptedTitle : last?.t === 'final' ? T().notifyDone : last?.who && last.who !== 'planner' ? T().notifyTeamReply : T().notifyReply;
  logLine('notification', id, body); if (HIDDEN) return;
  win.flashFrame(true); if (!Notification.isSupported()) return;
  const n = new Notification({ title: w.name, body, silent: !settings.sound }); notifications.add(n);
  n.on('click', () => { notifications.delete(n); if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); win.webContents.send('event', 'show', null, id); }); n.on('close', () => notifications.delete(n));
  n.on('show', () => logLine('notification shown', id)); n.on('failed', (_e, b) => { notifications.delete(n); logLine('notification failed', id, b); }); n.show();
}
/** The computer does not sleep while any team is working. The screen may turn off. */
let awakeBlocker: number | null = null;
function keepAwake() {
  const needed = settings.stayAwake && !closing && [...projects.values()].some(p => p.team.state.phase === 'work');
  if (needed && awakeBlocker === null) awakeBlocker = powerSaveBlocker.start('prevent-app-suspension'); else if (!needed && awakeBlocker !== null) { powerSaveBlocker.stop(awakeBlocker); awakeBlocker = null; }
}
/** After a limit the team can return to work by itself, provided the user turned that on and changed nothing in the meantime. */
const resumeTimers = new Map<string, NodeJS.Timeout>();
function scheduleResume(id: string) {
  clearTimeout(resumeTimers.get(id)); resumeTimers.delete(id); const { team }: { team?: Team } = projects.get(id) ?? {}; if (!settings.autoResume || team?.state.phase !== 'limit') return;
  const delay = resumeDelay(team.entries.findLast(w => w.t === 'limit')?.when); if (delay === null) return; logLine('will resume on its own', id, `za ${Math.round(delay / 60000)} min`);
  const t = setTimeout(() => { resumeTimers.delete(id); if (settings.autoResume && projects.get(id)?.team.state.phase === 'limit') projects.get(id)!.team.resume(); }, delay); t.unref(); resumeTimers.set(id, t);
}
/** The project's agents with the changes made only in it. */
const agentsOfProject = (id: string) => agents.forWindow(projects.get(id)?.team.state.changes ?? {});
/** After a change that concerns everyone the window has to learn the agents again. */
function broadcastAgents() { if (win && !win.isDestroyed()) win.webContents.send('event', 'agents', agents.forWindow(), null); }
const notifications = new Set<Notification>();     // without this the system cleans the notification up before anyone clicks it
function addProject(id: string, title: string, data?: SavedConversation) {
  const folder = path.join(PROJECTS, id), host = `p-${id}`, address = `projekt://${host}/`; folders.set(host, folder);
  const browser = new Browser({ address, serve });
  let previous: { asks: boolean; phase: Phase } | null = null, previousChanges = JSON.stringify(data?.state?.changes ?? {});
  const send: TeamOptions['send'] = (type, d) => {
    if (closing || !projects.has(id)) return;
    if (win && !win.isDestroyed()) { win.webContents.send('event', type, d, id); if (type === 'state') win.webContents.send('event', 'project', row(id), id); }
    if (type !== 'thinking') storage.save(id, () => team.snapshot());
    if (type !== 'state') return;
    if (d.phase !== 'work') browser.close(); keepAwake(); const changesJson = JSON.stringify(d.changes ?? {}); if (changesJson !== previousChanges) { previousChanges = changesJson; win?.webContents.send('event', 'agentsOfProject', agents.forWindow(d.changes), id); }
    const { asks, phase } = row(id), worthKnowing = (asks && !previous?.asks) || (previous?.phase === 'work' && !['work', 'stop'].includes(phase)); if (phase !== previous?.phase) scheduleResume(id); previous = { asks, phase }; if (worthKnowing) notify(id);
  };
  const team = new Team({ folder, claude: () => claude, browser, send, title, appLanguage: () => T().forAgents, roles: () => agents.roles(team.state.changes), skillLibrary, memory: { memorize: (...a) => { const n = agents.memorize(...a); broadcastAgents(); return n; }, forget: (...a) => { const r = agents.forget(...a); if (r) broadcastAgents(); return r; } }, options: () => settings, backupModel: () => settings.backupModel, onLimit: storeLimit, saveVersion: async nr => { await versions.save(id, nr, folder); return versions.list(id); }, log: (...t) => logLine(`[${id}]`, ...t) });
  if (data) { team.restore(data); team.state.changes = agents.cleanProject(team.state.changes); }
  team.state.versions = versions.list(id);
  projects.set(id, { team, browser, address });
}
function freeId(word: string) { let id = word, n = 1; while (fs.existsSync(path.join(PROJECTS, id)) || storage.has(id) || versions.has(id)) id = `${word}-${++n}`; return id; }
const beingDeleted = new Set<string>();
async function deleteProject(id: string): Promise<{ ok: true; archive: string } | { ok: false; reason?: 'busy' }> {
  const p = projects.get(id); if (!p || beingDeleted.has(id)) return { ok: false };
  beingDeleted.add(id);
  try {
    p.team.stop(); await p.team.end; p.browser.close();
    storage.save(id, () => p.team.snapshot()); storage.now(id);
    const name = await archive.stash(id, p.team.folder, storage.file(id), versions.where(id));
    projects.delete(id); logLine('archived', name);
    return { ok: true, archive: name };
  } catch (e) { logLine('not removed', id, (e as Error).message); return { ok: false, reason: 'busy' }; }
  finally { beingDeleted.delete(id); }
}
async function undoDelete(name: string) {
  const old = archive.id(name); if (!old) return null;
  const id = freeId(old);
  try { await archive.restoreItem(name, path.join(PROJECTS, id), storage.file(id), versions.where(id)); } catch (e) { logLine('not restored', name, (e as Error).message); return null; }
  addProject(id, '', storage.read(id)); return row(id);
}
/** Goes back to the version from a result card. The state before going back is kept, so "Undo" works the same way. */
async function returnToVersion(id: string, nr: string) {
  const p = projects.get(id); if (!p || p.team.state.phase === 'work' || beingDeleted.has(id)) return { ok: false };
  beingDeleted.add(id);     // nobody else touches the project during this time
  try {
    p.browser.close(); const origin = p.team.entries.find((w: AnyEntry) => w.id === nr || w.before === nr), before = await versions.restoreItem(id, nr, p.team.folder);
    p.team.afterReturn({ version: nr, versionDate: origin?.time ?? Date.now(), before, versions: versions.list(id) }); return { ok: true };
  } catch (e) { logLine('version not restored', id, nr, (e as Error).message); return { ok: false }; }
  finally { beingDeleted.delete(id); }
}
/** Asks where to save and shows the finished file in its folder. */
async function zip(id: string) {
  const p = projects.get(id), name = row(id).name.replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').trim() || id;
  const { canceled, filePath } = await dialog.showSaveDialog(win!, { defaultPath: path.join(app.getPath('downloads'), `${name}.zip`), filters: [{ name: 'ZIP', extensions: ['zip'] }] });
  if (canceled || !filePath) return null;
  try { await saveZip(p!.team.folder, filePath); shell.showItemInFolder(filePath); return true; } catch (e) { logLine('ZIP not saved', id, (e as Error).message); return false; }
}
/** Project files for the "Files" tab: relative paths, without hidden ones, 500 at most. */
function projectFiles(folder: string) {
  const w: ProjectFile[] = [], walk = (where: string, count: number) => { let list: fs.Dirent[]; try { list = fs.readdirSync(path.join(folder, where), { withFileTypes: true }); } catch { return; }
    for (const e of list.sort((a, b) => +a.isDirectory() - +b.isDirectory() || a.name.localeCompare(b.name))) { if (w.length >= 500 || e.name.startsWith('.') || e.isSymbolicLink()) continue; const s = where ? `${where}/${e.name}` : e.name;
      if (e.isDirectory()) { if (count < 6) walk(s, count + 1); } else try { const st = fs.statSync(path.join(folder, s)); w.push({ path: s, size: st.size, changedAt: st.mtimeMs }); } catch {} } };
  walk('', 0); return w;
}
/** A project from an older app has no saved versions. We save it before the first change so there is something to go back to. */
async function saveOldProject(id: string) {
  const { state, entries, folder } = projects.get(id)!.team, last = entries.findLast(w => w.t === 'final'); if (!last || state.phase !== 'idle' || versions.has(id)) return;
  try { await versions.save(id, last.id, folder); state.versions = versions.list(id); state.currentVersion = last.id; } catch (e) { logLine('version not saved', id, (e as Error).message); }
}
function newProject(request: string, changes?: unknown) {
  const word = request.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').split('-').filter(x => x.length > 2).slice(0, 4).join('-').slice(0, 60) || 'project';
  const id = freeId(word);
  fs.mkdirSync(path.join(PROJECTS, id), { recursive: true });
  addProject(id, request.replace(/\s+/g, ' ').slice(0, 60)); projects.get(id)!.team.state.changes = agents.cleanProject(changes); logLine('new project', id);
  return id;
}

/** An existing folder as a new project. We work on a copy, and its first state is a version right away, so it can be restored. */
async function openFolder() {
  const { canceled, filePaths } = await dialog.showOpenDialog(win!, { title: T().openExisting, properties: ['openDirectory'] }); if (canceled || !filePaths[0]) return null;
  const o = inspect(filePaths[0], PROJECTS); if (!o.ok) return { reason: o.reason };
  const name = path.basename(filePaths[0]).slice(0, 60), id = newProject(name), { team } = projects.get(id)!;
  try { await copyFiles(filePaths[0], team.folder, o.files); } catch (e) { logLine('folder not copied', id, (e as Error).message); await deleteProject(id); return { reason: 'error' }; }
  team.adoptFolder(name, o.files, o.skipped); try { await versions.save(id, 'w0', team.folder); team.show({ versions: versions.list(id), currentVersion: 'w0' }); } catch (e) { logLine('version not saved', id, (e as Error).message); }
  return { id };
}
/* ── routines ── */
let lateRoutines = '[]';
/** A routine that is on time starts by itself, unless the team is stopped or waiting for something. Any other one asks: "Run it now?". */
function checkRoutines() {
  if (closing || !claude || updating) return; const now = Date.now(), list: LateRoutine[] = [];
  for (const [id, p] of projects) for (const { r, due, late } of dueRoutines(p.team.state.routines, now)) {
    const { asks, phase, name } = row(id), free = ['idle', 'work'].includes(phase) && !asks;
    if (!late) { if (free) { logLine('routine', id, r.id); p.team.runRoutine(r.id, due); } } else list.push({ project: id, id: r.id, name, text: r.text, due });
  }
  const s = JSON.stringify(list); if (s !== lateRoutines && win && !win.isDestroyed()) { lateRoutines = s; win.webContents.send('event', 'lateRoutines', list, null); }
}
/** The remembered window position, provided that monitor is still connected. */
function onScreen(b: Bounds | undefined) { if (!b || ![b.x, b.y, b.width, b.height].every(Number.isInteger)) return null; const e = screen.getDisplayMatching(b).workArea; return b.x < e.x + e.width - 80 && b.x + b.width > e.x + 80 && b.y >= e.y - 20 && b.y < e.y + e.height - 80 ? b : null; }
let shown = false;
/** After an update the window appears only once it is painted, and only then does the stand-in window disappear. */
function show() {
  if (shown || !afterUpdate || !win || win.isDestroyed()) return; shown = true;
  if (!HIDDEN) { zoom(); if (restored!.full) win.setFullScreen(true); else if (restored!.maximized) win.maximize(); win.setOpacity(0); win.show(); setTimeout(() => { if (win && !win.isDestroyed()) win.setOpacity(1); }, 250); }     // transparent until the first frame, otherwise an empty one would flash
  setTimeout(() => { updateHandover.announce(); covered = false; if (win && !win.isDestroyed()) win.setBackgroundColor(WINDOW_BACKDROP()); if (!HIDDEN) setTimeout(() => { if (win && !win.isDestroyed()) win.focus(); }, 400); }, 450); setTimeout(() => updateHandover.cleanUp().catch(e => logLine('not cleaned up after the update', (e as Error).message)), 8000);
}
/** Closing the window (src/closing.ts). In a hidden test window it goes at once, unless the test is about closing. */
const leaving = new Closing({
  working: () => workingProjects(), quiet: () => !!install?.now || (HIDDEN && !process.argv.includes('--closing')), seen: () => HIDDEN || (win!.isVisible() && !win!.isMinimized()), log: logLine,
  // The cover grows from the cross, so the buttons of Windows, which lie above the page, take its color and disappear in it.
  tell: o => { if (o === 'cover') win!.setTitleBarOverlay({ ...TITLE_BAR(), symbolColor: SCREEN() }); win!.webContents.send('event', 'closing', o, null); },
  askSystem: list => !list.length || !dialog.showMessageBoxSync(win!, { type: 'question', title: 'OpenBlips', message: list.length === 1 ? T().stillWorking(list[0]!.name) : T().stillWorkingMany(list.length), detail: T().afterClosing, buttons: [T().closeApp, T().stay], defaultId: 1, cancelId: 1, noLink: true }),
  save: () => {
    // The save must show work in progress; only then are the agents stopped.
    for (const p of workingProjects()) storage.save(p.id, () => projects.get(p.id)!.team.snapshot());
    storage.flush(); closing = true; keepAwake(); dictation.close();
    for (const { team, browser } of projects.values()) { team.stop(); browser.close(); }
  },
  fade: async ms => { const start = performance.now(); for (let t = 0; t < ms; t = performance.now() - start) { if (!win || win.isDestroyed()) return; win.setOpacity(1 - t / ms); await new Promise(r => setTimeout(r, 8)); } },
  end: () => { if (win && !win.isDestroyed()) { win.setOpacity(0); win.destroy(); } },     // not close(): a page that hangs could stop it
});
const workingProjects = () => [...projects.keys()].map(row).filter(p => p.phase === 'work');
let updating = false, taken = false;
/** Only the first painting of the window returns to its place. Reloading the view is ordinary. */
const takeRestored = () => { const p = taken ? null : restored; taken = true; return p; };
/** First the save and the stand-in window, then a normal close and the installer. While the team is working it does nothing: the window waits and asks again. */
async function installUpdate(d: { active: string | null; drafts: Draft[] } | undefined): Promise<'running' | 'missing' | 'work' | 'error'> {
  if (updating) return 'running'; if (!install || !newVersion) return 'missing'; if (workingProjects().length) return 'work'; updating = true;
  const maximized = win!.isMaximized(), full = win!.isFullScreen(), bounds = win!.getNormalBounds(), drafts = Array.isArray(d?.drafts) ? d.drafts : [], active = d?.active ?? null;
  try {
    updateHandover.memorize({ fromVersion: app.getVersion(), toVersion: newVersion, bounds, maximized, full, active, drafts });
    const standIn = !HIDDEN && await updateHandover.open({ bounds, maximized, full, size: settings.size, theme: nativeTheme.themeSource, background: SCREEN(), titleBar: TITLE_BAR(), log: path.join(ROOT, 'dziennik.log'), forWindow: { toVersion: newVersion, language: languageInfo(), models: models.list(), agents: agents.forWindow(), settings: { animations: settings.animations } } });
    if (workingProjects().length || !win || win.isDestroyed()) { if (standIn) updateHandover.close(); updateHandover.forget(); return 'work'; }
    install.now = true; win.close(); if (win && !closing) { install.now = false; updateHandover.close(); updateHandover.forget(); return 'work'; }
    return 'running';
  } catch (e) { logLine('update did not start', (e as Error).message); updateHandover.close(); return 'error'; } finally { updating = false; }
}

// Starting the app a second time shows the window that is already open.
if (!HIDDEN && !app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });

app.whenReady().then(() => {
  for (const d of storage.load()) try { addProject(d.id, '', d); } catch (e) { projects.delete(d.id); logLine('not loaded', d.id, (e as Error).message); }
  for (const id of projects.keys()) scheduleResume(id);
  setTimeout(checkRoutines, 3000).unref(); setInterval(checkRoutines, 20000).unref();
  serve(session.defaultSession);
  // The only thing allowed is sound from the microphone for our own page. A project in the preview is a frame of the same window, so the frame and the address matter too.
  const ourPage = (w: WebContents | null, address: string, d: { isMainFrame: boolean }) => !!win && w === win.webContents && d.isMainFrame && String(address).startsWith('file:');
  session.defaultSession.setPermissionRequestHandler((w, p, ok, d) => ok(p === 'media' && ourPage(w, d.requestingUrl, d) && (d as MediaAccessPermissionRequest).mediaTypes?.length === 1 && (d as MediaAccessPermissionRequest).mediaTypes![0] === 'audio'));
  session.defaultSession.setPermissionCheckHandler((w, p, address, d) => p !== 'media' || (ourPage(w, address, d) && d.mediaType === 'audio'));
  win = new BrowserWindow({
    width: 1360, height: 860, ...(afterUpdate && onScreen(restored!.bounds)), minWidth: 900, minHeight: 580, show: !HIDDEN && !afterUpdate, title: 'OpenBlips', backgroundColor: WINDOW_BACKDROP(),
    titleBarStyle: 'hidden', titleBarOverlay: TITLE_BAR(),
    webPreferences: { preload: path.join(HERE, 'window', 'dist', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: !HIDDEN },
  });
  if (afterUpdate && onScreen(restored!.bounds)) setBoundsExactly(win, restored!.bounds!);
  win.webContents.on('did-finish-load', zoom); if (afterUpdate) setTimeout(show, 10000); else setTimeout(() => updateHandover.cleanUp().catch(() => {}), 20000).unref();
  win.on('focus', () => win!.flashFrame(false));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => { if (e.url !== win!.webContents.getURL()) e.preventDefault(); });     // only loading the same window again is allowed
  win.on('close', e => { if (!leaving.request()) e.preventDefault(); }); win.on('session-end', () => leaving.save());
  nativeTheme.on('updated', () => { if (win && !win.isDestroyed() && !closing) { win.setTitleBarOverlay(TITLE_BAR()); win.setBackgroundColor(WINDOW_BACKDROP()); } });
  win.on('closed', () => { win = null; if (!install?.now) return app.quit();
    install(); setTimeout(() => { logLine('the installer did not start, opening the app again'); app.relaunch(); app.exit(0); }, 15000);     // if it works, this program no longer exists by then
  });
  win.loadFile(path.join(HERE, 'window', 'dist', 'index.html'), HIDDEN ? { query: { still: '1' } } : undefined);     // no animations in tests

  watchUpdates({ log: logLine, ready: n => { newVersion = n; win?.webContents.send('event', 'update', n, null); } }).then(f => { install = f; }).catch(e => logLine('updates do not work', (e as Error).message));

  const forWindow = () => Object.fromEntries(['look', 'size', 'animations', 'sending', 'notifications', 'sound', 'backupModel', 'welcomed', 'mode', 'limit', 'teamModel', 'wideView', 'clock', 'aboutMe', 'access', 'internet', 'questions', 'fixRounds', 'autoStart', 'remember', 'stayAwake', 'autoResume', 'openWithWindows'].map(k => [k, settings[k as keyof Settings]])) as WindowSettings;
  const z = (id: string | null | undefined) => (beingDeleted.has(String(id)) ? null : projects.get(String(id))), content = (t: string) => String(t).trim().slice(0, 4000);
  const load = watchLoad(() => !!win && !win.isDestroyed() && !win.isMinimized(), l => win!.webContents.send('event', 'load', l, null));
  // The seconds of processor time the app has used since the last question, as a share of all cores.
  let asked: { time: number; seconds: number } | null = null;
  const appUsage = () => { const m = app.getAppMetrics(), now = { time: Date.now(), seconds: m.reduce((n, p) => n + (p.cpu.cumulativeCPUUsage ?? 0), 0) }, before = asked; asked = now; return { cpu: before && now.time - before.time < 10_000 ? Math.max(0, (now.seconds - before.seconds) / ((now.time - before.time) / 1000) / os.cpus().length * 100) : null, memory: m.reduce((n, p) => n + (p.memory.privateBytes ?? p.memory.workingSetSize), 0) * 1024 }; };
  const handlers: Handlers<WindowApi> = {
    appUsage,
    start: async () => { const c = await checkClaude(); if (c.ok) refreshModels(); return { claude: c, models: models.list(), agents: agents.forWindow(), skills: skillLibrary.list(), language: languageInfo(), settings: forWindow(), version: app.getVersion(), projects: [...projects.keys()].map(row), newVersion, folder: PROJECTS, load: load.last(), restored: takeRestored() && { fromVersion: restored!.fromVersion, fresh: restored!.fresh, succeeded: restored!.succeeded, active: restored!.active ?? null, drafts: restored!.drafts ?? [] } }; },
    painted: () => { if (afterUpdate) return show(); covered = false; if (!closing) win!.setBackgroundColor(WINDOW_BACKDROP()); }, closing: step => leaving.heard(step),
    claude: async () => { const c = await checkClaude(); if (c.ok && !models.known()) refreshModels(); return c; }, installClaude,
    set: (k, v) => set(String(k) as typeof k, v),
    // Every change of the team returns the whole list of agents, so the window never guesses what was saved.
    mode: t => { if (Object.hasOwn(MODES, t)) agents.mode(t); return { mode: settings.mode, teamModel: settings.teamModel, agents: agents.forWindow() }; },
    teamModel: m => { agents.model(m === null ? null : String(m)); return { teamModel: settings.teamModel, agents: agents.forWindow() }; },
    instructions: (k, id) => agents.instructions(String(k), z(id)?.team.state.changes),
    changeAgent: (k, z) => { agents.change(String(k), z); return agents.forWindow(); },
    addAgent: d => { const k = agents.add(d); return { k, agents: agents.forWindow() }; },
    forget: (k, noteId) => { agents.forget(String(k), String(noteId)); return agents.forWindow(); },
    memorize: (k, n) => { agents.memorize(String(k), n?.text, n?.origin); return agents.forWindow(); },
    deleteAgent: k => { agents.remove(String(k)); return agents.forWindow(); },
    restoreDeletedAgent: k => { agents.undo(String(k)); return agents.forWindow(); },
    resetAgent: k => { agents.restoreItem(String(k)); return agents.forWindow(); },
    /** A custom skill: the user points to a folder, the app copies it and turns it on for the agent whose screen asked for it. */
    addSkill: async k => {
      const { canceled, filePaths } = await dialog.showOpenDialog(win!, { title: T().addSkill, properties: ['openDirectory'] }); if (canceled || !filePaths[0]) return null;
      const w = skillLibrary.add(filePaths[0]), r = agents.roles()[String(k)]; if (w.id && r) agents.change(String(k), { skillIds: [...r.skillIds, w.id] });
      return { ...w, skills: skillLibrary.list(), agents: agents.forWindow() };
    },
    /** Skills behind a GitHub link. What was found stays here, so the window can only pick one of them. */
    findWebSkills: async link => { try { foundSkills = await findSkills(link, net.fetch); return { repo: foundSkills.repo, skills: foundSkills.skills.map(({ path: p, name, description, content, license, programs, tooLarge, files }) => ({ path: p, name, description, content, license, programs, tooLarge, files: files.length })) }; } catch (e) { if (!(e as Failure).reason) logLine('skill link not checked', (e as Error).message); return { reason: (e as Failure).reason ?? 'error', when: (e as Failure).when ?? null }; } },
    addWebSkill: async (k, p) => {
      const f = foundSkills, x = f?.skills.find(s => s.path === p); if (!x) return { reason: 'error' }; let w; try { w = skillLibrary.addDownloaded(await downloadSkill(f!, x, net.fetch), { repo: f!.repo, path: x.path, commit: f!.commit, license: x.license }); } catch (e) { if (!(e as Failure).reason) logLine('skill not downloaded', (e as Error).message); return { reason: (e as Failure).reason ?? 'error', when: (e as Failure).when ?? null }; }
      const r = agents.roles()[String(k)]; if (w.id && r) agents.change(String(k), { skillIds: [...r.skillIds, w.id] }); return { ...w, skills: skillLibrary.list(), agents: agents.forWindow() };
    },
    seeWebSkill: p => { if (foundSkills?.skills.some(s => s.path === p)) shell.openExternal(`https://github.com/${foundSkills.repo}/tree/${foundSkills.commit}/${p.split('/').map(encodeURIComponent).join('/')}`); },
    deleteSkill: id => { skillLibrary.remove(String(id)); return { skills: skillLibrary.list(), agents: agents.forWindow() }; },
    skillContent: id => skillLibrary.text(String(id)),
    /** Agents with the overrides of one project. For a project that does not exist yet the window passes the overrides themselves. */
    agentsOfProject: (id, changes) => (z(id) ? agentsOfProject(String(id)) : agents.forWindow(agents.cleanProject(changes))),
    /** Changes an agent ("*": the whole team) only in this project. Null in a field or as the whole change goes back to the settings. */
    changeInProject: (id, k, change) => {
      const p = z(id); if (!p) return null; const old = p.team.state.changes ?? {}, n = { ...old }; k = String(k);
      if (change === null) delete n[k]; else n[k] = Object.fromEntries(Object.entries({ ...n[k], ...change }).filter(([, v]) => v !== null));
      p.team.setChanges(agents.cleanProject(n)); return agentsOfProject(String(id));
    },
    saveBackup: async () => {
      const { canceled, filePath } = await dialog.showSaveDialog(win!, { defaultPath: path.join(app.getPath('documents'), `OpenBlips ${new Date().toLocaleDateString('sv-SE')}.json`), filters: [{ name: 'OpenBlips', extensions: ['json'] }] }); if (canceled || !filePath) return null;
      try { fs.writeFileSync(filePath, JSON.stringify(gather(settings, skillLibrary, IN_BACKUP, app.getVersion()), null, 1)); return true; } catch (e) { logLine('settings backup not saved', (e as Error).message); return false; }
    },
    loadBackup: async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'OpenBlips', extensions: ['json'] }] }); if (canceled || !filePaths[0]) return null;
      try { if (fs.statSync(filePaths[0]).size > 3e8) return false; const w = accept(JSON.parse(fs.readFileSync(filePaths[0], 'utf8')), agents, skillLibrary); if (!w.ok) return false; for (const k of IN_BACKUP) if (k === 'language') changeLanguage(w.settings.language as string); else if (Object.hasOwn(w.settings, k)) set(k as keyof Choices, w.settings[k]); return { language: languageInfo(), settings: forWindow(), agents: agents.forWindow(), skills: skillLibrary.list() }; } catch (e) { logLine('settings backup not loaded', (e as Error).message); return false; }
    },
    saveConversation: async id => {
      const p = z(id); if (!p) return null; const name = row(String(id)).name, roles = agents.roles(p.team.state.changes), { canceled, filePath } = await dialog.showSaveDialog(win!, { defaultPath: path.join(app.getPath('documents'), `${name.replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').trim() || id}.md`), filters: [{ name: 'Markdown', extensions: ['md'] }] }); if (canceled || !filePath) return null;
      try { fs.writeFileSync(filePath, conversation({ name, entries: p.team.entries }, k => roles[k]?.customName ?? T().roles[k]?.name ?? T().formerAgent, T(), languageInfo().locale)); shell.showItemInFolder(filePath); return true; } catch (e) { logLine('conversation not saved', (e as Error).message); return false; }
    },
    lineup: (id, list) => z(id)?.team.changeLineup(Array.isArray(list) ? list.map(String) : []) ?? false,
    checkForUpdates: async () => (newVersion ? 'ready' : install ? install.check() : 'off'),
    projectsFolder: () => shell.openPath(PROJECTS),
    speech: () => dictation.state(), downloadSpeech: () => dictation.download(), stopDownload: () => dictation.cancel(), deleteSpeech: () => dictation.remove(), prepareSpeech: () => dictation.warmUp(), recognizeSpeech: samples => dictation.recognize(samples),
    microphoneSettings: () => shell.openExternal('ms-settings:privacy-microphone'),
    page: n => { const u = { claude: 'https://claude.com/claude-code', github: 'https://github.com/OpenBlips/openblips', releases: 'https://github.com/OpenBlips/openblips/releases', plans: 'https://claude.com/pricing', speech: 'https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3' }[n]; if (u) shell.openExternal(u); },
    create: (t, changes) => newProject(content(t) || T().newProject, changes),
    open: id => { const p = z(id); return p ? { state: p.team.state, entries: p.team.entries, thinking: p.team.thinking, agents: agentsOfProject(String(id)) } : null; },
    sendMessage: async (id, t, d) => {
      if (z(id)) await saveOldProject(String(id)); const p = z(id); if (!p) return; const photos = savePhotos(p.team.folder, d?.photos), files = saveFiles(p.team.folder, d?.files), target = typeof d?.target?.description === 'string' ? { name: String(d.target.name).slice(0, 40), description: d.target.description.slice(0, 500) } : null;
      if (content(t) || photos.length || files.length) p.team.sendMessage(content(t), { photos, files, target, chat: typeof d?.chat === 'string' ? d.chat.slice(0, 40) : null });
    },
    pick: id => (z(id) ? pick(win!, z(id)!.address) : null), stopPicking: id => { if (z(id)) cancelPicking(win!, z(id)!.address); },
    version: (id, nr) => returnToVersion(String(id), String(nr)),
    zip: id => (z(id) ? zip(String(id)) : null),
    answer: (id, w, answer) => z(id)?.team.answer(String(w), answer) ?? false,
    stop: id => { z(id)?.team.stop(); },
    resume: id => { z(id)?.team.resume(); },
    openFolder, lateRoutines: () => JSON.parse(lateRoutines),
    setRoutine: (id, r) => !!z(id)?.team.setRoutine(r) && (checkRoutines(), true),
    deleteRoutine: (id, r) => { z(id)?.team.deleteRoutine(String(r)); checkRoutines(); },
    runRoutine: (id, r, t) => { z(id)?.team.runRoutine(String(r), Number(t) || Date.now()); checkRoutines(); },
    skipRoutine: (id, r, t) => { z(id)?.team.skipRoutine(String(r), Number(t) || Date.now()); checkRoutines(); },
    pin: (id, yes) => { z(id)?.team.show({ pinned: yes === true }); },
    search: q => Object.fromEntries([...projects].map(([id, p]) => [id, fragment(p.team.entries, String(q).slice(0, 80))]).filter(([, f]) => f)),
    rename: (id, n) => { n = String(n).replace(/\s+/g, ' ').trim().slice(0, 60); if (n) z(id)?.team.rename(n); },
    remove: id => deleteProject(String(id)),
    undo: n => undoDelete(String(n)),
    archive: () => archive.list(),
    preview: id => { const p = z(id); return p && fs.existsSync(path.join(p.team.folder, 'index.html')) ? p.address : null; },
    openInBrowser: id => z(id) && shell.openPath(path.join(z(id)!.team.folder, 'index.html')),
    installUpdate,
    language: changeLanguage,
    signInNow,
    folder: id => z(id) && shell.openPath(z(id)!.team.folder),
    projectFiles: id => (z(id) ? { address: z(id)!.address, files: projectFiles(z(id)!.team.folder) } : null),
    showFile: (id, s) => { const p = z(id), target = p && path.join(p.team.folder, String(s)); if (target && isInside(p.team.folder, target) && fs.existsSync(target)) shell.showItemInFolder(target); },
  };
  for (const [n, fn] of Object.entries(handlers)) ipcMain.handle(n, (e, ...a) => { if (e.senderFrame !== win?.webContents.mainFrame) throw new Error('Not allowed.'); return (fn as (...a: unknown[]) => unknown)(...a); });
});
