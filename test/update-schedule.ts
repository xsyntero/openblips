// When a running app asks about a new version: node test/update-schedule.ts. Without a network and without waiting, the clock is faked.
import assert from 'node:assert/strict';
import { updateSchedule } from '../src/update-schedule.ts';
const MIN = 60_000;
function attempt(result: (n: number) => boolean = () => true) {
  let time = 1_000_000, clock: { fn: () => void; ms: number; due: number } | null = null; const questions: number[] = [];
  const r = updateSchedule({ check: async () => { questions.push(time / MIN); return result(questions.length); }, now: () => time, repeatEvery: (fn, ms) => { clock = { fn, ms, due: time + ms }; } });
  const min = async (n: number) => { const target = time + n * MIN; while (clock && clock.due <= target) { time = clock.due; clock.due += clock.ms; clock.fn(); await null; await null; } time = target; };
  return { r, min, count: () => questions.length, still: () => new Promise(setImmediate) };
}
{ const p = attempt(); await p.still(); assert.equal(p.count(), 1); await p.min(29); assert.equal(p.count(), 1); await p.min(2); assert.equal(p.count(), 2); await p.min(120); assert.equal(p.count(), 6); console.log('OK asks at the start, then every half an hour while the window stays open'); }
{ const p = attempt(); await p.still(); await p.min(12); p.r.opportunity(); await p.still(); assert.equal(p.count(), 2); console.log('OK asks right after coming back to the window'); }
{ const p = attempt(); await p.still(); await p.min(5); for (let i = 0; i < 20; i++) p.r.opportunity(); await p.still(); assert.equal(p.count(), 1); await p.min(6); for (let i = 0; i < 20; i++) p.r.opportunity(); await p.still(); assert.equal(p.count(), 2); console.log('OK switching windows does not flood the server with requests'); }
{ const p = attempt(n => n > 1); await p.still(); p.r.opportunity(); await p.still(); assert.equal(p.count(), 1); await p.min(1); p.r.opportunity(); await p.still(); assert.equal(p.count(), 2); await p.min(1); p.r.opportunity(); await p.still(); assert.equal(p.count(), 2); console.log('OK after a failed request (no internet) it tries again after a while'); }
