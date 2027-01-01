// A direct chat with an agent: who gets the message, who checks, what goes to which conversation. Without Claude: only the agent's turn is replaced.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Team } from '../src/team.ts'; import type { AgentKey } from '../src/shared/agents.ts'; import type { AnyEntry, Entry, FinalEntry, HandoverEntry, Step, Task } from '../src/shared/conversation.ts';
type Turn = Awaited<ReturnType<Team['turn']>>;

/** `scenario`: the agents' answers in order, each is [role, result of the turn, files touched in that turn]. */
function make(scenario: [who: AgentKey, result: Turn, files?: string[]][], stages = ['builder', 'artist', 'tester']) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'direct-')), turns: { role: AgentKey; prompt: string; step?: Step }[] = [], versions: string[] = [];
  fs.writeFileSync(path.join(folder, 'index.html'), '<h1>x</h1>');
  const z = new Team({ folder, claude: () => 'x', browser: {} as Team['browser'], send: () => {}, saveVersion: async id => { versions.push(id); return [...versions]; } });
  z.teamType = 'page'; z.stages = stages; z.state.lineup = ['planner', ...stages]; z.task = { description: 'Strona', done_when: ['działa'] } as Task;
  z.turn = async (role, prompt, step) => {
    turns.push({ role, prompt, step }); const [who, result, files = []] = scenario.shift() ?? [];
    assert.equal(who, role, `expected turn: ${who}, but working is ${role}`); for (const p of files) z.touched.set(p, 'modified');
    return result!;
  };
  return { z, turns, versions };
}
const hand_in = (message: string, remarks: string[] = []) => ({ handedIn: { title: 'RenameField', message, remarks } }), verdict = (works: boolean, list: string[]) => ({ openedPage: true, verdict: { works, message: works ? 'Działa.' : 'Są usterki.', checked: works ? list : [], remarks: works ? [] : list } });
const types = (z: Team, chat?: AgentKey) => z.entries.filter(w => (chat ? w.chat === chat : !w.chat)).map(w => w.t);

