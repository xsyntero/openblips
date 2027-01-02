// The state of the window and what the components pass to each other. Only types, nothing here runs.
import type { AgentKey, AgentView, AgentViews, ModelId, ModelInfo, OwnSkill } from '../src/shared/agents.ts';
import type { Entry, ProjectState } from '../src/shared/conversation.ts';
import type { ArchivedProject, ClaudeStatus, ClosingOrder, LateRoutine, Load, ProjectRow, SpeechDownload, SpeechState } from '../src/shared/ipc.ts';
import type { LanguageInfo, WindowSettings } from '../src/shared/settings.ts';
import type { DraftPhoto } from '../src/shared/update.ts';

/** An agent ready to be drawn: the user's changes joined with the texts of the built-in roles. `whom`: the name after "to", or null when the user changed it. */
export interface WindowRole extends Omit<AgentView, 'name' | 'description' | 'model'> { name: string; whom: string | null; description: string; can: string[]; when?: string; no?: string; modelId: ModelId; model: string }
export type WindowRoles = Record<AgentKey, WindowRole>;
/** A photo or a file waiting in the message field. Without `mini` it is a file. */
export interface Photo extends DraftPhoto { id: number | string }
/** What has not been sent yet in one project. */
export interface WindowDraft { text: string; photos: Photo[] }
/** The open project. Before the first message there is only what is needed to draw it. */
export type OpenProject = Partial<ProjectState> & Pick<ProjectState, 'phase' | 'name' | 'lineup' | 'agents' | 'holder' | 'finished' | 'changes'>;

export type Section = 'general' | 'look' | 'team' | 'work' | 'claude' | 'data' | 'o';
/** What the middle of the window shows: the open (or a new) project or one of the sections of the sidebar. */
export type SectionView = 'all' | 'routines' | 'skills';
export type View = 'project' | SectionView;
export type ProjectFilter = 'all' | 'working' | 'asks' | 'deleted';
export type Tab = 'preview' | 'progress' | 'files';
export type Scope = 'everywhere' | 'project';
/** A message at the bottom of the window. `undo`: what its button does, `label`: the name of the button when it is not "Undo". */
export interface Toast { text: string; undo?: (() => unknown) | undefined; label?: string | undefined }
/** `from`: since when it records. */
export interface DictationNow { phase: 'starting' | 'recording' | 'recognizing'; from?: number }
/** The middle of the clicked button, from which the update overlay spreads: two CSS lengths. */
export type Point = [x: string, y: string];

export interface WindowState {
  /** Whether everything needed to draw the window has come from the main process. */
  done: boolean; version: string; folder: string; language: LanguageInfo | null; settings: WindowSettings; claude: ClaudeStatus | { ok: true; plan?: undefined }; checking: boolean; load: Load | null;
  /** `agents`: as in the settings. `projectAgents` and `roles`: as in the open project. */
  agents: AgentViews; projectAgents: AgentViews; roles: WindowRoles; models: ModelInfo[]; skills: OwnSkill[];
  /** The open part of the settings, and the agent whose screen is open there ("new": one just being added). */
  section: Section | null; agent: AgentKey | null; scope: Scope; intro: boolean;
  view: View; projects: Record<string, ProjectRow>; active: string | null; entries: Entry[]; state: OpenProject | null; thinking: AgentKey | null; unread: Record<string, boolean>; archive: ArchivedProject[];
  /** Which projects the screen "Projects" shows. */
  filter: ProjectFilter;
  /** What is typed in the search field, and the projects with that word in their conversation: id → a piece of it. */
  search: string; found: Record<string, string>;
  toast: Toast | null; speech: SpeechState | null; speechDialog: boolean; speechProblem: SpeechDownload | null; dictation: DictationNow | null;
  /** The project whose routines are open. `routine`: the one opened straight from the screen "Routines", or "fresh" for a new one; null is the whole list. */
  routinesOfProject: string | null; routine: string | null; lateRoutines: LateRoutine[];
  /** The address of the enlarged preview, the agent the user talks to directly, the project whose name is being changed and the newest entry. */
  preview: string | null; chat: AgentKey | null; renaming: string | null; fresh: string | null;
  panel: boolean; tab: Tab; panelWidth: number;
  newVersion: string | null; update: 'waiting' | 'running' | 'done' | 'long' | 'manually' | null; updateTo: string | null; updateOrigin: Point | null; updateLater: boolean; updatedTo: string | null;
  photos: Photo[];
  /** The window is still under the cover it opens with. `closing`: the projects it asks about before it closes, or the cover it closes with. */
  opening: boolean; closing: ClosingOrder;
}
