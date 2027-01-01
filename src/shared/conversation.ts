// A project's conversation and state. All of it is plain data that survives JSON: it is saved on the disk and sent to the window. Only types, nothing here runs.
import type { AgentKey, ProjectChanges, Stage, TeamType } from './agents.ts';

/** What an agent does with the project now and did before. The sentences are in i18n.ts under `step`. */
export type StepCode = 'writes' | 'saves' | 'fixes' | 'reads' | 'looksThrough' | 'opensPhone' | 'opensDesktop' | 'clicks' | 'holds' | 'fillsIn' | 'keyboard' | 'icons' | 'font' | 'effect' | 'readability' | 'screen' | 'runs' | 'searches' | 'page' | 'skill';
/** What an agent is busy with or waiting for. The sentences are in i18n.ts under `now`. */
export type NowCode = 'waiting' | 'awaitingAnswers' | 'awaitingStart' | 'awaitingPermission' | 'awaitingTask' | 'stopped' | 'working' | 'sumsUp' | 'readsMessage' | 'readsNotes' | 'readsTask' | 'plans' | 'thinking' | 'approved' | 'problemsFound' | 'finishedWork' | 'answered' | 'handedTask' | 'handedWork' | 'sentBack';
export type ActivityCode = [code: StepCode | NowCode, ...details: (string | number)[]];
/** A code with its details, for example ['fixes', 'style.css']. Old conversations have ready text in this place. */
export type Activity = ActivityCode | string;

export type Phase = 'idle' | 'work' | 'stop' | 'limit' | 'error';
export type AgentStatus = 'waiting' | 'working' | 'asks' | 'finished' | 'stopped';
/** `from`: since when the agent has been working, `time`: how long it worked before that (ms). */
export interface AgentState { state: AgentStatus; now: Activity; from?: number | null; time?: number }
/** What the button next to the result shows. */
export type Preview = 'page' | 'game' | 'other' | 'files';

/** A message that goes to the team by itself. `days`: 0 is Sunday. `from`: since when it applies, `lastRun`: the last time that counts as done. */
export interface Routine { id: string; text: string; days: number[]; time: string; enabled: boolean; from: number; lastRun: number }

export interface ProjectState {
  phase: Phase; name: string | null; title: string; lineup: AgentKey[]; agents: Record<AgentKey, AgentState>; holder: AgentKey | null; finished: AgentKey[]; isFix: boolean;
  preview: Preview | null; versions: string[]; currentVersion: string | null; changes: ProjectChanges;
  routines?: Routine[]; customName?: boolean; pinned?: boolean;
  /** The agent the user is talking to directly while work is going on. */
  chat?: AgentKey | null;
  /** Claude Code uses a paid API key instead of the subscription. */
  apiKey?: boolean;
}

export interface FileChange { file: string; how: 'created' | 'modified' }
export interface Question { question: string; answers: string[] }
/** What one agent did in its turn: how long it took (ms), in how many steps and with which files. */
export interface WorkDone { lasted?: number; stepCount?: number; files?: FileChange[]; thumbnail?: string }
export type InfoCode = 'closed' | 'later' | 'laterWho' | 'stopped' | 'apiKey';
export type ErrorCode = 'folder' | 'didNotHandIn' | 'overloaded' | 'another';
/** True: this once, 'task': until the end of the task. */
export type PermissionAnswer = boolean | 'task';
/** Answers to the questions in order (none: "choose for me"), or one message in the user's own words. */
export type QuestionsAnswer = (string | null | undefined)[] | string;
/** The optional people who were chosen, or a message in the user's own words. */
export type TeamAnswer = AgentKey[] | string;
export type Answer = PermissionAnswer | QuestionsAnswer | TeamAnswer;

