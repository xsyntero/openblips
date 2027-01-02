// A project that is neither a page nor a game: the Toolmaker, a team put together by the Planner, a result in files and a Tester without a browser. Without Claude: node test/any-project.ts
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROLES } from '../src/roles.ts'; import { Agents, ONLY_HERE } from '../src/agents.ts'; import { Team } from '../src/team.ts';
import type { AgentKey, TeamType } from '../src/shared/agents.ts'; import type { FinalEntry, Step, TeamAnswer, TeamEntry } from '../src/shared/conversation.ts';
type Turn = Awaited<ReturnType<Team['turn']>>; import type { TestTool as Tool } from './types.ts';
/** How one faked turn ends: who should have it, and what comes out. */
type Planned = [who: AgentKey, w: Turn];
interface Proposal { type: TeamType; new_people?: object[]; extra_people?: AgentKey[] }
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'any-')), a = new Agents({}), plan: Planned[] = [], asked: [role: AgentKey, prompt: string][] = []; let z!: Team;
const newTeam = () => { z = new Team({ folder, claude: () => null, browser: {} as Team['browser'], send: () => {}, roles: () => a.roles(z?.state.changes) }); z.turn = async (role: AgentKey, prompt: string) => { z.set(role, 'working', ['readsTask']); asked.push([role, prompt]); const [who, w] = plan.shift() ?? []; assert.equal(role, who); return w!; }; return z; };
const tools = (role: AgentKey, n: string, w: Turn = {}, step = {} as Step) => (z.tools(role, w, step) as Tool[]).find(x => x.name === n)!, tab = () => z.entries.findLast(w => w.t === 'team')!;
const propose = (d: Proposal) => tools('planner', 'propose_team').handler({ project_name: 'X', plan: ['a', 'b'], extra_people: [], new_people: [], ...d }), permission = async (d: Proposal, choice?: TeamAnswer) => { const t = propose(d); await null; const k = tab(); z.answer(k.id, choice ?? k.stages.filter(e => e.enabled).map(e => e.role)); return [k, await t] as const; };
const req = { language: 'Polish', title: 't', description: 'OPIS', done_when: ['WARUNEK'], summary: 's' }, handOut = async () => { const w: Turn = {}, r = await tools('planner', 'assign_task', w).handler(req); assert(!r.isError, r.content[0]!.text); return w; };
const runSteps = async (what: () => unknown, ...steps: Planned[]) => { asked.length = 0; plan.push(...steps); await what(); await z.end; assert.equal(plan.length, 0, JSON.stringify(z.entries.at(-1))); return asked.map(x => x[0]); };
const handsIn = { handedIn: { title: 'T', message: 'W', remarks: [] } }, well = { verdict: { works: true, message: 'w', remarks: [], checked: ['s'] } };

// A tool: the Toolmaker builds, the Tester checks. Only here do they get commands.
newTeam(); let [k]: readonly [TeamEntry, ...unknown[]] = await permission({ type: 'tool' }); assert.deepEqual(z.stages, ['toolmaker', 'tester']); assert.equal(z.main(), 'toolmaker'); assert.equal(z.web(), false); assert.equal(z.state.preview, 'files'); assert(ROLES.toolmaker!.tools.includes('PowerShell'));
assert(z.roleTools('tester').includes('PowerShell')); assert.equal((await z.permission('tester', 'PowerShell', { command: 'python licz.py' })).behavior, 'allow'); assert.match(z.projectRules('tester'), /nothing to open in the browser/); assert.equal(z.projectRules('toolmaker'), '');
// Only something that is in the folder can be handed in. The user's photos and notes are not a project yet.
const hand_in = (role: AgentKey, w: Turn = {}) => tools(role, 'hand_in', w).handler({ title: 't', message: 'w', remarks: [] }); fs.mkdirSync(path.join(folder, 'photos')); fs.writeFileSync(path.join(folder, 'photos', 'a.jpg'), 'x'); assert((await hand_in('toolmaker')).isError); let w = await handOut(); assert.equal(w.start, 'toolmaker'); fs.writeFileSync(path.join(folder, 'porządek.ps1'), 'x'); assert(!(await hand_in('toolmaker')).isError);
// A verdict without a browser, but not blindly.
const ver = (w: Turn) => tools('tester', 'verdict', w).handler({ works: true, message: 'w', checked: ['s'], remarks: [] }); assert((await ver({})).isError); assert(!(await ver({ looked: true })).isError);
// The whole run. The result is files, so the card does not offer a preview.
assert.deepEqual(await runSteps(() => z.sendMessage('x'), ['planner', w], ['toolmaker', handsIn], ['tester', well], ['planner', { result: 'w' as never }]), ['planner', 'toolmaker', 'tester', 'planner']); assert.match(asked[3]![1], /opens the folder/); assert.match(asked[1]![1], /already exists/);
await tools('planner', 'announce_result', {}, { final: true } as Step).handler({ message: 'w', finished: ['x'], good_to_know: [], nextIdeas: [] }); assert.equal((z.entries.at(-1) as FinalEntry).preview, 'files');
// When a page appears in such a project, the preview comes back by itself.
fs.writeFileSync(path.join(folder, 'index.html'), 'x'); assert.equal(z.web(), true); assert(!z.roleTools('tester').includes('PowerShell')); assert.equal(z.result(), 'other'); fs.rmSync(path.join(folder, 'index.html'));

