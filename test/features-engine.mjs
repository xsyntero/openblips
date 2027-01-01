// What agents get with photos, picking and going back. Without Claude: only the running of a step is replaced.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Team } from '../src/team.mjs';
const make = () => { const steps = [], z = new Team({ folder: fs.mkdtempSync(path.join(os.tmpdir(), 'engine-')), claude: () => 'x', browser: {}, send: () => {} }); z.run = k => { steps.push(k); return z.end = Promise.resolve(); }; return [z, steps]; };
{ const [z, k] = make(); z.sendMessage('', { photos: [{ file: 'photos/kot.webp', width: 800, height: 600, mini: 'data:x' }] }); assert.match(k[0].prompt, /photos\/kot\.webp \(800×600\)/); assert.deepEqual(z.entries[0].photos, [{ file: 'photos/kot.webp', mini: 'data:x' }]); assert(!JSON.stringify(k[0]).includes('data:x')); }
{ const [z, k] = make(); z.sendMessage('Większy', { target: { name: 'Start', description: '<button>, text: "Start"' } }); assert.match(k[0].prompt, /pointed at a place[\s\S]*<button>/); assert.equal(z.entries[0].target, 'Start'); }
{ const [z, k] = make(); z.teamType = 'page'; z.stages = ['builder', 'tester']; z.sessions = { planner: 'a', builder: 'b', tester: 'c' }; z.show({ currentVersion: 'w9' });
  z.afterReturn({ version: 'w3', versionDate: 1, before: 'przed-1', versions: ['w3', 'w9', 'przed-1'] }); assert.deepEqual(z.sessions, { planner: 'a' }); assert.equal(z.state.currentVersion, 'w3'); assert.equal(z.state.phase, 'idle');
  const snapshot = JSON.parse(JSON.stringify(z.snapshot())), [n, kn] = make(); n.restore(snapshot); n.sendMessage('Zmień kolor'); assert.match(kn[0].prompt, /earlier version/); n.sendMessage('I jeszcze'); assert(!/earlier version/.test(kn.at(-1)?.prompt.split('I jeszcze')[0] ?? '') || kn.length === 1); console.log('OK follow-up after reopening');
  z.afterReturn({ version: 'przed-1', versionDate: 2, before: 'przed-2', versions: [] }); assert.equal(z.state.currentVersion, 'w9'); assert.equal(z.entries.at(-1).reverted, true); z.sendMessage('ok'); assert.match(k[0].prompt, /earlier version/); }
console.log('OK features engine');
