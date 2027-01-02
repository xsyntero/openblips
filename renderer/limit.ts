// The limit of the Claude plan as the sidebar shows it. The numbers come from the team's last work, so a limit that has reset since then counts as unused.
import type { Limits, LimitUse } from '../src/shared/settings.ts';

/** `used` 0 to 1. `resetsAt` in milliseconds; null when it is not known or has already passed. */
export interface LimitNow { which: 'fiveHours' | 'week'; used: number; resetsAt: number | null; reset: boolean }
/** From here on the ring is red. */
export const LOW = .9;
const inMs = (t: number) => (t < 1e12 ? t * 1000 : t);
export function limitNow(which: LimitNow['which'], l: LimitUse | null, now: number): LimitNow | null {
  if (!l) return null; const at = l.resetsAt ? inMs(l.resetsAt) : null, reset = at !== null && at <= now;
  return { which, used: reset ? 0 : Math.min(1, Math.max(0, l.count)), resetsAt: reset ? null : at, reset };
}
/** Both limits, the one that runs out first at the front. */
export const limitsNow = (l: Limits | null | undefined, now: number): LimitNow[] => (l ? [limitNow('fiveHours', l.fiveHours, now), limitNow('week', l.week, now)].filter(x => x !== null).sort((a, b) => b.used - a.used) : []);
/** The percent to show. 99.6% is not "all of it" yet, and the ring must not turn red a moment before the number does. */
export const shownPercent = (used: number) => (used >= 1 ? 100 : Math.floor(used * 100 + 1e-6));
