// Texts in the chosen language and small helper functions. The words themselves are in src/i18n.mjs.
import { LANGUAGES } from '../src/i18n.mjs';
/** The current dictionary. After a language change the window is drawn again, so always read T while rendering. */
export let T = LANGUAGES.en, locale = 'en-GB';
export function setLanguage({ language, locale: l }) { T = LANGUAGES[language]; locale = l; document.documentElement.lang = language; }

/** The time format from the settings: 'auto' keeps the one Windows uses. */
let clock = 'auto'; export const setClock = z => { clock = z; };
/** Date and time in the language of the window, with the chosen clock. */
export const due = (t, options) => new Date(t).toLocaleString(locale, { ...options, hour: 'numeric', minute: '2-digit', ...(clock !== 'auto' && { hourCycle: clock === '12' ? 'h12' : 'h23' }) });
export const timeOf = t => due(t, {});
/** Day and time, when the date alone is not enough. */
export const momentOf = t => { const k = whenText(t), g = timeOf(t); return k === g ? g : `${k}, ${g}`; };
export const whenText = t => { const d = new Date(t), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return days <= 0 ? timeOf(t) : days === 1 ? T.yesterday : d.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
export const capitalize = t => (t ? t[0].toUpperCase() + t.slice(1) : t);
export const duration = ms => { const x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? `${x} s` : `${Math.floor(x / 60)} min ${x % 60} s`; };
/** An activity code from the engine → a sentence. Old conversations have ready text in this place. */
export const activity = (x, finished = false) => { if (!Array.isArray(x)) return x ?? ''; const [k, ...a] = x; return T.step[k] ? T.step[k](...a)[finished ? 1 : 0] : T.now[k]?.(...a.map(whoIs)) ?? ''; };
/** Agent names for sentences: role key → { name, whom }. An agent no longer in the settings is a "Former agent", not its key. */
let names = {}; export const setNames = i => { names = i; }; export const whoIs = k => names[k] ?? { name: T.formerAgent, whom: T.toFormerAgent };
export const projectStatus = (p, roles) => (p.asks ? T.waitingForAnswer : p.phase === 'work' ? T.working(roles[p.who]?.name) : T.phases[p.phase] ?? (p.finishedTeam ? T.finishedTeam : T.waitingForMessage));
/** Fixes after the Tester. The engine rolls back `finished` a moment before it saves `isFix`, and the task is then still held by the Tester, who has already finished. */
const fixRounds = s => !!s.isFix || (s.holder === 'tester' && s.agents.tester?.state === 'finished');
/** Whether the agent has started in this round. After a new task the engine still remembers the states of the previous one, so "finished" alone (or "stopped" while work is going on) is not enough. Fixes after the Tester are still the same round, although the engine rolls back `finished`. Whoever takes no part in the round waits for nothing and looks as the engine says: the project's only agent, someone outside the team, and after a direct request (`chat`) everyone but the recipient and the Tester. */
export function hasStarted(s, k) {
  const state = s.agents[k]?.state ?? 'waiting';
  if (s.lineup.length < 2 || !s.lineup.includes(k) || s.finished.includes(k) || s.holder === k) return true;
  if (s.chat && ![s.chat, 'tester'].includes(k)) return state !== 'waiting';
  return ['working', 'asks', s.phase !== 'work' && 'stopped'].includes(state) || fixRounds(s);
}
/** The agent's state as the window should show it: whoever has not started in this round is waiting, without the activity and time of the previous one. */
export const inRound = (s, k) => (hasStarted(s, k) ? s.agents[k] : { state: 'waiting', now: [k === 'planner' ? 'waiting' : 'awaitingTask'], time: 0 });
/** The agent's state for its mood and for screen readers. Whoever handed in their stage is done, also the Planner, who is then "waiting" in the engine. */
export const agentState = (s, k) => (s.finished.includes(k) && s.holder !== k ? 'finished' : inRound(s, k)?.state ?? 'waiting');
export const stateName = (s, k) => T.state[agentState(s, k)];
export const teamStatus = (s, roles) => { const k = s.lineup.find(x => ['working', 'asks'].includes(s.agents[x]?.state)); return s.phase === 'work' && k ? (s.agents[k].state === 'asks' ? T.waitingForYou : T.working(roles[k].name)) : T.phases[s.phase] ?? (s.lineup.length > 1 && s.lineup.every(x => s.finished.includes(x)) ? T.done : T.waitingForMessage); };
