// What the window and the main process say to each other.
import type { AgentChange, AgentKey, AgentViews, Instructions, Mode, ModelId, ModelInfo, OwnSkill, ProjectChanges, Refusal, WebSkill } from './agents.ts';
import type { Answer, Entry, Phase, ProjectState, Routine } from './conversation.ts';
import type { Choices, LanguageInfo, Limits, WindowSettings } from './settings.ts';
import type { Draft, ForUpdateWindow } from './update.ts';

/** Claude Code: ready, or what is missing. */
export type ClaudeStatus = { ok: true; plan: string | null } | { ok: false; reason: 'missing' | 'signIn' };
/** A row of the project list. `who`: the agent working now. */
export interface ProjectRow { id: string; name: string; phase: Phase; who: AgentKey | null; asks: boolean; lineup: AgentKey[]; finishedTeam: boolean; pinned: boolean; routines: Routine[]; changedAt: number }
export interface ArchivedProject { archive: string; name: string; deletedAt: number }
export interface ProjectFile { path: string; size: number; changedAt: number }
/** A routine whose time has passed while the app was closed. The user decides whether it still runs. */
export interface LateRoutine { project: string; id: string; name: string; text: string; due: number }
/** A new or a changed routine. Without `id` it is a new one. */
export type RoutineChange = { [K in keyof Routine]?: Routine[K] | undefined };
/** A place picked in the preview. */
export interface Target { name: string; description: string }

/** The speech model on the disk. `done` and `total` in bytes. */
export interface SpeechState { state: 'missing' | 'downloading' | 'ready'; done: number; total: number }
export type SpeechDownload = 'ready' | 'stopped' | 'noSpace' | 'damaged' | 'offline' | 'error';
export type Recognized = { text: string; error?: undefined } | { text?: undefined; error: 'error' | 'missing' };

export interface NewPhoto { name: string; data: Uint8Array; width?: number | undefined; height?: number | undefined; mini?: string | undefined }
export interface NewFile { name: string; data: Uint8Array }
/** How busy the whole computer is, in percent. */
export interface Load { cpu: number; memory: number }
/** What the app itself takes, without the agents. `cpu` in percent of the whole computer, null before the second question; `memory` in bytes. */
export interface AppUsage { cpu: number | null; memory: number }

/** What goes along with the text of a message. `chat`: the agent it is meant for. */
export interface MessageExtras { photos: NewPhoto[]; files: NewFile[]; target?: Target | undefined; chat: AgentKey | null }
export interface ChangedAgents { agents: AgentViews }
export interface ChangedSkills extends ChangedAgents { skills: OwnSkill[] }
export interface Start {
  claude: ClaudeStatus; models: ModelInfo[]; agents: AgentViews; skills: OwnSkill[]; language: LanguageInfo; settings: WindowSettings; version: string; projects: ProjectRow[]; newVersion: string | null; folder: string; load: Load | null;
  restored: { fromVersion: string | null; fresh: boolean; succeeded: boolean; active: string | null; drafts: Draft[] } | null;
}
/* Closing the window (src/closing.ts). */
/** What the page reports: the question is on the screen, the user agreed to stop the team, the window is covered, and the same without animations. */
export type ClosingStep = 'asks' | 'close' | 'covered' | 'still';
/** What the page is told: ask about these projects, cover the window, or null: the question is no longer needed. */
export type ClosingOrder = ProjectRow[] | 'cover' | null;
type Page = 'claude' | 'github' | 'releases' | 'plans' | 'speech';

/** The functions of the main process, as the window sees them. `id` is a project, `k` is an agent. */
export interface WindowApi {
  start(): Promise<Start>;
  painted(): Promise<void>;
  claude(): Promise<ClaudeStatus>;
  installClaude(): Promise<void>;
  signInNow(): Promise<boolean>;