// Something else entirely: the Planner puts people together itself, and without them it gets a hint.
newTeam(); assert((await propose({ type: 'other' })).isError); const new_people = [{ name: 'Trener', job: 'Układa plan treningów.', instructions: 'You are a running coach. Build up slowly.', internet: false, commands: false }, { name: 'Dietetyk', job: 'Dobiera posiłki.', instructions: 'You are a dietitian.', internet: true, commands: false }];
[k] = await permission({ type: 'other', new_people, extra_people: ['researcher', 'editor'] }); const [p1, p2] = Object.keys(z.state.changes) as [AgentKey, AgentKey]; assert(ONLY_HERE.test(p1) && ONLY_HERE.test(p2)); assert.deepEqual(z.stages, ['researcher', p1, p2, 'editor', 'tester']); assert.equal(z.main(), p1); assert(!k.stages.find(e => e.role === p1)!.option); assert(k.stages.find(e => e.role === p2)!.option); assert(!k.stages.some(e => ['builder', 'coder', 'toolmaker'].includes(e.role)));
const r = z.roles(); assert.equal(r[p1]!.name, 'Trener'); assert.match(r[p1]!.prompt, /running coach[\s\S]*"hand_in"/); assert(!/index\.html is always|entry point is always/.test(r[p1]!.prompt)); assert(!r[p1]!.tools.includes('WebSearch') && r[p2]!.tools.includes('WebSearch')); assert(!r[p1]!.tools.includes('PowerShell')); const view = a.forWindow(z.state.changes); assert.equal(view[p1]!.description, 'Układa plan treningów.'); assert(view[p1]!.onlyHere); assert.notEqual(view[p1]!.color, view[p2]!.color); assert(!['amber', 'blue'].includes(view[p1]!.color));
assert(!(p1 in a.forWindow({}))); assert.match(z.projectRules('editor'), /isn't a web page/); assert(!z.roleTools('tester').includes('PowerShell'));
// Changes pass the app's filter without losses, and after "Change the team" the first of the made people stays.
assert.deepEqual(a.cleanProject(z.state.changes), z.state.changes); assert(z.changeLineup(['tester'])); assert.deepEqual(z.stages, [p1, 'tester']);
// A second proposal after the user's remarks replaces the previous people. Two people with the same name are a mistake.
newTeam(); const t = propose({ type: 'other', new_people }); await null; z.answer(tab().id, 'no diet'); await t; await permission({ type: 'other', new_people: new_people.slice(0, 1) }); assert.deepEqual(Object.values(z.state.changes).map(x => x.name), ['Trener']); newTeam(); assert((await propose({ type: 'other', new_people: [new_people[0]!, new_people[0]!] })).isError);
// A page and a game stay as before, also when the Planner adds people.
newTeam(); await permission({ type: 'page', new_people }); assert.deepEqual(z.stages, ['builder', 'tester']); assert.deepEqual(z.state.changes, {}); assert.equal(z.web(), true); assert((await ver({ looked: true })).isError); assert((await hand_in('builder')).isError);
fs.rmSync(folder, { recursive: true }); console.log('OK any project');