/** `chat`: the direct conversation with an agent it belongs to. Without it: the conversation of the whole team. */
interface EntryBase { id: string; time: number; chat?: AgentKey | undefined }
export interface UserEntry extends EntryBase { t: 'user'; text: string; routine?: true; photos?: { file: string; mini: string | null }[]; attached?: { file: string; size: number }[]; target?: string }
export interface MessageEntry extends EntryBase, WorkDone { t: 'message'; who: AgentKey; text: string; points?: string[]; ok?: boolean }
export interface QuestionsEntry extends EntryBase { t: 'questions'; who: AgentKey; questions: Question[]; answer?: QuestionsAnswer; interrupted?: boolean }
export interface TeamEntry extends EntryBase { t: 'team'; who: AgentKey; type: TeamType; plan: string[]; stages: Stage[]; answer?: TeamAnswer; interrupted?: boolean }
/** `action`: the tool the agent wants to use, `target`: the file, address or command, `lasting`: whether it can be allowed until the end of the task, `what`: ready text from older versions. */
export interface PermissionEntry extends EntryBase { t: 'permission'; who: AgentKey; action: string; target: string; lasting?: true; answer?: PermissionAnswer; interrupted?: boolean; what?: string }
export interface StepsEntry extends EntryBase { t: 'steps'; who: AgentKey; list: Activity[]; now: Activity; running: boolean }
export interface HandoverEntry extends EntryBase, WorkDone { t: 'handover'; from: AgentKey; to: AgentKey; title: string | null; summary?: string | undefined; description: string; points: string[]; isFix: boolean }
/** `checked`: whether the Tester approved it. Null: nobody checked. */
export interface FinalEntry extends EntryBase, Omit<WorkDone, 'thumbnail'> { t: 'final'; who: AgentKey; text: string; finished: string[]; remarks: string[]; nextIdeas: string[]; preview: Preview; thumbnail?: string | null; checked?: boolean | null }
/** Going back to an earlier version. `before`: the version with what was there until then, `currentBefore`: the version that was open. */
export interface VersionEntry extends EntryBase { t: 'version'; versionDate: number; before: string; currentBefore: string | null; reverted?: true }
export interface NoteEntry extends EntryBase { t: 'note'; who: AgentKey; for: AgentKey; text: string; noteId: string }
export interface PrivateEntry extends EntryBase { t: 'private'; who: AgentKey; text: string }
export interface InfoEntry extends EntryBase { t: 'info'; code: InfoCode; who?: AgentKey; text?: string }
/** `when`: the time of the reset, in seconds as Claude Code gives it. 0: not known. */
export interface LimitEntry extends EntryBase { t: 'limit'; when: number }
export interface ErrorEntry extends EntryBase { t: 'error'; signIn?: true; code?: ErrorCode; arg?: string | undefined; text?: string }
export interface FolderEntry extends EntryBase { t: 'folder'; name: string; count: number; skipped?: number }
export type Entry = UserEntry | MessageEntry | QuestionsEntry | TeamEntry | PermissionEntry | StepsEntry | HandoverEntry | FinalEntry | VersionEntry | NoteEntry | PrivateEntry | InfoEntry | LimitEntry | ErrorEntry | FolderEntry;
type KeyOf<E> = E extends Entry ? keyof E : never;
type FieldOf<E, K> = E extends Entry ? K extends keyof E ? E[K] : never : never;
/** An entry read without looking at its kind first, so any field may be missing. For searching and listing. */
export type AnyEntry = Pick<Entry, 'id' | 'time' | 't'> & { [K in Exclude<KeyOf<Entry>, 'id' | 'time' | 't'>]?: FieldOf<Entry, K> };
/** An entry of one kind before the engine gives it a number and a time. */
export type New<E> = E extends Entry ? Omit<E, 'id' | 'time'> & { id?: string } : never;
/** Any entry before the engine gives it a number and a time. */
export type NewEntry = New<Entry>;
/** What may change in an entry that is already there. */
export interface EntryChange { id: string; answer?: Answer; interrupted?: true; list?: Activity[]; now?: Activity; running?: boolean }

/** The task from the Planner. The names of the fields are the ones the model fills in. */
export interface Task { language: string; title: string; description: string; done_when: string[]; summary: string; starts?: string | undefined }
/** What an agent handed in. */
export interface HandedIn { title: string; message: string; remarks: string[] }
/** Work requested straight from an agent. `handedIn`: what was done, when the Tester is checking it. */
export interface Direct { who: AgentKey; request: string; handedIn?: HandedIn & { who: AgentKey } }
/** One step of the relay. `isFix`: true when the Tester sent the work back, 'check' when it is checked again. `start`: who began the task. */
export interface Step {
  role: AgentKey; prompt: string; fixRounds?: number | undefined; isFix?: boolean | 'check'; start?: AgentKey | undefined; direct?: Direct; final?: true; resuming?: true;
  openedPage?: boolean | undefined; looked?: boolean | undefined;
}
/** A message that waits until the team finishes: text to the team, or an object to one agent. */
export type Queued = string | { chat: AgentKey; t: string; summary: string };

/** One project in a file, format 2. Files from older versions of the app may lack some of the fields. */
export interface SavedConversation {
  version: 2; state: Partial<ProjectState> & Pick<ProjectState, 'agents'>; entries: Entry[]; savedAt?: number; changedAt?: number; nr?: number; preface?: string | null | undefined; teamType?: TeamType | null; stages?: AgentKey[];
  task?: Task | undefined; remarks?: string[] | undefined; step?: Step | null; queue?: Queued[]; sessions?: Record<AgentKey, string>; language?: string | null; changedFiles?: Record<string, FileChange['how']>;
}
