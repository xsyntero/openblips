// Projects, settings and backups saved by versions up to 0.7.1 (Polish field names and codes) open in today's app: node test/legacy-format.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { readConversation, readSettings, isOldSettings, readBackup, readHandover, readModels, readSkillInfo, FORMAT } from '../src/legacy-format.mjs';
import { Storage } from '../src/storage.mjs'; import { Team } from '../src/team.mjs'; import { Agents } from '../src/agents.mjs';

const old = {
  wersja: 1, zapisano: 2000, dopisek: null, zmieniono: 1900, nr: 9, jezyk: 'Polish', zestaw: 'inne', etapy: ['p-abc123', 'grafik', 'tester'], uwagi: [], sesje: { planista: 's1', grafik: 's2', 'p-abc123': 's3' },
  zadanie: { tytul: 'Strona', opis: 'Opis', gotowe_gdy: ['działa'], skrot: 'Skrót' }, zmienione: { 'nowy.html': 'nowy', 'pliki/opis.css': 'zmieniony' },
  krok: { rola: 'grafik', prompt: 'Praca od "grafik". Call "oddaj", then "oglos_wynik".', poprawki: 1, poprawka: 'sprawdz', start: 'p-abc123', bezposrednio: { kto: 'grafik', prosba: 'Kolor', oddane: { kto: 'grafik', tytul: 'T', wiadomosc: 'W', uwagi: [] } } },
  kolejka: ['blad', { czat: 'grafik', t: 'folder', skrot: 'kroki' }],
  stan: { faza: 'praca', nazwa: 'praca', wlasnaNazwa: true, tytul: 'x', sklad: ['planista', 'p-abc123', 'grafik', 'tester'], ma: 'grafik', zrobione: ['planista', 'p-abc123'], poprawka: true, podglad: 'pliki', wersje: ['w1', 'przed-5'], obecna: 'w1',
    agenci: { planista: { stan: 'skończył', teraz: ['oddalZadanie', 'p-abc123'], czas: 5 }, grafik: { stan: 'pracuje', teraz: ['zapisuje', 'grafik'], od: 1500, czas: 100 } }, zmiany: { '*': { model: 'opus', wysilek: 'high' }, 'p-abc123': { nazwa: 'Trener', opis: 'Plan', instrukcja: 'You are…', kolor: 'fiolet', glowa: 'kula', siec: true } },
    rutyny: [{ id: 'rabc123', tekst: 'strona', dni: [1, 5], godzina: '08:30', wlaczona: true, od: 7, ostatnio: 0 }] },
  wpisy: [
    { id: 'w1', t: 'ja', tekst: 'grafik', czas: 1, zdjecia: [{ plik: 'photos/a.webp', mini: 'data:' }], zalaczone: [{ plik: 'attachments/b.csv', rozmiar: 3 }], cel: 'h1' },
    { id: 'w2', t: 'pytania', kto: 'planista', pytania: [{ pytanie: 'Jaki?', odpowiedzi: ['zadanie', 'inne'] }], odp: ['zadanie'] },
    { id: 'w3', t: 'zespol', kto: 'planista', typ: 'inne', plan: ['gra'], etapy: [{ rola: 'p-abc123' }, { rola: 'grafik', opcja: true, wlaczona: false }], odp: ['p-abc123', 'grafik'] },
    { id: 'w4', t: 'zgoda', kto: 'grafik', czyn: 'Write', cel: 'x', stale: true, odp: 'zadanie' }, { id: 'w5', t: 'kroki', kto: 'grafik', lista: [['klika', 'grafik'], 'dawny tekst', ['odeslal', 'grafik']], teraz: ['zapisuje', 'plik.css'], trwa: true, czat: 'grafik' },
    { id: 'w6', t: 'przekazanie', od: 'planista', do: 'grafik', tytul: 'T', skrot: 'S', opis: 'O', punkty: ['nowy'], poprawka: false, trwalo: 9, ileKrokow: 2, pliki: [{ plik: 'a', jak: 'nowy' }] },
    { id: 'w7', t: 'final', kto: 'planista', tekst: 'Gotowe', zrobione: ['tester', 'grafik'], uwagi: [], nastepne: ['gra'], podglad: 'strona', miniatura: null, sprawdzone: true }, { id: 'w8', t: 'wersja', z: 55, przed: 'przed-5', byla: null, cofniete: true }, { id: 'w9', t: 'blad', kod: 'nieOddal', arg: 'grafik' },
  ],
};
const n = readConversation(old);
assert.equal(n.version, FORMAT); assert.equal(n.savedAt, 2000); assert.equal(n.teamType, 'other'); assert.deepEqual(n.stages, ['p-abc123', 'artist', 'tester']); assert.deepEqual(n.sessions, { planner: 's1', artist: 's2', 'p-abc123': 's3' });
assert.deepEqual(n.task, { title: 'Strona', description: 'Opis', done_when: ['działa'], summary: 'Skrót' }); assert.deepEqual(n.changedFiles, { 'nowy.html': 'created', 'pliki/opis.css': 'modified' }, 'file names stay, only the codes change');
assert.deepEqual(n.step, { role: 'artist', prompt: 'Praca od "grafik". Call "hand_in", then "announce_result".', fixRounds: 1, isFix: 'check', start: 'p-abc123', direct: { who: 'artist', request: 'Kolor', handedIn: { who: 'artist', title: 'T', message: 'W', remarks: [] } } });
assert.deepEqual(n.queue, ['blad', { chat: 'artist', t: 'folder', summary: 'kroki' }], 'words of the user stay as they were');
const s = n.state; assert.equal(s.phase, 'work'); assert.equal(s.name, 'praca', 'a project name that looks like a code stays'); assert.deepEqual(s.lineup, ['planner', 'p-abc123', 'artist', 'tester']); assert.equal(s.holder, 'artist'); assert.deepEqual(s.finished, ['planner', 'p-abc123']); assert.equal(s.preview, 'files');
assert.deepEqual(s.agents, { planner: { state: 'finished', now: ['handedTask', 'p-abc123'], time: 5 }, artist: { state: 'working', now: ['saves', 'grafik'], from: 1500, time: 100 } });
assert.deepEqual(s.changes, { '*': { model: 'opus', effort: 'high' }, 'p-abc123': { name: 'Trener', description: 'Plan', instructions: 'You are…', color: 'violet', head: 'ball', web: true } }); assert.deepEqual(s.routines, [{ id: 'rabc123', text: 'strona', days: [1, 5], time: '08:30', enabled: true, from: 7, lastRun: 0 }]);
const [user, questions, team, permission, steps, handover, final, version, error] = n.entries;
assert.deepEqual(user, { id: 'w1', t: 'user', text: 'grafik', time: 1, photos: [{ file: 'photos/a.webp', mini: 'data:' }], attached: [{ file: 'attachments/b.csv', size: 3 }], target: 'h1' }); assert.deepEqual(questions.questions, [{ question: 'Jaki?', answers: ['zadanie', 'inne'] }]); assert.deepEqual(questions.answer, ['zadanie']);
assert.equal(team.type, 'other'); assert.deepEqual(team.plan, ['gra']); assert.deepEqual(team.stages, [{ role: 'p-abc123' }, { role: 'artist', option: true, enabled: false }]); assert.deepEqual(team.answer, ['p-abc123', 'artist']); assert.deepEqual([permission.action, permission.lasting, permission.answer], ['Write', true, 'task']);
assert.deepEqual(steps.list, [['clicks', 'grafik'], 'dawny tekst', ['sentBack', 'artist']]); assert.deepEqual([steps.now, steps.running, steps.chat], [['saves', 'plik.css'], true, 'artist']);
assert.deepEqual(handover, { id: 'w6', t: 'handover', from: 'planner', to: 'artist', title: 'T', summary: 'S', description: 'O', points: ['nowy'], isFix: false, lasted: 9, stepCount: 2, files: [{ file: 'a', how: 'created' }] });
assert.deepEqual(final.finished, ['tester', 'grafik'], 'a list of results is text, not agents'); assert.equal(final.preview, 'page'); assert.deepEqual(version, { id: 'w8', t: 'version', versionDate: 55, before: 'przed-5', currentBefore: null, reverted: true }); assert.deepEqual(error, { id: 'w9', t: 'error', code: 'didNotHandIn', arg: 'artist' });
assert.equal(readConversation({ wersja: 9 }), null); assert.equal(readConversation(null), null); assert.equal(readConversation(n), n); console.log('OK conversation');

