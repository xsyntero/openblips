// A settings backup in one file (agents, skills and choices) and a conversation saved as plain text. The backup contains no projects and no conversations.
import type { Agents } from './agents.ts';
import type { LANGUAGES } from './i18n.ts';
import { FORMAT, readBackup } from './legacy-format.ts';
import type { AgentKey, Mode, ModelId } from './shared/agents.ts';
import type { Unchecked } from './shared/common.ts';
import type { AnyEntry } from './shared/conversation.ts';
import type { Settings } from './shared/settings.ts';
import type { SkillLibrary } from './skills.ts';

/** `fields`: which settings may leave this computer. */
export const gather = (u: Settings, skills: SkillLibrary, fields: string[], version: string) => ({ openblips: FORMAT, version, when: new Date().toISOString(), settings: Object.fromEntries((fields as (keyof Settings)[]).filter(k => u[k] !== undefined).map(k => [k, u[k]])), team: { agents: u.agents ?? {}, mode: u.mode, teamModel: u.teamModel ?? null, memory: u.memory ?? {} }, skills: skills.pack() });

/** Loads a backup. Built-in agents then look as in the file, and custom ones from this computer stay. Returns settings for the app to check. */
export function accept(file: Unchecked | null, agents: Agents, skills: SkillLibrary): { ok: false } | { ok: true; settings: Unchecked } {
  const d = readBackup(file), isObject = (x: unknown): x is Unchecked => (x && typeof x === 'object' && !Array.isArray(x)) as boolean; if (!isObject(d) || d.openblips !== FORMAT || !isObject(d.settings)) return { ok: false };
  if (Array.isArray(d.skills)) skills.unpack(d.skills);
  if (isObject(d.team)) agents.load({ agents: isObject(d.team.agents) ? d.team.agents : {}, mode: d.team.mode as Mode, teamModel: d.team.teamModel as ModelId | null, ...(isObject(d.team.memory) && { memory: d.team.memory }) });
  return { ok: true, settings: d.settings };
}

/** A project conversation to read outside the app. */
export function conversation({ name, entries }: { name: string; entries: AnyEntry[] }, agentName: (k: AgentKey) => string, T: typeof LANGUAGES.pl, locale: string) {
  const points = (l: string[] | undefined) => (l ?? []).map(x => `- ${x}`), who = (k: AgentKey, t?: string) => [`**${agentName(k)}**${t ? ` ${t}` : ''}`];
  const blocks = entries.flatMap(w => {
    const time = w.time ? `_${new Date(w.time).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}_` : '';
    const b = ({ user: () => [`**${T.you}** ${time}`, w.text], message: () => [...who(w.who!), w.text, ...points(w.points)], questions: () => (Array.isArray(w.answer) ? [...who(w.who!), ...w.questions!.map((p, i) => `${p.question}\n→ ${(w.answer as string[])[i] ?? T.chooseForMe}`)] : null),
      handover: () => [`**${agentName(w.from as AgentKey)}** → **${agentName(w.to!)}**${w.title ? `: ${w.title}` : ''}`, w.summary || w.description, ...points(w.isFix ? w.points : [])], final: () => [`**${T.announced}**`, w.text, ...points(w.finished), ...(w.remarks?.length ? [`${T.goodToKnow}:`, ...points(w.remarks)] : [])] } as Partial<Record<AnyEntry['t'], () => (string | undefined)[] | null>>)[w.t]?.();
    return b ? [b.filter(Boolean).join('\n\n').replace(/\n\n(?=- )/g, '\n')] : [];
  });
  return `# ${name}\n\n${blocks.join('\n\n---\n\n')}\n`;
}
