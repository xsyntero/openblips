// The user's settings, as they are saved in ustawienia.json. Only types, nothing here runs.
import type { Size, Theme } from '../appearance.ts';
import type { AgentFields, AgentKey, Mode, ModelId, Note } from './agents.ts';

/** How much of one limit is used (0 to 1) and when it resets, in seconds. */
export interface LimitUse { count: number; resetsAt: number | null }
export interface Limits { when: number; fiveHours: LimitUse | null; week: LimitUse | null }

/** What the window may change one by one. */
export interface Choices {
  notifications: boolean; sound: boolean; animations: boolean; backupModel: boolean; welcomed: boolean; look: Theme; size: Size; sending: 'enter' | 'ctrl';
  wideView: boolean; clock: 'auto' | '12' | '24'; aboutMe: string; access: 'full' | 'ask'; internet: boolean; questions: 'normalQuestions' | 'fewQuestions' | 'noQuestions'; fixRounds: 0 | 1 | 2 | 4;
  autoStart: boolean; remember: boolean; stayAwake: boolean; autoResume: boolean; openWithWindows: boolean;
}
/** The user's team: changed and added agents, the work mode, one model for everyone and what the agents remember. */
export interface TeamSettings { agents: Record<AgentKey, AgentFields>; mode: Mode; teamModel: ModelId | null; memory: Record<AgentKey, Note[]> }
/** `language`: 'auto' or the code of a language from i18n.ts. */
export interface Settings extends Choices, TeamSettings { language: string; limit: Limits | null }
/** The settings the window gets. The agents reach it separately, as AgentViews. */
export type WindowSettings = Omit<Settings, 'language' | 'agents' | 'memory'>;

/** The chosen language, the one really used, and how dates are written. */
export interface LanguageInfo { choice: string; language: 'pl' | 'en'; locale: string }
