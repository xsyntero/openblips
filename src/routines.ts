// Routines: a message that goes to the team by itself on chosen days at a fixed time. They work only while the app is open.
import type { Routine } from './shared/conversation.ts';
export const MAX_ROUTINES = 10, ON_TIME = 10 * 60 * 1000;     // more than ten minutes late, we ask whether to run it at all
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Keeps only a valid routine. `from`: since when it applies, so it does not catch up on times before it was added. */
export function cleanRoutine(r: { [K in keyof Routine]?: Routine[K] | undefined } | null | undefined, now = Date.now()): Routine | null {
  const text = String(r?.text ?? '').replace(/[\x00-\x09\x0b-\x1f]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 2000), days = [...new Set((Array.isArray(r?.days) ? r.days : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  if (!text || !days.length || !TIME.test(r!.time!)) return null;
  return { id: /^r[a-z0-9]{6}$/.test(r!.id!) ? r!.id! : `r${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`, text, days, time: r!.time!, enabled: r!.enabled !== false, from: Number.isFinite(r!.from) ? r!.from! : now, lastRun: Number.isFinite(r!.lastRun) ? r!.lastRun! : 0 };
}
/** The time on a day `shiftDays` days away. Counted from the calendar, so a daylight saving change does not move it. */
const due = (r: Routine, now: number, shiftDays: number) => { const d = new Date(now), [g, m] = r.time.split(':').map(Number) as [number, number]; return new Date(d.getFullYear(), d.getMonth(), d.getDate() + shiftDays, g, m); };
function search(r: Routine, now: number, step: 1 | -1, matches: (t: number) => boolean) { for (let i = 0; i <= 7; i++) { const t = due(r, now, i * step); if (r.days.includes(t.getDay()) && matches(t.getTime())) return t.getTime(); } return null; }
export const lastDue = (r: Routine, now: number) => search(r, now, -1, t => t <= now);
export const nextDue = (r: Routine, now: number) => search(r, now, 1, t => t > now);
/** Routines whose time has come. Of several missed times only the last one counts. */
export const dueRoutines = (routines: Routine[] | undefined, now: number) => (routines ?? []).filter(r => r.enabled).flatMap(r => { const t = lastDue(r, now); return t === null || t <= (r.lastRun || 0) || t < r.from ? [] : [{ r, due: t, late: now - t > ON_TIME }]; });
/** Minutes from midnight. */
export const hourOf = (time: string) => { const [h, m] = time.split(':').map(Number) as [number, number]; return h * 60 + m; };
