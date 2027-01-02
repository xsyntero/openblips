// Sample conversations for the list test: node test/project-list-data.ts <root> [how many projects, 14 when left out]
import fs from 'node:fs'; import path from 'node:path';
const r = path.join(process.argv[2]!, 'rozmowy'); fs.mkdirSync(r, { recursive: true });
const names = ['Pierwszy', 'Drugi projekt', 'Bardzo długa nazwa projektu, która na pewno się nie zmieści w wąskiej kolumnie', ...Array.from({ length: Number(process.argv[3] ?? 14) - 3 }, (_, i) => `Projekt ${i + 4}`)], phases = ['idle', 'work', 'limit', 'error', 'stop'];
names.forEach((name, i) => {
  fs.mkdirSync(path.join(process.argv[2]!, 'projekty', `p${i}`), { recursive: true });
  const f = phases[i % 5], game = i % 2, lineup = game ? ['planner', 'coder', 'artist', 'tester'] : ['planner', 'builder', 'tester'], changedAt = Date.now() - Math.min(i * i, 196 + i) * 9e6;
  fs.writeFileSync(path.join(r, `p${i}.json`), JSON.stringify({ version: 2, changedAt, nr: 30, sessions: {}, queue: [], teamType: game ? 'game' : 'page', stages: lineup.slice(1), step: f === 'idle' ? null : { role: 'planner', prompt: 'x' }, state: { phase: f, name, title: name, lineup, agents: Object.fromEntries(lineup.map(k => [k, { state: 'waiting', now: 'Oddał pracę i czeka na wynik od następnej osoby w zespole' }])), holder: null, finished: [], preview: 'Zobacz' }, entries: Array.from({ length: i % 14 + 5 }, (_, n) => ({ id: `w${n + 1}`, time: changedAt, ...(n % 2 ? { t: 'message', who: 'planner', text: `${name}: odpowiedź ${n} `.repeat(6) } : { t: 'user', text: `Prośba ${n}` }) })) }));
});
fs.writeFileSync(path.join(r, 'zepsuty.json'), '{"wersja":1,');
