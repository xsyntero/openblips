// Agents with the user's changes: the built-in roles from roles.ts, overrides for them, and agents the user added.
// The settings hold only what differs from the recommendations, so a new version of the app can improve the recommendations.
// Order, most important first: a change of the agent in the project, a change of the whole team in the project ("*"), the agent's settings, the model for the whole team, the work mode.
import { ROLES, CUSTOM, PICKED, command } from './roles.ts';
import { COLORS, HEADS, ROLE_LOOKS, EFFORTS, type Color, type Effort, type Head } from './appearance.ts';
import { BUILT_IN } from './skills.ts';
import { isValid } from './models.ts';
import type { AgentChange, AgentFields, AgentKey, AgentViews, Instructions, Mode, ModelId, Note, ProjectChanges, Role, Roles } from './shared/agents.ts';
import type { Choices, TeamSettings } from './shared/settings.ts';

/** The part of the settings that belongs to the agents. */
type Owned = TeamSettings & Partial<Pick<Choices, 'internet'>>;
interface Known { skills: () => string[]; models: () => ModelId[] | null }

/** How much of the limit the team may use: role → [model, effort]. "recommended" takes the values from roles.ts. */
export const MODES: Record<Mode, Record<AgentKey, [ModelId, Effort]> | null> = {
  light: { planner: ['sonnet', 'low'], builder: ['sonnet', 'medium'], coder: ['sonnet', 'medium'], toolmaker: ['sonnet', 'medium'], artist: ['sonnet', 'low'], tester: ['sonnet', 'low'], researcher: ['sonnet', 'low'], analyst: ['sonnet', 'medium'], soundDesigner: ['sonnet', 'low'], editor: ['sonnet', 'low'], translator: ['sonnet', 'low'], custom: ['sonnet', 'low'] },
  recommended: null,
  thorough: { planner: ['opus', 'medium'], builder: ['opus', 'high'], coder: ['opus', 'high'], toolmaker: ['opus', 'high'], artist: ['opus', 'high'], tester: ['opus', 'medium'], researcher: ['opus', 'medium'], analyst: ['opus', 'high'], soundDesigner: ['opus', 'high'], editor: ['opus', 'medium'], translator: ['opus', 'high'], custom: ['opus', 'high'] },
};
export const MAX_CUSTOM = 6, MAX_NOTES = 40;
const WEB_TOOLS = ['WebSearch', 'WebFetch'], COMMANDS = ['PowerShell'];
const line = (t: unknown, count: number) => String(t ?? '').replace(/[\s\x00-\x1f]+/g, ' ').trim().slice(0, count), paragraph = (t: unknown, count: number) => String(t ?? '').replace(/\r/g, '').replace(/[\x00-\x09\x0b-\x1f]/g, ' ').trim().slice(0, count);

/** Keeps only known fields with allowed values. An empty value or null means "as recommended". */
function clean(z: AgentChange, custom: boolean) {
  const w: AgentChange = {}, from_list = <K extends 'color' | 'head' | 'effort'>(field: K, list: readonly unknown[]) => { if (field in z) w[field] = list.includes(z[field]) ? z[field] : null; }, boolean = (field: 'web' | 'commands') => { if (field in z) w[field] = typeof z[field] === 'boolean' ? z[field] : null; };
  if ('name' in z) w.name = line(z.name, 24) || null;
  if ('wishes' in z) w.wishes = paragraph(z.wishes, 2000) || null;
  if ('instructions' in z) w.instructions = paragraph(z.instructions, 8000) || null;
  if ('model' in z) w.model = isValid(z.model) ? z.model : null;
  from_list('color', Object.keys(COLORS)); from_list('head', HEADS); from_list('effort', EFFORTS); boolean('web'); boolean('commands');
  if ('skillIds' in z) w.skillIds = Array.isArray(z.skillIds) ? [...new Set(z.skillIds.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 60) : null;
  if (custom) { if ('description' in z) w.description = paragraph(z.description, 4000) || null; if ('always' in z) w.always = z.always === true; }
  return w;
}
const newNumber = () => `n${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`;
const sameKind = (a: unknown, b: unknown) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every(x => b.includes(x)) : a === b);
const nonEmpty = (a: AgentChange) => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== null && v !== undefined)) as AgentFields;
/** An agent picked for one project only. It is not in the settings. */
export const ONLY_HERE = /^p-[a-z0-9]{1,16}$/;

