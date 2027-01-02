// A set of conversations for looking at the design: node test/showcase-data.ts <target root> <roots with finished conversations…>. Claude sessions are cleared.
import fs from 'node:fs'; import path from 'node:path'; import { readConversation } from '../src/legacy-format.ts';
const [target, ...origin] = process.argv.slice(2) as [string, ...string[]], r = path.join(target, 'rozmowy'), now = Date.now(); fs.mkdirSync(r, { recursive: true });
origin.forEach((k, i) => { for (const f of fs.readdirSync(path.join(k, 'rozmowy')).filter(f => f.endsWith('.json'))) {
  const id = f.replace('.json', ''), d = readConversation(JSON.parse(fs.readFileSync(path.join(k, 'rozmowy', f), 'utf8')))!, shift = now - i * 5.2e6 - 6e5 - d.entries.at(-1)!.time;
  d.sessions = {}; d.changedAt! += shift; d.entries.forEach(w => { w.time += shift; }); Object.values(d.state.agents).forEach((a, n) => { a.time ??= 41000 + n * 97000; });
  fs.writeFileSync(path.join(r, f), JSON.stringify(d)); if (fs.existsSync(path.join(k, 'projekty', id))) fs.cpSync(path.join(k, 'projekty', id), path.join(target, 'projekty', id), { recursive: true });
} });