  /** Returns the value that was really saved. */
  set<K extends keyof Choices>(k: K, v: Choices[K]): Promise<Choices[K]>;
  language(choice: string): Promise<LanguageInfo>;
  saveBackup(): Promise<boolean | null>;
  loadBackup(): Promise<{ language: LanguageInfo; settings: WindowSettings; agents: AgentViews; skills: OwnSkill[] } | false | null>;

  mode(t: Mode): Promise<ChangedAgents & { mode: Mode; teamModel: ModelId | null }>;
  teamModel(m: ModelId | null): Promise<ChangedAgents & { teamModel: ModelId | null }>;
  instructions(k: AgentKey, id?: string | null): Promise<Instructions | null>;
  changeAgent(k: AgentKey, change: AgentChange): Promise<AgentViews>;
  /** `k`: the key of the new agent, or null when it could not be added. */
  addAgent(d: AgentChange): Promise<ChangedAgents & { k: AgentKey | null }>;
  deleteAgent(k: AgentKey): Promise<AgentViews>;
  restoreDeletedAgent(k: AgentKey): Promise<AgentViews>;
  resetAgent(k: AgentKey): Promise<AgentViews>;
  forget(k: AgentKey, noteId: string): Promise<AgentViews>;
  memorize(k: AgentKey, n: { text: string; origin: string }): Promise<AgentViews>;
  agentsOfProject(id: string | null, changes: ProjectChanges): Promise<AgentViews>;
  changeInProject(id: string, k: AgentKey, change: AgentChange | null): Promise<AgentViews | null>;

  addSkill(k: AgentKey): Promise<(ChangedSkills & ({ id: string } | Refusal)) | null>;
  findWebSkills(link: string): Promise<{ reason?: undefined; repo: string; skills: WebSkill[] } | Refusal>;
  addWebSkill(k: AgentKey, path: string): Promise<(ChangedSkills & ({ id: string } | Refusal)) | Refusal>;
  seeWebSkill(path: string): Promise<void>;
  deleteSkill(id: string): Promise<ChangedSkills>;
  skillContent(id: string): Promise<string | null>;

  create(text: string, changes: ProjectChanges): Promise<string>;
  open(id: string): Promise<{ state: ProjectState; entries: Entry[]; thinking: AgentKey | null; agents: AgentViews } | null>;
  sendMessage(id: string, text: string, d: MessageExtras): Promise<void>;
  answer(id: string, entry: string, answer: Answer): Promise<boolean>;
  stop(id: string): Promise<void>;
  resume(id: string): Promise<void>;
  lineup(id: string, list: AgentKey[]): Promise<boolean>;
  rename(id: string, name: string): Promise<void>;
  pin(id: string, yes: boolean): Promise<void>;
  search(q: string): Promise<Record<string, string>>;
  remove(id: string): Promise<{ ok: true; archive: string } | { ok: false; reason?: 'busy' }>;
  undo(archive: string): Promise<ProjectRow | null>;
  archive(): Promise<ArchivedProject[]>;
  saveConversation(id: string): Promise<boolean | null>;
  openFolder(): Promise<{ id: string } | { id?: undefined; reason: string } | null>;
  version(id: string, nr: string): Promise<{ ok: boolean }>;
  zip(id: string): Promise<boolean | null>;

  lateRoutines(): Promise<LateRoutine[]>;
  setRoutine(id: string, r: RoutineChange): Promise<boolean>;
  deleteRoutine(id: string, routine: string): Promise<void>;
  runRoutine(id: string, routine: string, due: number): Promise<void>;
  skipRoutine(id: string, routine: string, due: number): Promise<void>;

  /** The address of the project's page, or null when there is nothing to show yet. */
  preview(id: string): Promise<string | null>;
  pick(id: string): Promise<Target | null>;
  stopPicking(id: string): Promise<void>;
  openInBrowser(id: string): Promise<unknown>;
  folder(id: string): Promise<unknown>;
  projectFiles(id: string): Promise<{ address: string; files: ProjectFile[] } | null>;
  showFile(id: string, path: string): Promise<void>;

