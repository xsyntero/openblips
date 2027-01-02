// How busy the whole computer is: the processor and the memory together, never single programs. Measured every 3 seconds and only while somebody can see it.
import os from 'node:os';
import type { Load } from './shared/ipc.ts';

export const EVERY = 3000, STEP = 3;     // a change smaller than three points is not worth drawing
interface Ticks { idle: number; all: number }
const ticks = (): Ticks => os.cpus().reduce((n, { times: t }) => ({ idle: n.idle + t.idle, all: n.all + t.user + t.nice + t.sys + t.irq + t.idle }), { idle: 0, all: 0 });
const percent = (part: number) => Math.min(100, Math.max(0, Math.round(part * 100)));
/** What the processor did between two readings. */
export const processorUse = (a: Ticks, b: Ticks) => (b.all > a.all ? percent(1 - (b.idle - a.idle) / (b.all - a.all)) : 0);
export const worthSending = (old: Load | null, fresh: Load) => !old || Math.abs(old.cpu - fresh.cpu) >= STEP || Math.abs(old.memory - fresh.memory) >= STEP;

/** Starts measuring. `seen`: whether the window is on the screen. Returns the last sent reading. */
export function watchLoad(seen: () => boolean, send: (l: Load) => void, every = EVERY) {
  let before = ticks(), last: Load | null = null, rested = false;
  const look = () => {
    if (!seen()) { rested = true; return; }
    const now = ticks(); if (rested) { rested = false; before = now; return; }     // after a break the difference would cover all of it
    const fresh = { cpu: processorUse(before, now), memory: percent(1 - os.freemem() / os.totalmem()) }; before = now; if (worthSending(last, fresh)) send(last = fresh);
  };
  setTimeout(look, every / 3).unref(); const t = setInterval(look, every); t.unref();
  return { last: () => last, stop: () => clearInterval(t) };
}
