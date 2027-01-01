// A settings backup in one file (agents, skills and choices) and a conversation saved as plain text. The backup contains no projects and no conversations.
import { FORMAT, readBackup } from './legacy-format.mjs';

/** `fields`: which settings may leave this computer. */
export const gather = (u, skills, fields, version) => ({ openblips: FORMAT, version, when: new Date().toISOString(), settings: Object.fromEntries(fields.filter(k => u[k] !== undefined).map(k => [k, u[k]])), team: { agents: u.agents ?? {}, mode: u.mode, teamModel: u.teamModel ?? null, memory: u.memory ?? {} }, skills: skills.pack() });

/** Loads a backup. Built-in agents then look as in the file, and custom ones from this computer stay. Returns settings for the app to check. */
export function accept(file, agents, skills) {
  const d = readBackup(file), isObject = x => x && typeof x === 'object' && !Array.isArray(x); if (!isObject(d) || d.openblips !== FORMAT || !isObject(d.settings)) return { ok: false };
  if (Array.isArray(d.skills)) skills.unpack(d.skills);
  if (isObject(d.team)) agents.load({ agents: isObject(d.team.agents) ? d.team.agents : {}, mode: d.team.mode, teamModel: d.team.teamModel, ...(isObject(d.team.memory) && { memory: d.team.memory }) });
  return { ok: true, settings: d.settings };
}

/** A project conversation to read outside the app. */
export function conversation({ name, entries }, agentName, T, locale) {
  const points = l => (l ?? []).map(x => `- ${x}`), who = (k, t) => [`**${agentName(k)}**${t ? ` ${t}` : ''}`];
  const blocks = entries.flatMap(w => {
    const time = w.time ? `_${new Date(w.time).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}_` : '';
    const b = { user: () => [`**${T.you}** ${time}`, w.text], message: () => [...who(w.who), w.text, ...points(w.points)], questions: () => (Array.isArray(w.answer) ? [...who(w.who), ...w.questions.map((p, i) => `${p.question}\n→ ${w.answer[i] ?? T.chooseForMe}`)] : null),
      handover: () => [`**${agentName(w.from)}** → **${agentName(w.to)}**${w.title ? `: ${w.title}` : ''}`, w.summary || w.description, ...points(w.isFix ? w.points : [])], final: () => [`**${T.announced}**`, w.text, ...points(w.finished), ...(w.remarks?.length ? [`${T.goodToKnow}:`, ...points(w.remarks)] : [])] }[w.t]?.();
    return b ? [b.filter(Boolean).join('\n\n').replace(/\n\n(?=- )/g, '\n')] : [];
  });
  return `# ${name}\n\n${blocks.join('\n\n---\n\n')}\n`;
}