  speech(): Promise<SpeechState>;
  downloadSpeech(): Promise<SpeechDownload>;
  stopDownload(): Promise<void>;
  deleteSpeech(): Promise<SpeechState>;
  prepareSpeech(): Promise<void>;
  recognizeSpeech(samples: Float32Array): Promise<Recognized>;
  microphoneSettings(): Promise<void>;

  checkForUpdates(): Promise<'ready' | 'off' | 'downloading' | 'upToDate' | 'error'>;
  installUpdate(d: { active: string | null; drafts: Draft[] }): Promise<'running' | 'missing' | 'work' | 'error'>;
  projectsFolder(): Promise<unknown>;
  appUsage(): Promise<AppUsage>;
  page(n: Page): Promise<void>;
  closing(step: ClosingStep): Promise<void>;
}
/** What the stand-in window shown during an update may call. */
export interface UpdateWindowApi { painted(): Promise<void>; updateWindow(): Promise<ForUpdateWindow>; openApp(): Promise<boolean> }

/** What the main process tells the window by itself. Events of one project come with its id. */
export interface WindowEvents {
  state: ProjectState; entry: Entry; thinking: AgentKey | null; project: ProjectRow; agentsOfProject: AgentViews;
  agents: AgentViews; models: ModelInfo[]; limit: Limits; load: Load; dictation: SpeechState; update: string; updateWindow: 'long' | 'manually'; lateRoutines: LateRoutine[]; show: null; closing: ClosingOrder;
}
/** One event as the window receives it. */
export type WindowEvent = { [K in keyof WindowEvents]: [type: K, data: WindowEvents[K], id: string | null] }[keyof WindowEvents];
/** `window.team`: everything that connects the window with the main process. */
export type Team = WindowApi & UpdateWindowApi & { listen(cb: (...event: WindowEvent) => void): void };

/** The functions behind the names: the same arguments, and the result may be ready at once. */
export type Handlers<Api> = { [K in keyof Api]: Api[K] extends (...a: infer A) => Promise<infer R> ? (...a: A) => R | Promise<R> : never };

/** The functions of the main process that the window may call. The preload script passes on only these. */
export const CHANNELS = [
  'start', 'claude', 'installClaude', 'signInNow', 'set', 'language', 'mode', 'changeAgent', 'addAgent', 'deleteAgent', 'forget', 'memorize', 'restoreDeletedAgent', 'resetAgent', 'teamModel', 'instructions',
  'agentsOfProject', 'changeInProject', 'saveBackup', 'loadBackup', 'saveConversation', 'addSkill', 'findWebSkills', 'addWebSkill', 'seeWebSkill', 'deleteSkill', 'skillContent', 'checkForUpdates', 'projectsFolder', 'appUsage',
  'page', 'installUpdate', 'painted', 'updateWindow', 'openApp', 'create', 'open', 'sendMessage', 'answer', 'stop', 'resume', 'rename', 'pin', 'openFolder', 'lateRoutines', 'setRoutine', 'deleteRoutine', 'runRoutine',
  'skipRoutine', 'search', 'lineup', 'remove', 'undo', 'archive', 'preview', 'openInBrowser', 'folder', 'pick', 'stopPicking', 'version', 'zip', 'projectFiles', 'showFile', 'speech', 'downloadSpeech', 'stopDownload',
  'deleteSpeech', 'prepareSpeech', 'recognizeSpeech', 'microphoneSettings', 'closing',
] as const satisfies (keyof WindowApi | keyof UpdateWindowApi)[];
type Nothing<T extends never> = T;
/** An error here means that a function described above is missing from the list, so the window would not get it. */
export type Forgotten = Nothing<Exclude<keyof WindowApi | keyof UpdateWindowApi, typeof CHANNELS[number]>>;
