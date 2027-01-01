// Subscription limit and signing out: node test/limit.mjs [real claude.exe]. The limit is faked, the signing out is real: run with USERPROFILE set to an empty folder.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Team } from '../src/team.mjs';
const HERE = import.meta.dirname, mode = path.join(HERE, '..', '_tmp-mode.txt'), folder = fs.mkdtempSync(path.join(os.tmpdir(), 'team-limit-')); let which = path.join(HERE, 'fake-claude.mjs');
const newTeam = () => new Team({ folder, claude: () => which, browser: { tools: () => [], close() {} }, send() {} }), types = z => z.entries.map(w => w.t).join(), set = t => fs.writeFileSync(mode, t);
set('limit'); let z = newTeam(); await z.sendMessage('page');
assert.equal(z.state.phase, 'limit'); assert.equal(types(z), 'user,limit'); assert.equal(z.entries[1].when, 1893456000); console.log('OK limit: its own entry with the time, without the raw text');
const snapshot = structuredClone(z.snapshot()), y = newTeam().restore(snapshot); assert.equal(y.state.phase, 'limit'); set('well'); await y.resume(); assert.equal(y.state.phase, 'idle'); assert.equal(types(y), 'user,limit,message'); console.log('OK resumed after the limit and after reopening the app');
set('limit-without-date'); z = newTeam(); await z.sendMessage('page'); assert.equal(z.state.phase, 'limit'); assert.equal(z.entries[1].when, 0); console.log('OK limit without a time');
set('warning'); z = newTeam(); await z.sendMessage('page'); assert.equal(z.state.phase, 'idle'); assert.equal(types(z), 'user,message'); console.log('OK a limit warning does not stop the work');
set('overloaded'); z = newTeam(); await z.sendMessage('page'); assert.equal(z.state.phase, 'error'); assert.equal(types(z), 'user,error'); console.log('OK overload:', z.entries[1].text);
set('key'); z = newTeam(); await z.sendMessage('page'); await z.sendMessage('more'); assert.equal(types(z), 'user,info,message,user,message'); console.log('OK API key warning, only once');
if (process.argv[2]) { which = process.argv[2]; const log = []; assert.ok(!fs.existsSync(path.join(os.homedir(), '.claude')), 'Set USERPROFILE to an empty folder'); z = newTeam(); z.log = (...t) => log.push(t.join(' ')); await z.sendMessage('page'); console.log('signed out:', z.state.phase, types(z), JSON.stringify(z.entries.at(-1)), '\n', log.join('\n ')); assert.equal(z.entries.at(-1).signIn, true); console.log('OK signed out'); }
