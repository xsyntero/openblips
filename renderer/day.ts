// The day line of the screen "Routines": where each of today's routines stands. Pure functions, checked by test/day-line.ts.
import { hourOf } from '../src/routines.ts';
import type { Routine } from '../src/shared/conversation.ts';

/** A place on the line. `x` in pixels, `row` 0 on the line and 1 above it, `more` how many later ones did not fit here. */
export interface Stop<R> { r: R; at: number; x: number; row: 0 | 1; more: number }
/** The narrowest distance between two faces of one row, and how far from its true hour a face may still stand. */
export const ROOM = 50, DRIFT = 64;

/** Part of the day, 0 to 1. */
export const dayPart = (t: number) => { const d = new Date(t); return (d.getHours() * 60 + d.getMinutes()) / 1440; };
/** Today's routines from the earliest. The switched off ones stay, so the line does not jump when a switch is clicked. */
export const ofToday = <R extends Pick<Routine, 'days' | 'time'>>(list: R[], now: number) => list.filter(r => r.days.includes(new Date(now).getDay())).map(r => ({ r, at: hourOf(r.time) / 1440 })).sort((a, b) => a.at - b.at);
/** Near hours go to two rows, then a little to the side. What would stand too far from its hour is counted at the last face instead. */
export function placeStops<R>(list: { r: R; at: number }[], width: number): Stop<R>[] {
  const stops: Stop<R>[] = [], last: [Stop<R> | null, Stop<R> | null] = [null, null];
  for (const { r, at } of list) {
    const x = at * width, free = last.map(s => Math.max(x, s ? s.x + ROOM : 0)) as [number, number], row = free[0] <= x || free[0] <= free[1] ? 0 : 1;
    if (stops.length && (free[row] - x > DRIFT || free[row] > width)) { stops.at(-1)!.more++; continue; }
    stops.push(last[row] = { r, at, x: free[row], row, more: 0 });
  }
  return stops;
}