// The engine goes on from the old file, and the original stays next to it.
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-')), file = path.join(b, 'kot.json'), copy = path.join(b, 'old-format', 'kot.json'), text = JSON.stringify(old); fs.writeFileSync(file, text);
const m = new Storage(b), [d] = m.load(); assert.equal(d.id, 'kot'); assert.equal(fs.readFileSync(copy, 'utf8'), text); assert.equal(fs.readFileSync(file, 'utf8'), text, 'reading alone changes nothing');
const t = new Team({ folder: b, claude: () => null, browser: {}, send() {} }).restore(d); assert.equal(t.state.phase, 'stop'); assert.equal(t.state.agents.artist.state, 'stopped'); assert.equal(t.state.agents.artist.time, 600, 'time worked before the app was closed');
m.save('kot', () => t.snapshot()); m.flush(); assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).version, FORMAT); assert.equal(new Storage(b).load()[0].state.name, 'praca'); assert.equal(fs.readFileSync(copy, 'utf8'), text, 'the copy is never overwritten'); console.log('OK old project in the engine');

const u = { jezyk: 'pl', wyglad: 'ciemny', rozmiar: 1.15, dostep: 'pytaj', pytania: 'malo', oMnie: 'jasny', tryb: 'dokladny', modelZespolu: null, limit: { kiedy: 1, godziny: { ile: .5, odnowa: 2 }, tydzien: null }, agenci: { grafik: { nazwa: 'Pola', kolor: 'koral', glowa: 'domek' }, 'w-abc': { nazwa: 'Redaktor', opis: 'Poprawia', zawsze: true } }, pamiec: { planista: [{ id: 'nabcd12', tekst: 'Krótko', skad: 'Kot', czas: 3 }] } };
const settings = { language: 'pl', look: 'dark', size: 1.15, access: 'ask', questions: 'fewQuestions', aboutMe: 'jasny', mode: 'thorough', teamModel: null, limit: { when: 1, fiveHours: { count: .5, resetsAt: 2 }, week: null }, agents: { artist: { name: 'Pola', color: 'coral', head: 'house' }, 'w-abc': { name: 'Redaktor', description: 'Poprawia', always: true } }, memory: { planner: [{ id: 'nabcd12', text: 'Krótko', origin: 'Kot', time: 3 }] } };
assert(isOldSettings(u)); assert(!isOldSettings(settings)); assert.deepEqual(readSettings(u), settings); assert.equal(readSettings(settings), settings); const a = new Agents(structuredClone(settings)); assert.equal(a.roles().artist.name, 'Pola'); assert.equal(a.roles()['w-abc'].name, 'Redaktor'); assert.equal(a.roles().planner.notes.length, 1); console.log('OK settings');

