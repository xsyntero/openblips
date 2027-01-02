// Saving and restoring a conversation, without Claude and without a window.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Storage } from '../src/storage.ts'; import { Team } from '../src/team.ts'; import type { AnyEntry, InfoEntry, New, SavedConversation } from '../src/shared/conversation.ts';
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-')), log: string[] = [], m = new Storage(b, (...x) => log.push(x.join(' '))), sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const newTeam = () => new Team({ folder: b, claude: () => null, browser: null as never, send() {}, title: 'Łódź i żółw' });
const a = newTeam(); a.entry({ t: 'user', text: 'Zrób „stronę” ąęł' }); a.entry({ t: 'steps', who: 'planner', list: ['x'], now: 'writes', running: true });
const p = a.ask({ t: 'questions', who: 'planner', questions: [{ question: 'Jaki?', answers: ['a', 'b'] }] }, 'Czeka' as never); p.catch(() => {});
a.show({ phase: 'work' }); a.step = { role: 'planner', prompt: 'P' }; a.sessions = { planner: 's1' }; a.queue = ['preface'];
let count = 0; for (let i = 0; i < 50; i++) m.save('p1', () => (count++, a.snapshot())); assert(!m.has('p1')); await sleep(700); assert.equal(count, 1); assert(m.has('p1'));
fs.writeFileSync(path.join(b, 'zly.json'), '{"wersja":1,"wpi'); fs.writeFileSync(path.join(b, 'inny.json'), '{"wersja":9}');
const d = m.load(); assert.deepEqual(d.map(x => x.id), ['p1']); assert.equal(log.length, 2); assert.equal(fs.readFileSync(path.join(b, 'zly.json'), 'utf8'), '{"wersja":1,"wpi');
const o = newTeam().restore(d[0]!); assert.equal(o.state.phase, 'stop'); assert.equal(o.state.agents.planner!.state, 'stopped'); assert.equal((o.entries[1] as AnyEntry).running, false); assert.equal((o.entries[2] as AnyEntry).interrupted, true); assert.equal(o.entries.at(-1)!.t, 'info');
assert.deepEqual([o.step!.prompt, o.sessions.planner, o.queue[0], o.state.title], ['P', 's1', 'preface', 'Łódź i żółw']); assert.equal(o.changedAt, a.changedAt);
const id = o.entry({ t: 'info', text: 'z' } as New<InfoEntry>).id; assert.equal(o.entries.filter(x => x.id === id).length, 1);
a.show({ phase: 'idle' }); a.step = null; assert.equal(newTeam().restore(structuredClone(a.snapshot())).state.phase, 'idle');
// Work interrupted by closing: the stretch already worked stays in the agent's time, and the hour with the app closed does not count.
const H = 3600e3, k = newTeam(); k.set('planner', 'working', ['writes']); Object.assign(k.state.agents.planner!, { time: 60e3, from: Date.now() - 120e3 }); k.show({ phase: 'work' }); k.step = { role: 'planner', prompt: 'P' };
const interrupted = (change?: (d: SavedConversation) => void) => { const d = structuredClone(k.snapshot()); d.savedAt! -= H; d.state.agents.planner!.from! -= H; change?.(d); return newTeam().restore(d); }, about = (ms: number, target: number) => assert(Math.abs(ms - target) < 1500, `work time ${ms} ms instead of ${target} ms`);
const r = interrupted(); about(r.state.agents.planner!.time!, 180e3); r.set('planner', 'working', ['writes']); about(r.workTime('planner'), 180e3);
about(interrupted(d => { delete d.savedAt; d.changedAt = d.state.agents.planner!.from! + 90e3; }).state.agents.planner!.time!, 150e3);     // a save from 0.7.0 has no `savedAt`, so the last entry counts
about(interrupted(d => { d.savedAt = d.state.agents.planner!.from! - 5e3; }).state.agents.planner!.time!, 60e3);     // a clock set back does not subtract time
m.save('p2', () => a.snapshot()); m.flush(); assert(m.has('p2')); assert(!fs.readdirSync(b).some(x => x.endsWith('.nowy')));
console.log('OK storage');
