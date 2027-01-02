// Agents, skills and models: what the engine, the settings and the window say about them. Only types, nothing here runs.
import type { Color, Effort, Head } from '../appearance.ts';

/** The key of an agent: one from roles.ts ("planner"), one added by the user ("w-…") or one made for a single project ("p-…"). */
export type AgentKey = string;
/** A model: the short name of the newest one ("opus") or an exact version. */
export type ModelId = string;
export type Mode = 'light' | 'recommended' | 'thorough';
export type TeamType = 'page' | 'game' | 'tool' | 'other';

/** Something an agent remembered from a conversation. `origin` is the name of the project. */
export interface Note { id: string; text: string; origin: string; time: number }
/** What the user changed in an agent. Only what differs from the recommendations is saved. */
export interface AgentFields {
  name?: string; description?: string; wishes?: string; instructions?: string; model?: ModelId; effort?: Effort; color?: Color; head?: Head;
  web?: boolean; commands?: boolean; skillIds?: string[]; always?: boolean; deleted?: boolean;
}
/** A change on its way to be saved. Null means "as recommended". */
export type AgentChange = { [K in keyof AgentFields]?: AgentFields[K] | null | undefined };
/** Changes of agents that count in one project. The key "*" is the whole team. */
export type ProjectChanges = Record<AgentKey, AgentFields>;

/** A role as it is written down in roles.ts. */
export interface RoleBase {
  name: string; model: ModelId; effort: Effort; tools: string[]; skillIds: string[]; rules: string[];
  /** `toolbox`: icons, fonts and effects. `browser`: the hidden window in which the agent opens the project. */
  toolbox?: boolean; browser?: boolean;
  /** Joins a finished project only when needed, and `when` tells the Planner for which requests. */
  optionalRole?: boolean; when?: string;
  /** Works before the builder and builds nothing in the project. */
  prepares?: boolean;
}
export interface BuiltInRole extends RoleBase { instructions: string; prompt: string }
/** A role ready for work: the base together with the user's changes. */
export interface Role extends RoleBase {
  prompt: string; customName?: string | undefined; wishes?: string | undefined; description?: string | undefined;
  custom: boolean; always: boolean; deleted: boolean; onlyHere: boolean; notes: Note[];
}
export type Roles = Record<AgentKey, Role>;
/** The roles as the team engine needs them. It also works with the bare ones from roles.ts, which the user has not changed. */
export type TeamRoles = Record<AgentKey, RoleBase & Pick<Role, 'prompt'> & Partial<Role>>;
/** One person in a proposed team. Without `option` they cannot be turned off. */
export interface Stage { role: AgentKey; option?: boolean; enabled?: boolean }

/** An agent for the window, without the prompts. Null in the name and description: take them from i18n.ts. */
export interface AgentView {
  name: string | null; description: string | null; color: Color; head: Head; model: ModelId; effort: Effort; wishes: string; notes: Note[]; skillIds: string[];
  custom: boolean; always: boolean; deleted: boolean; optionalRole: boolean; prepares: boolean; onlyHere: boolean; web: boolean; commands: boolean; modified: boolean;
  /** Which fields the user changed in the settings, and which only in this project. */
  ownFields: string[]; inProject: string[];
  recommended: { model: ModelId; skillIds: string[] };
}
export type AgentViews = Record<AgentKey, AgentView>;
export interface Instructions { content: string; recommended: string; rules: string; customized: boolean }

export interface ModelInfo { id: ModelId; name: string; fullId: ModelId; older: boolean; efforts: readonly Effort[] }

/** The user's own skill. `source`: the GitHub repository it came from, or null for a folder on the disk. */
export interface OwnSkill { id: string; name: string; description: string; files: number; source: string | null }
/** A skill found behind a GitHub link. `programs`: how many program files were left out. `license`: null when nothing says under what terms it may be used, '' when it can't be named. */
export interface WebSkill { path: string; name: string; description: string; content: string; license: string | null; programs: number; tooLarge: boolean; files: number }
/** Why something didn't work out. `when`: from what time it may be tried again. */
export interface Refusal { id?: undefined; reason: string; when?: number | null }
