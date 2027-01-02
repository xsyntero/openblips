// When to ask about a new version: at start, every half hour and when the user returns to the window. A running app should learn about it without being reopened.
const MIN = 60_000, EVERY = 30 * MIN, GAP = 10 * MIN, AFTER_ERROR = MIN / 4;
/** `check` returns a promise: true when the server answered. `opportunity()` asks only when the last question was long enough ago. */
export function updateSchedule({ check, now = Date.now, repeatEvery = (fn, ms) => setInterval(fn, ms).unref() }: { check: () => Promise<boolean>; now?: () => number; repeatEvery?: (fn: () => void, ms: number) => unknown }) {
  let nextIdeas = 0;
  const ask = async () => { nextIdeas = now() + GAP; if (!await check()) nextIdeas = now() + AFTER_ERROR; };
  ask(); repeatEvery(ask, EVERY);
  return { opportunity: () => { if (now() >= nextIdeas) ask(); } };
}
/** How soon to resume work after a limit: a minute after it resets. Claude Code gives the time in seconds. Without a time, or with one more than a week away, the "Resume" button stays. */
export function resumeDelay(whenText: number | undefined, now = Date.now()) { if (!whenText) return null; const delay = Math.max(0, (whenText < 1e12 ? whenText * 1000 : whenText) - now) + 60000; return delay > 8 * 864e5 ? null : delay; }
