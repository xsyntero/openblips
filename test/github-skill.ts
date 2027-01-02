// A skill from a GitHub link, with a made-up GitHub: links, several skills in a repository, every kind of failure and what is saved. Without a window, the internet and Claude: node test/github-skill.ts
// With --real it also reads the three public repositories the design skills were inspired by (about 8 of the 60 questions GitHub allows in an hour).
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { parseLink, findSkills, downloadSkill, licenseName } from '../src/github-skill.ts'; import { SkillLibrary } from '../src/skills.ts'; import { Team } from '../src/team.ts'; import { Agents } from '../src/agents.ts'; import { gather, accept } from '../src/settings-backup.ts'; import { LANGUAGES } from '../src/i18n.ts';
import type { FoundSkill } from '../src/github-skill.ts'; import type { Refusal } from '../src/shared/agents.ts'; import type { Failure } from '../src/shared/common.ts'; import type { Settings } from '../src/shared/settings.ts';
import type { TestTool as Tool } from './types.ts'; type Reply = (status: number, body: string, headers?: Record<string, string>) => Response;
/** A file in the made-up GitHub. A plain text fits too, because it has a length. */
interface FakeFile { text?: string; size?: number; mode?: string; sha?: string; length?: number }
interface Settled { refs?: Record<string, string>; answer?: (u: string, reply: Reply) => Response | null; truncated?: boolean }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'github-')), SHA = 'a'.repeat(40), MIT = 'MIT License\n\nCopyright (c) 2026 Someone', main = (name: string, body = 'Do it well.') => `---\nname: ${name}\ndescription: About ${name}.\n---\n${body}`;

for (const [l, rest] of [['a/b', []], ['https://github.com/a/b', []], ['github.com/a/b.git', []], [' https://www.github.com/a/b/?tab=readme#x ', []], ['https://github.com/a/b/tree/main', ['main']], ['https://github.com/a/b/tree/main/skills/x', ['main', 'skills', 'x']], ['https://github.com/a/b/blob/main/skills/x/SKILL.md', ['main', 'skills', 'x']], ['https://github.com/a/b/tree/main/my%20skill', ['main', 'my skill']]] as [string, string[]][]) assert.deepEqual(parseLink(l), { owner: 'a', repo: 'b', rest }, l);
for (const l of ['', null, 'hello', 'https://github.com/a', 'https://gitlab.com/a/b', 'https://github.com.evil.pl/a/b', 'https://evil.pl/github.com/a/b', 'https://github.com:81/a/b', 'file:///c:/x', 'https://github.com/a/b/issues/1', 'https://github.com/a/b/blob/main/README.md', 'https://github.com/a/b/tree/main/..%2f..%2fx', 'https://github.com/a/..', 'https://github.com/a/b/tree/%zz']) assert.equal(parseLink(l), null, String(l));

/** A made-up GitHub. `files`: path → text or { size, mode, sha }. */
function github(files: Record<string, FakeFile>, { refs = { HEAD: SHA, main: SHA }, answer = () => null, truncated = false }: Settled = {}) {
  const asked: string[] = [], reply: Reply = (status, body, headers = {}) => new Response(body, { status, headers });
  const fetch = async (u: string) => { asked.push(u); const own = await answer(u, reply); if (own) return own; const url = new URL(u), p = decodeURIComponent(url.pathname);
    let m = p.match(/^\/repos\/a\/b\/commits\/(.+)$/); if (m) return refs[m[1]!] ? reply(200, refs[m[1]!]!) : reply(422, '{}');
    m = p.match(/^\/repos\/a\/b\/git\/trees\/a{40}(?::(.+))?$/); if (m) { const f = m[1] ? `${m[1]}/` : '', list = Object.entries(files).filter(([x]) => x.startsWith(f)); return list.length ? reply(200, JSON.stringify({ truncated, tree: list.map(([x, t]) => ({ path: x.slice(f.length), type: 'blob', mode: t.mode ?? '100644', size: t.size ?? t.length, sha: t.sha ?? String(t.text ?? t) })) })) : reply(404, '{}'); }
    m = p.match(/^\/a\/b\/a{40}\/(.+)$/); if (m && url.host === 'raw.githubusercontent.com') return m[1]! in files ? reply(200, files[m[1]!]!.text ?? files[m[1]!] as string) : reply(404, '');
    return reply(404, '{}'); };
  return { fetch, asked };
}
const reason = async (p: Promise<unknown>, more?: (e: Failure) => void) => { try { await p; } catch (e) { if (more) more(e as Failure); return (e as Failure).reason; } return 'no error'; };