export class Agents {
  declare u: Owned; declare save: () => void; declare skills: () => string[]; declare models: () => ModelId[] | null;
  /** `u` is the settings object: `u.agents`, `u.mode`, `u.teamModel` and `u.memory` are read and changed. `save` is called after every change. `skills` and `models` say what is available now (null: not known yet). */
  constructor(u: Partial<Owned>, save: () => void = () => {}, { skills = () => Object.keys(BUILT_IN), models = () => null }: Partial<Known> = {}) {
    Object.assign(this, { u, save, skills, models });
    const old = u.agents && typeof u.agents === 'object' ? u.agents : {}; u.agents = {};
    if (!(u.mode! in MODES)) u.mode = 'recommended'; if (!isValid(u.teamModel)) u.teamModel = null;
    // Someone may have edited the settings file by hand, so it goes through the same filter as the window.
    for (const [k, a] of Object.entries(old)) if (a && typeof a === 'object' && (ROLES[k] || (/^w-[a-z0-9]{1,16}$/.test(k) && a.name && a.description))) { const n = { ...this.withoutEmpty(k, clean(a, !ROLES[k])), ...(a.deleted && !ROLES[k] && { deleted: true }) }; if (Object.keys(n).length) u.agents[k] = n; }
    const memory = u.memory && typeof u.memory === 'object' ? u.memory : {}; u.memory = {};
    for (const [k, l] of Object.entries(memory)) if ((ROLES[k] || Object.hasOwn(u.agents, k)) && Array.isArray(l)) { const d = l.filter(x => x && typeof x === 'object' && line(x.text, 300)).slice(-MAX_NOTES).map(x => ({ id: /^n[a-z0-9]{4,12}$/.test(x.id) ? x.id : newNumber(), text: line(x.text, 300), origin: line(x.origin, 60), time: Number(x.time) || 0 })); if (d.length) u.memory[k] = d; }
  }
  /** Saves for good something the user decided. `replaces` is the number of the note the new one replaces. Returns the note or null. */
  memorize(k: AgentKey, text: unknown, origin: unknown = '', replaces: string | null | undefined = null): Note | null {
    const t = line(text, 300); if (!t || !(ROLES[k] || (this.u.agents[k] && !this.u.agents[k].deleted))) return null;
    const l = (this.u.memory[k] ?? []).filter(x => x.id !== replaces), exists = l.find(x => x.text.toLowerCase() === t.toLowerCase()); if (exists) { this.u.memory[k] = l; this.save(); return exists; }
    const n = { id: newNumber(), text: t, origin: line(origin, 60), time: Date.now() }; this.u.memory[k] = [...l, n].slice(-MAX_NOTES); this.save(); return n;
  }
  forget(k: AgentKey, id: string) { const l = this.u.memory[k]; if (!l?.some(x => x.id === id)) return false; const n = l.filter(x => x.id !== id); if (n.length) this.u.memory[k] = n; else delete this.u.memory[k]; this.save(); return true; }
  /** A model from the account's list. When the account no longer has it, null comes back, which means "take the next one". */
  has(id: ModelId | null | undefined) { const l = this.models(); return id && (!l || l.includes(id)) ? id : null; }
  recommendedIds(k: AgentKey) { const base = ROLES[k] ?? (ONLY_HERE.test(k) ? PICKED : CUSTOM), [model, effort] = MODES[this.u.mode]?.[ROLES[k] ? k : 'custom'] ?? [base.model, base.effort]; return { model: this.has(this.u.teamModel) ?? model, effort, skillIds: base.skillIds, instructions: ROLES[k]?.instructions, web: base.tools.includes(WEB_TOOLS[0]!), commands: base.tools.includes(COMMANDS[0]!), ...((ROLE_LOOKS as Record<AgentKey, { color: Color; head: Head }>)[k] ?? { color: 'violet', head: 'capsule' }) }; }
  withoutEmpty(k: AgentKey, a: AgentChange): AgentFields { const z = this.recommendedIds(k); return Object.fromEntries(Object.entries(nonEmpty(a)).filter(([p, v]) => !ROLES[k] || !sameKind(v, (z as AgentFields)[p as keyof AgentFields]))); }

