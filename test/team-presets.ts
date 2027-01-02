// More agents than the basic five: who is proposed, who prepares and who builds, and who the fixes go back to. Without a window and without Claude: node test/team-presets.ts
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROLES } from '../src/roles.ts'; import { Agents, MODES } from '../src/agents.ts'; import { Team } from '../src/team.ts'; import { LANGUAGES } from '../src/i18n.ts'; import { ROLE_LOOKS } from '../src/appearance.ts'; import { hasStarted } from '../renderer/text.ts';
import type { AgentKey, TeamType } from '../src/shared/agents.ts'; import type { AnyEntry, ProjectState, Step, TeamAnswer } from '../src/shared/conversation.ts';
type Turn = Awaited<ReturnType<Team['turn']>>; type Tool = { name: string; inputSchema: { extra_people?: { description?: string } }; handler: (a: object, extra?: unknown) => Promise<{ isError?: boolean; content: { text: string }[] }> };
/** How one faked turn ends: who should have it, and what comes out. */
type Planned = [who: AgentKey, w: Turn];
const EXTRAS = Object.keys(ROLES).filter(k => ROLES[k]!.optionalRole); for (const k of ['researcher', 'analyst', 'artist', 'soundDesigner', 'editor', 'translator']) assert(EXTRAS.includes(k), k);
// Every built-in agent has a look nobody else has, a description in both languages, a place in the modes and instructions with a locked part.
const looks = Object.values(ROLE_LOOKS).map(w => w.color + w.head); assert.equal(new Set(looks).size, looks.length); assert.deepEqual(Object.keys(ROLE_LOOKS).sort(), Object.keys(ROLES).sort());
for (const [k, r] of Object.entries(ROLES)) { for (const t of ['light', 'thorough'] as const) assert(MODES[t]![k], `${k} in mode ${t}`); assert(r.instructions.startsWith('You are the'), k); assert(r.prompt.startsWith(r.instructions)); assert(r.prompt.length > r.instructions.length + 200); assert(!/hand_in|verdict|propose_team/.test(r.instructions), `${k}: tool name in the editable part`); assert(r.when || ['planner', 'builder', 'coder', 'tester', 'toolmaker'].includes(k), k);
  for (const J of Object.values(LANGUAGES)) { const s = J.roles[k]!; for (const p of ['name', 'whom', 'description', 'when', 'no'] as const) assert(s[p], `${k}.${p}`); assert(s.can.length >= 3); assert(J.wishesExample[k], k); } }
// Only those who need the internet have it. Nobody with the internet gets system commands in an ordinary project.
for (const [k, r] of Object.entries(ROLES)) assert.equal(r.tools.includes('WebFetch'), k === 'researcher');

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'team-')), a = new Agents({}), states: ProjectState[] = [], plan: Planned[] = [], asked: [role: AgentKey, prompt: string][] = []; let z!: Team;
const newTeam = () => { states.length = 0; z = new Team({ folder, claude: () => null, browser: {} as Team['browser'], send: (type, _d) => { if (type === 'state' && z) states.push(structuredClone(z.state)); }, roles: () => a.roles() }); z.turn = async (role: AgentKey, prompt: string) => { z.set(role, 'working', ['readsTask']); asked.push([role, prompt]); const [who, w] = plan.shift() ?? []; assert.equal(role, who); return w!; }; return z; };
const tools = (role: AgentKey, n: string, w: Turn = {}, step = {} as Step) => (z.tools(role, w, step) as Tool[]).find(x => x.name === n)!, tab = () => z.entries.findLast(w => w.t === 'team')!;
const proposeTeam = async (d: { type?: TeamType; extra_people?: AgentKey[] }, choice?: TeamAnswer) => { const t = tools('planner', 'propose_team').handler({ type: 'page', project_name: 'X', plan: ['a', 'b'], extra_people: [], ...d }); const k = tab(); z.answer(k.id, choice ?? k.stages.filter(e => e.enabled).map(e => e.role)); await t; return k; };
// The card shows everyone possible, in working order. Only those the Planner chose and those from the ready-made team are on.
newTeam(); let k = await proposeTeam({ extra_people: ['editor', 'researcher'] }); assert.deepEqual(k.stages.map(e => e.role), ['researcher', 'builder', 'analyst', 'artist', 'soundDesigner', 'editor', 'translator', 'tester']); assert.deepEqual(z.stages, ['researcher', 'builder', 'editor', 'tester']); assert.equal(z.main(), 'builder'); assert(k.stages.every(e => e.option || e.role === 'builder'));
newTeam(); k = await proposeTeam({ type: 'game', extra_people: ['soundDesigner'] }); assert.deepEqual(z.stages, ['coder', 'artist', 'soundDesigner', 'tester']); newTeam(); await proposeTeam({}); assert.deepEqual(z.stages, ['builder', 'tester']);
// A custom agent marked "always" works after the built-in ones, before the Tester.
const w1 = a.add({ name: 'Ada', description: 'Dodaje podpis.', always: true })!; newTeam(); await proposeTeam({ extra_people: ['translator'] }); assert.deepEqual(z.stages, ['builder', 'translator', w1, 'tester']); a.remove(w1);
// The tool description tells the Planner when to take whom.
const descriptionOf = tools('planner', 'propose_team').inputSchema.extra_people!.description ?? JSON.stringify(tools('planner', 'propose_team').inputSchema.extra_people); for (const x of EXTRAS) assert(descriptionOf.includes(`${x}:`), x);