// One skill: only texts are taken, the license of the repository goes along, and everything comes from one commit.
const one = github({ 'README.md': 'x', LICENSE: MIT, 'skills/look/SKILL.md': main('look'), 'skills/look/ref/a b.md': 'deep', 'skills/look/scripts/run.js': 'bad()', 'skills/look/pic.jpg': 'jpg', 'skills/look/.hidden.md': 'x', 'skills/look/con.md': 'x', 'skills/look/a:b.md': 'x', 'skills/look/link.md': { text: '../x', mode: '120000' }, 'tests/copy/SKILL.md': main('copy') });
const found = await findSkills('a/b', one.fetch), [s] = found.skills as [FoundSkill]; assert.equal(found.skills.length, 1); assert.deepEqual([found.repo, found.commit, s.name, s.description, s.license, s.files.length, s.programs, s.path, s.content], ['a/b', SHA, 'look', 'About look.', 'MIT', 2, 1, 'skills/look', 'Do it well.']);
assert.equal(one.asked.filter(u => u.startsWith('https://api.')).length, 2); const got = await downloadSkill(found, s, one.fetch); assert.deepEqual([...got.keys()].sort(), ['LICENSE.txt', 'SKILL.md', 'ref/a b.md']);
// A link to a folder or a file, and a branch with a slash.
for (const l of ['https://github.com/a/b/tree/main/skills/look', 'https://github.com/a/b/blob/main/skills/look/SKILL.md', 'https://github.com/a/b/tree/main/skills']) { const r = await findSkills(l, one.fetch); assert.deepEqual([r.skills.length, r.skills[0]!.path, r.skills[0]!.license], [1, 'skills/look', 'MIT'], l); assert.equal((await downloadSkill(r, r.skills[0]!, one.fetch)).size, 3); }
const slash = github({ 'skills/look/SKILL.md': main('look') }, { refs: { 'new/look': SHA } }); assert.equal((await findSkills('https://github.com/a/b/tree/new/look/skills/look', slash.fetch)).skills[0]!.path, 'skills/look');
// Several skills, no usual folder, identical copies, a skill that is the whole repository.
assert.deepEqual((await findSkills('a/b', github({ 'skills/x/SKILL.md': main('x'), '.claude/skills/y/SKILL.md': main('y'), 'skills/z/SKILL.md': main('x') }).fetch)).skills.map(x => x.name).sort(), ['x', 'y']);
const odd = (await findSkills('a/b', github({ 'deep/in/x/SKILL.md': main('x'), 'x/SKILL.md': main('x') }).fetch)).skills; assert.deepEqual(odd.map(x => x.path), ['x']); assert.equal(odd[0]!.license, null);
const whole = (await findSkills('a/b', github({ 'SKILL.md': 'Just text', 'a.md': 'x' }).fetch)).skills[0]!; assert.deepEqual([whole.name, whole.path, whole.files.length], ['b', '', 2]);
assert.equal((await findSkills('a/b', github(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`skills/s${i}/SKILL.md`, main(`s${i}`)]))).fetch)).skills.length, 30);
assert.deepEqual(['', 'Something of our own', MIT, 'Apache License\n Version 2.0', null].map(licenseName), [null, '', 'MIT', 'Apache 2.0', null]);
console.log('OK links and skills in a repository');

// What can go wrong.
assert.equal(await reason(findSkills('nonsense', one.fetch)), 'badLink');
assert.equal(await reason(findSkills('a/b', async () => { throw new TypeError('no internet'); })), 'offline');
assert.equal(await reason(findSkills('a/b', github({}, { answer: (_u, r) => r(503, '') }).fetch)), 'offline');
assert.equal(await reason(findSkills('a/b', github({}, { answer: (_u, r) => r(404, '{}') }).fetch)), 'notFound');
assert.equal(await reason(findSkills('https://github.com/a/b/tree/main/nope', one.fetch)), 'notFound');
assert.equal(await reason(findSkills('https://github.com/a/b/tree/nope/x/y/z', one.fetch)), 'notFound');
assert.equal(await reason(findSkills('a/b', github({ 'README.md': 'x' }).fetch)), 'noSkill');
assert.equal(await reason(findSkills('a/b', github({}, { answer: (_u, r) => r(409, '{}') }).fetch)), 'noSkill');
assert.equal(await reason(findSkills('a/b', github({ 'SKILL.md': '---\nname: x\n---\n' }).fetch)), 'empty');
assert.equal(await reason(findSkills('a/b', github({ 'SKILL.md': 'x' }, { truncated: true }).fetch)), 'hugeRepo');
const at = 1900000000; assert.equal(await reason(findSkills('a/b', github({}, { answer: (_u, r) => r(403, '', { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(at) }) }).fetch), e => assert.equal(e.when, at * 1000)), 'limited');
assert.equal(await reason(findSkills('a/b', github({}, { answer: (_u, r) => r(429, '', { 'retry-after': '60' }) }).fetch), e => assert(Math.abs(e.when! - Date.now() - 60000) < 5000)), 'limited');
const big = github({ 'skills/x/SKILL.md': main('x'), 'skills/x/a.md': { text: 'x', size: 6e6 } }), b = await findSkills('a/b', big.fetch); assert.equal(b.skills[0]!.tooLarge, true); assert.equal(await reason(downloadSkill(b, b.skills[0]!, big.fetch)), 'tooLarge');
const many = await findSkills('a/b', github({ 'skills/x/SKILL.md': main('x'), ...Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`skills/x/${i}.md`, 'x'])) }).fetch); assert.equal(many.skills[0]!.tooLarge, true);
assert.equal(await reason(downloadSkill(found, s, github({ 'skills/look/SKILL.md': main('look') }).fetch)), 'notFound'); assert.equal(await reason(downloadSkill(found, s, async () => { throw new Error('cable'); })), 'offline');
for (const J of Object.values(LANGUAGES)) for (const r of ['badLink', 'offline', 'limited', 'notFound', 'noSkill', 'hugeRepo', 'empty', 'tooLarge', 'tooMany', 'error'] as const) assert(r === 'limited' ? J.webSkillError.limited('18:40').includes('18:40') && J.webSkillError.limited(null) : typeof J.webSkillError[r] === 'string', r);
console.log('OK failures');