const { agents, mode, teamModel, memory, ...choices } = settings, { agenci, tryb, modelZespolu, pamiec, ...wybory } = u;
assert.deepEqual(readBackup({ openblips: 1, wersja: '0.7.1', kiedy: 'x', ustawienia: wybory, zespol: { agenci, tryb, modelZespolu, pamiec }, skille: [{ id: 'm-abcd', pliki: { 'SKILL.md': 'YQ==', 'opis/nazwa.md': 'Yg==' } }] }), { openblips: FORMAT, version: '0.7.1', when: 'x', settings: choices, team: { agents, mode, teamModel, memory }, skills: [{ id: 'm-abcd', files: { 'SKILL.md': 'YQ==', 'opis/nazwa.md': 'Yg==' } }] });
const bytes = new Uint8Array([1, 2]), handed = readHandover({ z: '0.7.1', na: '0.8.0', miejsce: { x: 1, y: 2, width: 3, height: 4 }, maks: false, pelny: false, aktywny: 'kot', szkice: [{ id: null, tekst: 'blad', zdjecia: [{ nazwa: 'a.png', dane: bytes, szer: 1, wys: 2, mini: 'data:' }] }], kiedy: 5 });
assert.deepEqual(handed, { fromVersion: '0.7.1', toVersion: '0.8.0', bounds: { x: 1, y: 2, width: 3, height: 4 }, maximized: false, full: false, active: 'kot', drafts: [{ id: null, text: 'blad', photos: [{ name: 'a.png', data: bytes, width: 1, height: 2, mini: 'data:' }] }], when: 5 }); assert.deepEqual(readModels({ kiedy: 1, odp: [] }), { when: 1, answer: [] }); assert.deepEqual(readSkillInfo({ folder: 'x', dodano: 4 }), { folder: 'x', addedAt: 4 });
console.log('OK backup, update, models and skills');