  /** Changes saved in a project go through the same filter. The key "*" is the model and effort of the whole team. */
  cleanProject(changes: unknown) {
    const w: ProjectChanges = {}; for (const [k, a] of Object.entries(changes && typeof changes === 'object' ? changes : {})) {
      if (!a || typeof a !== 'object') continue; const here = ONLY_HERE.test(k); if (k !== '*' && !here && !ROLES[k] && !Object.hasOwn(this.u.agents, k)) continue;
      let c = nonEmpty(clean(a, !ROLES[k])); if (k === '*') c = nonEmpty({ model: c.model, effort: c.effort }); if (here && (!c.name || !c.description)) continue; if (Object.keys(c).length) w[k] = c;
    } return w;
  }
  /** Full roles for the engine, in working order. The Tester is always last. Deleted ones stay, because older projects still have them. */
  roles(changes: ProjectChanges = {}): Roles {
    const hasItems = this.skills(), { model, effort } = changes['*'] ?? {}, role = (k: AgentKey): Role => {
      const a = { ...this.u.agents[k], ...(model && { model }), ...(effort && { effort }), ...changes[k] }, z = this.recommendedIds(k), g = ROLES[k], base = g ?? (ONLY_HERE.test(k) ? PICKED : CUSTOM);
      const can = (field: 'web' | 'commands', list: string[]) => (k !== 'planner' && (a[field] ?? z[field]) ? list : []), tools = k === 'planner' ? base.tools : [...base.tools.filter(n => !WEB_TOOLS.includes(n) && !COMMANDS.includes(n)), ...(this.u.internet === false ? [] : can('web', WEB_TOOLS)), ...can('commands', COMMANDS)];
      return { ...base, prompt: command(base, a.instructions ?? (g ? g.instructions : CUSTOM.instructions(a.name!, a.description!))), tools, name: a.name ?? base.name, customName: a.name, model: this.has(a.model) ?? z.model, effort: a.effort ?? z.effort, wishes: a.wishes, skillIds: hasItems.filter(x => (a.skillIds ?? z.skillIds).includes(x)), custom: !g, description: a.description, always: a.always === true, deleted: a.deleted === true, onlyHere: ONLY_HERE.test(k), notes: this.u.memory[k] ?? [] };
    };
    // Agents made for a project build it, so they go right after those who prepare materials.
    const builtIn = Object.keys(ROLES).filter(k => k !== 'tester'), count = builtIn.findIndex(k => k !== 'planner' && !ROLES[k]!.prepares);
    return Object.fromEntries([...builtIn.slice(0, count), ...Object.keys(changes).filter(k => ONLY_HERE.test(k)), ...builtIn.slice(count), ...Object.keys(this.u.agents).filter(k => !ROLES[k]), 'tester'].map(k => [k, role(k)]));
  }
  /** The same for the window, without the prompts. */
  forWindow(changes: ProjectChanges = {}): AgentViews {
    return Object.fromEntries(Object.entries(this.roles(changes)).map(([k, r]) => { const a = { ...this.u.agents[k], ...changes[k] }, z = this.recommendedIds(k);
      return [k, { name: a.name ?? null, description: a.description ?? null, color: a.color ?? z.color, head: a.head ?? z.head, model: r.model, effort: r.effort, wishes: a.wishes ?? '', notes: r.notes, skillIds: r.skillIds, custom: r.custom, always: r.always, deleted: r.deleted, optionalRole: !!r.optionalRole, prepares: !!r.prepares, onlyHere: r.onlyHere, web: r.tools.includes(WEB_TOOLS[0]!), commands: r.tools.includes(COMMANDS[0]!), modified: !r.custom && !!this.u.agents[k], ownFields: Object.keys(this.u.agents[k] ?? {}), inProject: Object.keys(changes[k] ?? {}), recommended: { model: z.model, skillIds: this.skills().filter(x => z.skillIds.includes(x)) } }]; }));
  }
  /** The instructions to show and change, and the rules that cannot be changed. */
  instructions(k: AgentKey, changes: ProjectChanges = {}): Instructions | null { const r = this.roles(changes)[k]; if (!r) return null; const a = { ...this.u.agents[k], ...changes[k] }, recommended = ROLES[k]?.instructions ?? CUSTOM.instructions(a.name!, a.description!); return { content: a.instructions ?? recommended, recommended, rules: (ROLES[k] ?? (ONLY_HERE.test(k) ? PICKED : CUSTOM)).rules.join('\n\n'), customized: !!a.instructions }; }
  change(k: AgentKey, change: AgentChange | null) {
    const exists = this.u.agents[k]; if (!ROLES[k] && (!exists || exists.deleted)) return false;
    const c = clean(change ?? {}, !ROLES[k]); if (!ROLES[k]) for (const p of ['name', 'description'] as const) if (p in c && !c[p]) delete c[p];     // a custom agent needs a name and a job
    const n = this.withoutEmpty(k, { ...exists, ...c }); if (Object.keys(n).length) this.u.agents[k] = n; else delete this.u.agents[k];
    this.save(); return true;
  }
  add(data: AgentChange | null) {
    const a = clean(data ?? {}, true); if (!a.name || !a.description || Object.entries(this.u.agents).filter(([k, x]) => !ROLES[k] && !x.deleted).length >= MAX_CUSTOM) return null;
    let k: string; do k = `w-${Math.random().toString(36).slice(2, 8)}`; while (this.u.agents[k]);
    this.u.agents[k] = this.withoutEmpty(k, a); this.save(); return k;
  }
  /** A custom agent disappears from the lists, but projects that have it still know who it is. */
  remove(k: AgentKey) { const a = this.u.agents[k]; if (!a || ROLES[k]) return false; a.deleted = true; this.save(); return true; }
  undo(k: AgentKey) { const a = this.u.agents[k]; if (!a?.deleted) return false; delete a.deleted; this.save(); return true; }
  restoreItem(k: AgentKey) { if (!ROLES[k]) return false; delete this.u.agents[k]; this.save(); return true; }
  /** The team from a settings backup. Custom agents missing from the backup stay. */
  load({ agents, mode, teamModel, memory = this.u.memory }: { agents: object; mode: Mode; teamModel: ModelId | null; memory?: unknown }) { const mine = Object.fromEntries(Object.entries(this.u.agents).filter(([k]) => !ROLES[k])); Object.assign(this.u, { agents: { ...mine, ...agents }, mode, teamModel, memory }); new Agents(this.u, () => {}, this); this.save(); }
  /** A mode sets the model and effort for the whole team, also for those changed by hand before. */
  mode(t: string) { if (!(t in MODES)) return false; this.u.mode = t as Mode; this.u.teamModel = null; for (const [k, a] of Object.entries(this.u.agents)) { delete a.model; delete a.effort; if (!Object.keys(a).length) delete this.u.agents[k]; } this.save(); return true; }
  /** One model for everyone except those who have their own. Null goes back to the work mode. */
  model(id: unknown) { if (id !== null && !isValid(id)) return false; this.u.teamModel = id; this.save(); return true; }
}