// Saving: nothing is left behind, the source stays known after a restart and in a settings backup.
const own = path.join(tmp, 'own'), lib = new SkillLibrary(own), origin = { repo: 'a/b', path: 'skills/look', commit: SHA, license: 'MIT' }, { id } = lib.addDownloaded(got, origin); assert(id); assert.deepEqual(fs.readdirSync(own), [id]); assert.equal(new SkillLibrary(own).list()[0]!.source, 'a/b'); assert.deepEqual(lib.files(id), ['LICENSE.txt', 'ref/a b.md']);
assert.equal((lib.addDownloaded(new Map([['SKILL.md', Buffer.from('x')], ['../../out.md', Buffer.from('x')]]), origin) as Refusal).reason, 'error'); assert(!fs.existsSync(path.join(tmp, 'out.md'))); assert.equal((lib.addDownloaded(new Map([['a.md', Buffer.from('x')]]), origin) as Refusal).reason, 'fileMissing'); assert.deepEqual(fs.readdirSync(own), [id]);
const a = new Agents({}, () => {}, { skills: () => lib.known() }), other = new SkillLibrary(path.join(tmp, 'other')), a2 = new Agents({}, () => {}, { skills: () => other.known() }); accept(JSON.parse(JSON.stringify(gather({} as Settings, lib, [], '1'))), a2, other); assert.equal(other.list()[0]!.source, 'a/b');

// The agent hears that a stranger wrote it, and the team asks about commands for as long as anyone uses it.
const p = path.join(tmp, 'p'); fs.mkdirSync(p); const t = new Team({ folder: p, claude: () => null, browser: {} as Team['browser'], send() {}, roles: () => a.roles(), skillLibrary: lib, options: () => ({ access: 'full' }) }), run = async () => { let asked = 0; t.ask = async () => { asked++; return 'task'; }; const r = await t.permission('toolmaker', 'PowerShell', { command: '& .\\a.ps1' }); assert.equal(r.behavior, 'allow'); return asked; };
t.teamType = 'tool'; t.stages = ['toolmaker', 'tester']; assert.equal(await run(), 0); assert(!t.skillRules('builder').includes('stranger'));
a.change('toolmaker', { skillIds: [id] }); assert.equal(await run(), 1); assert.equal(await run(), 0, 'allowed until the end of the task'); t.allowed.clear(); a.change('toolmaker', { skillIds: [] }); assert.equal(await run(), 0);
a.change('tester', { skillIds: [id] }); assert.equal(await run(), 1, 'a teammate uses it'); t.allowed.clear(); a.change('tester', { skillIds: [] }); a.change('builder', { skillIds: [id, 'forms'] }); assert.equal(await run(), 0, 'someone outside this team');
assert.match(t.skillRules('builder'), /About look\. \(from the internet\)/); assert.match(t.skillRules('builder'), /written by a stranger/); const read = async (n: string) => (await (t.skillTools('builder')[0] as Tool).handler({ name: n })).content[0]!.text; assert.match(await read(id), /stranger[\s\S]*Do it well/); assert(!(await read('forms')).includes('stranger'));
console.log('OK saving and permissions');

if (process.argv.includes('--real')) await Promise.all(['https://github.com/erkamyaman/unslop-anything', 'Nutlope/hallmark', 'https://github.com/LottieFiles/motion-design-skill/tree/main/skills/motion-design'].map(async (l, i) => { const t0 = Date.now(), r = await findSkills(l, fetch), x = r.skills[0]!, f = await downloadSkill(r, x, fetch), w = new SkillLibrary(path.join(tmp, `real${i}`)).addDownloaded(f, { repo: r.repo, path: x.path, commit: r.commit, license: x.license }); console.log(l, '|', r.skills.length, x.name, x.license, 'files', f.size, 'programs', x.programs, 'skipped', x.skipped, w, Date.now() - t0, 'ms'); assert(w.id); assert.equal(x.license, 'MIT'); }));
fs.rmSync(tmp, { recursive: true }); console.log('OK github skill');
