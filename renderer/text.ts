// Texts in the chosen language and small helper functions. The words themselves are in src/i18n.ts.
import { LANGUAGES, type Person } from '../src/i18n.ts';
import type { AgentKey } from '../src/shared/agents.ts';
import type { Activity, AgentState, AgentStatus, NowCode, StepCode } from '../src/shared/conversation.ts';
import type { ProjectRow } from '../src/shared/ipc.ts';
import type { Choices, LanguageInfo } from '../src/shared/settings.ts';
import type { OpenProject, WindowRoles } from './types.ts';
/** The current dictionary. After a language change the window is drawn again, so always read T while rendering. */
export let T = LANGUAGES.en, locale = 'en-GB';
export function setLanguage({ language, locale: l }: LanguageInfo) { T = LANGUAGES[language]; locale = l; document.documentElement.lang = language; }

/** The time format from the settings: 'auto' keeps the one Windows uses. */
let clock: Choices['clock'] = 'auto'; export const setClock = (z: Choices['clock']) => { clock = z; };
/** Making a date format is slow and a long list needs one in every row, so each is made once. */
const formats = new Map<string, Intl.DateTimeFormat>(), dateFormat = (o: Intl.DateTimeFormatOptions) => { const id = locale + JSON.stringify(o); let f = formats.get(id); if (!f) formats.set(id, f = new Intl.DateTimeFormat(locale, o)); return f; };
/** Date and time in the language of the window, with the chosen clock. */
export const due = (t: number | Date, options: Intl.DateTimeFormatOptions) => dateFormat({ ...options, hour: 'numeric', minute: '2-digit', ...(clock !== 'auto' && { hourCycle: clock === '12' ? 'h12' : 'h23' }) }).format(t);
export const timeOf = (t: number) => due(t, {});
/** Day and time, when the date alone is not enough. */
export const momentOf = (t: number) => { const k = whenText(t), g = timeOf(t); return k === g ? g : `${k}, ${g}`; };
export const whenText = (t: number) => { const d = new Date(t), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? timeOf(t) : days === 1 ? T.yesterday : dateFormat({ day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }).format(d); };
/** When a limit resets, ready to go into a sentence: "o 18:40", "w pon.", and the long one "w poniedziałek o 9:00". */
export function resetWhen(t: number, long: boolean) {
  const days = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5), hour = T.atHour(timeOf(t)), day = new Date(t).getDay();
  return long ? `${days <= 0 ? T.today : days === 1 ? T.tomorrow : T.onDay[day]} ${hour}` : days <= 0 || t - Date.now() < 12 * 36e5 ? hour : T.onDayShort[day]!;
}
export const capitalize = (t: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : t);
export const duration = (ms: number) => { const x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? `${x} s` : `${Math.floor(x / 60)} min ${x % 60} s`; };
/** An activity code from the engine → a sentence. Old conversations have ready text in this place. */
export const activity = (x: Activity | null | undefined, finished = false): string => { if (!Array.isArray(x)) return x ?? ''; const [k, ...a] = x; return T.step[k as StepCode] ? (T.step[k as StepCode] as (...a: (string | number)[]) => string[])(...a)[finished ? 1 : 0]! : (T.now[k as NowCode] as ((...a: Person[]) => string) | undefined)?.(...(a as AgentKey[]).map(whoIs)) ?? ''; };
/** Agent names for sentences: role key → { name, whom }. An agent no longer in the settings is a "Former agent", not its key. */
let names: Record<AgentKey, Person> = {}; export const setNames = (i: Record<AgentKey, Person>) => { names = i; }; export const whoIs = (k: AgentKey): Person => names[k] ?? { name: T.formerAgent, whom: T.toFormerAgent };
export const projectStatus = (p: ProjectRow, roles: WindowRoles) => (p.asks ? T.waitingForAnswer : p.phase === 'work' ? T.working(roles[p.who!]?.name) : T.phases[p.phase as 'stop'] ?? (p.finishedTeam ? T.finishedTeam : T.waitingForMessage));
/** Fixes after the Tester. The engine rolls back `finished` a moment before it saves `isFix`, and the task is then still held by the Tester, who has already finished. */
const fixRounds = (s: OpenProject) => !!s.isFix || (s.holder === 'tester' && s.agents.tester?.state === 'finished');
/** Whether the agent has started in this round. After a new task the engine still remembers the states of the previous one, so "finished" alone (or "stopped" while work is going on) is not enough. Fixes after the Tester are still the same round, although the engine rolls back `finished`. Whoever takes no part in the round waits for nothing and looks as the engine says: the project's only agent, someone outside the team, and after a direct request (`chat`) everyone but the recipient and the Tester. */
export function hasStarted(s: OpenProject, k: AgentKey) {
  const state = s.agents[k]?.state ?? 'waiting';
  if (s.lineup.length < 2 || !s.lineup.includes(k) || s.finished.includes(k) || s.holder === k) return true;
  if (s.chat && ![s.chat, 'tester'].includes(k)) return state !== 'waiting';
  return (['working', 'asks', s.phase !== 'work' && 'stopped'] as (AgentStatus | false)[]).includes(state) || fixRounds(s);
}
/** The agent's state as the window should show it: whoever has not started in this round is waiting, without the activity and time of the previous one. */
export const inRound = (s: OpenProject, k: AgentKey): AgentState | undefined => (hasStarted(s, k) ? s.agents[k] : { state: 'waiting', now: [k === 'planner' ? 'waiting' : 'awaitingTask'], time: 0 });
/** The agent's state for its mood and for screen readers. Whoever handed in their stage is done, also the Planner, who is then "waiting" in the engine. */
export const agentState = (s: OpenProject, k: AgentKey): AgentStatus => (s.finished.includes(k) && s.holder !== k ? 'finished' : inRound(s, k)?.state ?? 'waiting');
export const stateName = (s: OpenProject, k: AgentKey) => T.state[agentState(s, k)];
export const teamStatus = (s: OpenProject, roles: WindowRoles) => { const k = s.lineup.find(x => ['working', 'asks'].includes(s.agents[x]?.state as AgentStatus)); return s.phase === 'work' && k ? (s.agents[k]!.state === 'asks' ? T.waitingForYou : T.working(roles[k]!.name)) : T.phases[s.phase as 'stop'] ?? (s.lineup.length > 1 && s.lineup.every(x => s.finished.includes(x)) ? T.done : T.waitingForMessage); };