// A full run: the Researcher prepares, the Builder builds, faults go back to the Builder, not to the Researcher.
const req = { title: 't', description: 'OPIS', done_when: ['WARUNEK'], summary: 's' }, handsIn = { handedIn: { title: 'T', message: 'W', remarks: [] } }, bad = { verdict: { works: false, message: 'w', remarks: ['USTERKA'], checked: [] } }, well = { verdict: { works: true, message: 'w', remarks: [], checked: ['s'] } };
const runSteps = async (what: () => unknown, ...steps: Planned[]) => { asked.length = 0; plan.push(...steps); await what(); await z.end; assert.equal(plan.length, 0, (z.entries.at(-1) as AnyEntry).text); return asked.map(x => x[0]); };
newTeam(); await proposeTeam({ extra_people: ['researcher', 'editor'] }); const start = async (starts?: string) => { const w: Turn = {}; const r = await tools('planner', 'assign_task', w).handler({ language: 'Polish', ...req, starts }); assert(!r.isError, r.content[0]!.text); return w; };
let w = await start(); assert.equal(w.start, 'researcher');
assert.deepEqual(await runSteps(() => z.sendMessage('x'), ['planner', w], ['researcher', handsIn], ['builder', handsIn], ['editor', handsIn], ['tester', bad], ['builder', handsIn], ['tester', well], ['planner', { result: 'w' as never }]), ['planner', 'researcher', 'builder', 'editor', 'tester', 'builder', 'tester', 'planner']);
assert.match(asked[2]![1], /Researcher[\s\S]*WARUNEK[\s\S]*OPIS/); assert.match(asked[5]![1], /USTERKA/); assert(!/WARUNEK/.test(asked[1]![1]) || /OPIS/.test(asked[1]![1])); assert.deepEqual(z.state.finished, z.state.lineup);
for (const [i, s] of states.entries()) if (s.isFix) assert(s.finished.includes('researcher'), `state ${i}: the Researcher waits during fixes`); assert(states.some(s => s.holder === 'researcher' && !hasStarted(s, 'builder')));
// A change in a finished project starts with the builder, unless the Planner points to the Researcher.
fs.writeFileSync(path.join(folder, 'index.html'), 'x'); assert.equal((await start()).start, 'builder'); assert.equal((await start('Researcher')).start, 'researcher'); assert.equal((await start('Editor')).start, 'editor');
// A message directly to the Researcher: it hands in notes and that is all, the Tester has nothing to check.
assert.deepEqual(await runSteps(() => z.sendMessage('sprawdź ceny', { chat: 'researcher' }), ['researcher', handsIn]), ['researcher']); assert.equal(z.state.phase, 'idle'); assert.equal(z.entries.at(-1)!.t, 'final');
assert.deepEqual(await runSteps(() => z.sendMessage('popraw', { chat: 'editor' }), ['editor', handsIn], ['tester', bad], ['editor', handsIn], ['tester', well]), ['editor', 'tester', 'editor', 'tester']);
// Changing the team: the builder stays, the others as you like, the order is always the same.
assert(z.changeLineup(['translator', 'researcher', 'tester', 'coder', 'planner'])); assert.deepEqual(z.stages, ['researcher', 'builder', 'translator', 'tester']); assert(z.changeLineup([])); assert.deepEqual(z.stages, ['builder']);
// The Researcher hands in work only with notes in a file. The others need a project.
fs.rmSync(path.join(folder, 'index.html')); const hand_in = (role: AgentKey) => tools(role, 'hand_in').handler({ title: 't', message: 'w', remarks: [] }); assert((await hand_in('researcher')).isError); assert((await hand_in('editor')).isError); fs.mkdirSync(path.join(folder, 'notes')); fs.writeFileSync(path.join(folder, 'notes', 'research.md'), 'x'); assert(!(await hand_in('researcher')).isError); assert((await hand_in('builder')).isError);
// Only someone who has the internet in their tools gets it without a question.
assert.equal((await z.permission('researcher', 'WebSearch', { query: 'x' })).behavior, 'allow'); assert.equal((await z.permission('researcher', 'WebFetch', { url: 'https://example.com/' })).behavior, 'allow'); assert.equal((await z.permission('builder', 'WebFetch', { url: 'https://example.com/' })).behavior, 'deny'); assert.equal((await z.permission('researcher', 'Bash', { command: 'dir' })).behavior, 'deny');
for (const u of ['http://localhost:3000/', 'http://192.168.1.1/', 'file:///c:/x', 'http://127.0.0.1/', 'http://[::1]/', 'invalid']) assert.equal((await z.permission('researcher', 'WebFetch', { url: u })).behavior, 'deny', u);
fs.rmSync(folder, { recursive: true }); console.log('OK team presets');
