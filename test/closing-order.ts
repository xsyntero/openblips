// Closing without a window: who asks, that the save comes before the animation, and that a window that hangs closes too.
import assert from 'node:assert/strict'; import { Closing, ANSWER, LIMIT, type ClosingHost } from '../src/closing.ts'; import type { ProjectRow } from '../src/shared/ipc.ts';
const ROW = { id: 'a', name: 'Kot w porcie', phase: 'work', who: 'coder' } as ProjectRow, sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
function make(o: Partial<ClosingHost> & { rows?: ProjectRow[]; system?: boolean } = {}) {
  const said: string[] = [], rows = o.rows ?? [], closing = new Closing({ working: () => rows, quiet: () => false, seen: () => true, log: t => said.push(`log ${t}`), tell: x => said.push(Array.isArray(x) ? `asks ${x.length}` : String(x)), askSystem: l => { said.push(`system ${l.length}`); return !!o.system; }, save: () => { said.push('save'); }, fade: async ms => { said.push(`fade ${ms}`); }, end: () => { said.push('end'); }, ...o });
  return { closing, said, rows };
}
// Nobody works: the save, then the animation, and the end once the page reports that it is covered.
{ const { closing, said } = make(); assert.equal(closing.request(), false); assert.deepEqual(said, ['save', 'cover']); assert.equal(closing.request(), false, 'a second click on the cross does not cut the animation'); closing.heard('covered'); closing.heard('covered'); await sleep(0); assert.deepEqual(said, ['save', 'cover', 'fade 24', 'end'], 'everything happens once'); }
{ const { closing, said } = make(); closing.request(); closing.heard('still'); await sleep(0); assert.deepEqual(said, ['save', 'cover', 'fade 120', 'end']); }
// The page hangs: the window goes anyway.
{ const { closing, said } = make(), t = performance.now(); closing.request(); while (!said.includes('end') && performance.now() - t < 3000) await sleep(10); const took = performance.now() - t; assert(said.includes('end') && took >= LIMIT - 20 && took < LIMIT + 300, `a silent page ended after ${took} ms`); }
// The team works: the question, and nothing is saved or stopped before the answer. Without an answer the window stays.
{ const { closing, said } = make({ rows: [ROW, ROW] }); assert.equal(closing.request(), false); assert.deepEqual(said, ['asks 2']); closing.heard('asks'); closing.heard('covered'); await sleep(ANSWER + 150); assert.deepEqual(said, ['asks 2'], 'the system window does not ask once the page does'); closing.request(); closing.heard('asks'); closing.heard('close'); await sleep(0); assert.deepEqual(said, ['asks 2', 'asks 2', 'save', 'cover']); closing.heard('covered'); await sleep(0); assert.equal(said.at(-1), 'end'); }
// The page does not show the question: the system window asks.
for (const system of [false, true]) { const { closing, said } = make({ rows: [ROW], system }); closing.request(); await sleep(ANSWER + 150); assert.deepEqual(said, system ? ['asks 1', 'system 1', 'save', 'cover'] : ['asks 1', 'system 1', 'null']); closing.heard('covered'); await sleep(0); assert.equal(said.includes('end'), system); }
// A minimized window goes without an animation, but still asks when the team works.
{ const { closing, said } = make({ seen: () => false }); assert.equal(closing.request(), true); assert.equal(closing.request(), true); assert.deepEqual(said, ['save']); }
for (const system of [false, true]) { const { closing, said } = make({ seen: () => false, rows: [ROW], system }); assert.equal(closing.request(), system); assert.deepEqual(said, system ? ['system 1', 'save'] : ['system 1']); }
// An update and the end of Windows: at once and without a question.
{ const { closing, said } = make({ quiet: () => true, rows: [ROW] }); assert.equal(closing.request(), true); assert.deepEqual(said, ['save']); }
{ const { closing, said } = make({ rows: [ROW] }); closing.save(); assert.equal(closing.request(), true); assert.deepEqual(said, ['save']); }
// A failed save does not leave a window that can't be closed.
{ const { closing, said } = make({ save: () => { throw new Error('disk full'); } }); closing.request(); closing.heard('covered'); await sleep(0); assert.match(said[0]!, /^log .*disk full/); assert.deepEqual(said.slice(1), ['cover', 'fade 24', 'end']); }
console.log('OK closing');