{ // A change at the Artist: the Artist makes it, the Tester checks it, the Planner does not work.
  const { z, turns, versions } = make([['artist', hand_in('Kot jest rudy.', ['Szalik to przykład']), ['style.css']], ['tester', verdict(true, ['otwarto stronę', 'kliknięto kota'])]]);
  await z.sendMessage('Niech kot będzie rudy', { chat: 'artist' });
  assert.deepEqual(turns.map(t => t.role), ['artist', 'tester']); assert.match(turns[0]!.prompt, /directly, without the Planner[\s\S]*Niech kot będzie rudy[\s\S]*"hand_in"/); assert.match(turns[1]!.prompt, /asked for directly: "Niech kot będzie rudy"[\s\S]*Kot jest rudy\./);
  assert.deepEqual(types(z), ['private']); assert.deepEqual(types(z, 'artist'), ['user', 'handover', 'final']);
  const [, p, f] = z.entries.filter(w => w.chat === 'artist') as [Entry, HandoverEntry, FinalEntry]; assert.deepEqual(p.files, [{ file: 'style.css', how: 'modified' }]); assert.equal(p.to, 'tester'); assert.equal(typeof p.lasted, 'number');
  assert.equal(f.who, 'tester'); assert.equal(f.checked, true); assert.deepEqual(f.finished, ['otwarto stronę', 'kliknięto kota']); assert.deepEqual(f.remarks, ['Szalik to przykład']); assert.deepEqual(f.files, [{ file: 'style.css', how: 'modified' }]);
  assert.deepEqual(versions, [f.id]); assert.equal(z.state.currentVersion, f.id); assert.equal(z.state.phase, 'idle'); assert.equal(z.chat, null); assert.deepEqual(z.state.finished, ['planner', 'builder', 'artist', 'tester']);
  // The Planner learns about the change with the next message to the team, and only once.
  turns.length = 0; z.turn = async (role, prompt) => { turns.push({ role, prompt }); return {}; };
  await z.sendMessage('Dodaj stopkę'); assert.equal(turns[0]!.role, 'planner'); assert.match(turns[0]!.prompt, /asked Artist directly: "Niech kot będzie rudy"[\s\S]*Dodaj stopkę/); assert.equal(z.entries.at(-1)!.chat, undefined);
  await z.sendMessage('I jeszcze'); assert(!/directly/.test(turns[1]!.prompt));
  console.log('OK direct change by the Artist');
}
{ // Just a question: the agent answers and nobody checks anything.
  const { z, turns, versions } = make([['artist', { answer: 'Zielony i kremowy.' }]]);
  await z.sendMessage('Jakich kolorów użyto?', { chat: 'artist' });
  assert.equal(turns.length, 1); assert.deepEqual(types(z, 'artist'), ['user', 'message']); assert.equal((z.entries.at(-1) as AnyEntry).text, 'Zielony i kremowy.'); assert.equal(versions.length, 0); assert.equal(z.preface ?? null, null); assert.equal(z.state.phase, 'idle');
  // An agent that replied with plain text has answered too.
  const d = make([['builder', { text: 'Plik nazywa się index.html.' }]]); await d.z.sendMessage('Jak się nazywa plik?', { chat: 'builder' }); assert.equal(d.turns.length, 1); assert.equal((d.z.entries.at(-1) as AnyEntry).text, 'Plik nazywa się index.html.');
  // But text after changing files is not an answer: the work must be handed in.
  const t = make([['builder', { text: 'Zrobione.' }, ['index.html']], ['builder', hand_in('Dodano stopkę.')], ['tester', verdict(true, ['openedPage'])]]); await t.z.sendMessage('Dodaj stopkę', { chat: 'builder' });
  assert.match(t.turns[1]!.prompt, /haven't handed in/); assert.deepEqual(types(t.z, 'builder'), ['user', 'handover', 'final']);
  console.log('OK direct question');
}
{ // The Tester sends it back to whoever made the change, and then checks again.
  const { z, turns } = make([['artist', hand_in('Zmieniono tło.'), ['style.css']], ['tester', verdict(false, ['Tekst nieczytelny'])], ['artist', hand_in('Poprawiono kontrast.'), ['style.css', 'index.html']], ['tester', verdict(true, ['sprawdzono kontrast'])]]);
  await z.sendMessage('Ciemniejsze tło', { chat: 'artist' });
  assert.deepEqual(turns.map(t => t.role), ['artist', 'tester', 'artist', 'tester']); assert.match(turns[2]!.prompt, /sent the work back[\s\S]*Tekst nieczytelny/); assert.match(turns[3]!.prompt, /back after fixes/); assert(!/Original conditions/.test(turns[3]!.prompt));
  assert.deepEqual(types(z, 'artist'), ['user', 'handover', 'handover', 'handover', 'final']); const f = z.entries.at(-1) as FinalEntry; assert.equal(f.checked, true); assert.deepEqual(f.files!.map(p => p.file).sort(), ['index.html', 'style.css']);
  // After two failed fixes the result says plainly what does not work.
  const d = make([['artist', hand_in('A')], ['tester', verdict(false, ['u1'])], ['artist', hand_in('B')], ['tester', verdict(false, ['u2'])], ['artist', hand_in('C', ['przykład'])], ['tester', verdict(false, ['u3'])]]);
  await d.z.sendMessage('Zmień', { chat: 'artist' }); const k = d.z.entries.at(-1) as FinalEntry; assert.equal(k.t, 'final'); assert.equal(k.checked, false); assert.deepEqual(k.remarks, ['przykład', 'u3']); assert.match(d.z.preface!, /still sees problems: u3/);
  console.log('OK fixes after direct work');
}
{ // Directly to the Tester: it checks, and the builder repairs the faults.
  const { z, turns } = make([['tester', verdict(true, ['sprawdzono formularz'])]]);
  await z.sendMessage('Sprawdź formularz', { chat: 'tester' }); assert.match(turns[0]!.prompt, /"verdict"/); assert.deepEqual(types(z, 'tester'), ['user', 'message']); assert.equal((z.entries.at(-1) as AnyEntry).ok, true);
  const d = make([['tester', verdict(false, ['Przycisk nie działa'])], ['builder', hand_in('Naprawiono przycisk.'), ['index.html']], ['tester', verdict(true, ['kliknięto przycisk'])]]);
  await d.z.sendMessage('Sprawdź przycisk', { chat: 'tester' }); assert.deepEqual(d.turns.map(t => t.role), ['tester', 'builder', 'tester']); assert.deepEqual(types(d.z, 'tester'), ['user', 'handover', 'handover', 'final']);
  console.log('OK directly to the Tester');
}
{ // Without a Tester on the team the agent announces the result itself.
  const { z, versions } = make([['builder', hand_in('Dodano stopkę.'), ['index.html']]], ['builder']);
  await z.sendMessage('Dodaj stopkę', { chat: 'builder' }); const f = z.entries.at(-1) as FinalEntry; assert.equal(f.t, 'final'); assert.equal(f.who, 'builder'); assert.equal(f.checked, null); assert.equal(f.text, 'Dodano stopkę.'); assert.equal(versions.length, 1);
  console.log('OK direct work without the Tester');
}
{ // Messages written during work wait: those to the team first, then those to agents.
  let release!: () => void; const awaiting = new Promise<void>(r => { release = r; }), { z, turns } = make([]);
  z.turn = async (role, prompt, step) => { turns.push({ role, prompt, step }); if (turns.length === 1) { await awaiting; z.touched.set('a.css', 'created'); return hand_in('Pierwsza zmiana.'); } return role === 'tester' ? verdict(true, ['ok']) : role === 'planner' ? {} : hand_in('Druga zmiana.'); };
  const run = z.sendMessage('Pierwsza', { chat: 'artist' }); await new Promise(r => setTimeout(r, 20));
  z.sendMessage('Druga, do Budowniczego', { chat: 'builder' }); z.sendMessage('Trzecia, do zespołu');
  assert.equal(z.queue.length, 2); assert.deepEqual(z.entries.filter(w => w.t === 'info').map(w => [w.code, w.chat]), [['laterWho', 'builder'], ['later', undefined]]);
  release(); await run;
  assert.deepEqual(turns.map(t => t.role), ['artist', 'tester', 'planner', 'builder', 'tester']); assert.match(turns[2]!.prompt, /asked Artist directly: "Pierwsza"[\s\S]*Trzecia, do zespołu/);
  assert.deepEqual(z.entries.filter(w => w.t === 'private').map(w => [w.who, w.chat]), [['artist', undefined], ['builder', undefined]]); assert.equal(z.entries.filter(w => w.t === 'user' && !w.chat).length, 1); assert.deepEqual((z.entries.filter(w => w.chat === 'artist').at(1) as HandoverEntry).files, [{ file: 'a.css', how: 'created' }]);
  console.log('OK queue during direct work');
}
{ // Writing to the Planner or to an agent outside the team is writing to the team. Saving and loading keep the chats.
  const { z, turns } = make([['planner', {}], ['planner', {}]]);
  await z.sendMessage('Cześć', { chat: 'planner' }); await z.sendMessage('Hej', { chat: 'coder' }); assert.deepEqual(turns.map(t => t.role), ['planner', 'planner']); assert(z.entries.every(w => !w.chat));
  const a = make([['artist', hand_in('Gotowe.'), ['x.css']], ['tester', verdict(true, ['ok'])]]); await a.z.sendMessage('Zmień', { chat: 'artist' });
  const n = make([]).z.restore(JSON.parse(JSON.stringify(a.z.snapshot()))); assert.deepEqual(n.entries.map(w => [w.t, w.chat ?? null]), a.z.entries.map(w => [w.t, w.chat ?? null])); assert.match(n.preface!, /directly/); assert.match(n.history(), /User \(directly to Artist\): Zmień[\s\S]*Tester finished a direct request/);
  console.log('OK direct chats saved');
}
console.log('OK direct work with an agent');
