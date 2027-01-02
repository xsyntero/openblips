// All tests that need neither a window nor Claude, several at a time: npm test. One or more by name: node test/all.ts storage agents
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const TESTS = ['agents', 'any-project', 'archive', 'attachments', 'closing-order', 'day-line', 'dictation', 'direct-chat', 'features-engine', 'folder', 'github-skill', 'legacy-format', 'limit', 'limit-ring', 'load', 'models', 'no-shortcuts', 'notes', 'other-project', 'paths', 'routines', 'search', 'skills', 'storage', 'team-presets', 'toolbox', 'update-click', 'update-schedule', 'versions', 'work-settings', 'zip'];
const chosen = process.argv.slice(2), waiting = chosen.length ? [...chosen] : [...TESTS], failed: string[] = [], started = Date.now(), total = waiting.length;
function run(name: string) {
  const folder = name === 'toolbox' ? fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-')) : null;     // this one writes into the folder it gets
  return new Promise<void>(done => {
    const p = spawn(process.execPath, [path.join(import.meta.dirname, `${name}.ts`), ...(folder ? [folder] : [])], { cwd: path.join(import.meta.dirname, '..'), timeout: 120_000 }); let said = '';
    for (const stream of [p.stdout, p.stderr]) stream.on('data', d => { said += d; });
    p.on('close', code => { if (folder) fs.rmSync(folder, { recursive: true, force: true }); if (code === 0) console.log('OK', name); else { failed.push(name); console.log(`FAILED ${name} (${code ?? 'too long'})\n${said}`); } done(); });
  });
}
await Promise.all(Array.from({ length: Math.min(6, os.availableParallelism()) }, async () => { for (let n = waiting.shift(); n; n = waiting.shift()) await run(n); }));
console.log(`${total - failed.length} of ${total} passed in ${((Date.now() - started) / 1000).toFixed(1)} s`); if (failed.length) { console.log('Failed:', failed.join(', ')); process.exitCode = 1; }
