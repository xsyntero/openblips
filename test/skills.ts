// Agent skills: built-in ones from the app and the user's own from a folder. Without a window and without Claude: node test/skills.ts
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { SkillLibrary, BUILT_IN, parseSkill } from '../src/skills.ts'; import { ROLES } from '../src/roles.ts'; import { Agents } from '../src/agents.ts'; import { Team } from '../src/team.ts'; import { LANGUAGES } from '../src/i18n.ts';
import type { AgentKey, Refusal } from '../src/shared/agents.ts';
import type { TestTool as Tool } from './types.ts';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-')), makeFolder = (n: string, files: Record<string, string>) => { const d = path.join(tmp, n); for (const [p, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), t); } return d; };
const u = new SkillLibrary(path.join(tmp, 'own'));

// Built-in: each has a file with a name, description and content, texts in both languages and an agent that gets it. Roles do not point to something that does not exist.
assert(Object.keys(BUILT_IN).length >= 15); for (const [id, g] of Object.entries(BUILT_IN)) { assert(g.description!.length > 30 && g.description!.length < 240, id); assert(u.text(id)!.length > 600, `${id}: too short`); assert(!u.text(id)!.startsWith('---')); for (const J of Object.values(LANGUAGES)) assert(J.skills[id]?.[0] && J.skills[id]?.[1], `${id}: missing text`); }
for (const J of Object.values(LANGUAGES)) assert.deepEqual(Object.keys(J.skills).sort(), Object.keys(BUILT_IN).sort());
for (const [k, r] of Object.entries(ROLES)) { assert(r.skillIds.length, k); for (const id of r.skillIds) assert(BUILT_IN[id], `${k}: ${id}`); } const used = new Set(Object.values(ROLES).flatMap(r => r.skillIds)); for (const id of Object.keys(BUILT_IN)) assert(used.has(id), `nobody gets ${id}`);
console.log('OK built-in skills:', Object.keys(BUILT_IN).length);

// The description at the top of the file, also with Windows line endings, quoted and wrapped over several lines.
assert.deepEqual(parseSkill('---\r\nname: my-skill\r\ndescription: "Does: things"\r\n---\r\n# Hi\r\n'), { name: 'my-skill', description: 'Does: things', content: '# Hi' });
assert.equal(parseSkill('---\nname: a\ndescription: >\n  first line\n  second line\nlicense: MIT\n---\nx').description, 'first line second line'); assert.deepEqual(parseSkill('# Bez opisu\ntekst'), { name: null, description: null, content: '# Bez opisu\ntekst' });
// The user's own: a copy in the app data, so it works after the original is deleted.
const source = makeFolder('Mój styl', { 'SKILL.md': '---\nname: my-style\ndescription: How my pages look.\n---\nUse lime green.', 'wzory/kolory.md': '#b4d440', 'logo.png': '\x89PNG\0\0' }), w = u.add(source) as { id: string }; assert(w.id.startsWith('m-')); fs.rmSync(source, { recursive: true });
assert.deepEqual(u.list().map(x => [x.id, x.name, x.description]), [[w.id, 'my-style', 'How my pages look.']]); assert.equal(u.text(w.id), 'Use lime green.'); assert.deepEqual(u.files(w.id), ['logo.png', 'wzory/kolory.md']); assert.equal(u.text(w.id, 'wzory/kolory.md'), '#b4d440');
for (const invalid of ['../../x', 'C:/Windows/win.ini', 'nie-ma.md', 'logo.png', '..', '']) if (invalid) assert.equal(u.text(w.id, invalid), null, invalid); assert.equal(u.text('nie-ma'), null); assert.equal(u.text('../moje'), null);
// What it does not accept and why.
assert.equal((u.add(makeFolder('empty', { 'a.txt': 'x' })) as Refusal).reason, 'fileMissing'); assert.equal((u.add(path.join(tmp, 'nie-ma')) as Refusal).reason, 'fileMissing'); assert.equal((u.add(makeFolder('pusta tresc', { 'SKILL.md': '---\nname: x\n---\n' })) as Refusal).reason, 'empty'); assert.equal((u.add(makeFolder('wielki', { 'SKILL.md': 'x'.repeat(50), 'duzy.bin': 'x'.repeat(6e6) })) as Refusal).reason, 'tooLarge'); assert.equal((u.add(makeFolder('tlum', Object.fromEntries([['SKILL.md', 'x'], ...Array.from({ length: 320 }, (_, i) => [`p/${i}.txt`, 'x'])]))) as Refusal).reason, 'tooLarge');
assert.equal(fs.readdirSync(path.join(tmp, 'own')).length, 1, 'a rejected skill left files behind'); const without = u.add(makeFolder('Bez nazwy', { 'skill.md': '# Just text\nDo it well.' })) as { id: string }; assert.equal(u.list().find(x => x.id === without.id)!.name, 'Bez nazwy');
// A deleted one disappears from the list but stays in the archive, and the agent that had it still works.
const a = new Agents({}, () => {}, { skills: () => u.known() }); assert(a.change('builder', { skillIds: [w.id, 'forms', 'nie-ma', w.id, 7 as never] })); assert.deepEqual(a.roles().builder!.skillIds, ['forms', w.id]); assert.equal(a.forWindow().builder!.modified, true);
assert(u.remove(w.id)); assert.equal(u.remove(w.id), false); assert.equal(u.remove('forms'), false); assert(!u.list().some(x => x.id === w.id)); assert.equal(fs.readdirSync(path.join(tmp, 'own', '_archive')).length, 1); assert.deepEqual(a.roles().builder!.skillIds, ['forms']);
assert(a.change('builder', { skillIds: [...ROLES.builder!.skillIds].reverse() })); assert.equal(a.forWindow().builder!.modified, false, 'the recommended set in a different order is still the recommended one'); a.change('tester', { skillIds: [] }); assert.deepEqual(a.roles().tester!.skillIds, []); a.change('tester', { skillIds: null }); assert.deepEqual(a.roles().tester!.skillIds, ROLES.tester!.skillIds);
console.log('OK custom skills');

// An agent sees the index of its skills in the prompt and reads the content with a tool. It does not get someone else's or a switched off one.
const folder = makeFolder('project', { 'index.html': 'x' }), z = new Team({ folder, claude: () => null, browser: {} as Team['browser'], send() {}, roles: () => a.roles(), skillLibrary: u });
a.change('builder', { skillIds: ['forms', without.id] }); const index = z.skillRules('builder'); assert.match(index, /"skill"/); assert.match(index, /- forms: /); assert(index.includes(`- ${without.id}: Bez nazwy`)); assert(!index.includes('- charts:')); assert(!index.includes('Just text'));
const read = async (role: AgentKey, arg: object) => { const t = (z.skillTools(role) as Tool[]).find(x => x.name === 'skill')!, r = await t.handler(arg); return r.isError ? null : r.content[0]!.text; };
assert.match((await read('builder', { name: 'forms' }))!, /label/i); assert.match((await read('builder', { name: without.id }))!, /Do it well/); assert.equal(await read('builder', { name: 'game-feel' }), null); a.change('artist', { skillIds: [] }); assert.equal(z.skillRules('artist'), ''); assert.deepEqual(z.skillTools('artist'), []);
fs.rmSync(tmp, { recursive: true }); console.log('OK skills');
