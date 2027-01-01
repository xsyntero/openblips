// What one version of the app leaves for the next one, and for the stand-in window shown while the installer works. Only types, nothing here runs.
import type { AgentViews, ModelInfo } from './agents.ts';
import type { LanguageInfo, WindowSettings } from './settings.ts';

export interface Bounds { x: number; y: number; width: number; height: number }
/** A photo or a file added to a message that has not been sent yet. Without `mini` it is a file. */
export interface DraftPhoto { name: string; data: Uint8Array; width?: number; height?: number; mini?: string; size?: number }
/** An unsent message of one project. Null: of the new project. */
export interface Draft { id: string | null; text: string; photos: DraftPhoto[] }

/** po-aktualizacji.bin: where the user was before the update. */
export interface Handover { fromVersion: string; toVersion: string; bounds: Bounds; maximized: boolean; full: boolean; active: string | null; drafts: Draft[]; when: number }
/** What is known after an update. Without a saved file there is only the information that an update took place. `fresh`: this is the start right after it, `succeeded`: the version has really changed. */
export interface Restored extends Partial<Omit<Handover, 'fromVersion'>> { fromVersion: string | null; fresh: boolean; succeeded: boolean }

/** What the stand-in window shows. */
export interface ForUpdateWindow { toVersion: string; language: LanguageInfo; models: ModelInfo[]; agents: AgentViews; settings: Pick<WindowSettings, 'animations'> }
/** dane.json: everything the stand-in window needs, because it does not read the user's data. */
export interface StandInData {
  bounds: Bounds; maximized: boolean; full: boolean; size: number; theme: 'system' | 'light' | 'dark'; background: string; titleBar: { color: string; symbolColor: string; height: number }; log: string; forWindow: ForUpdateWindow; exe: string;
}
