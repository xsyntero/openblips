import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COPY } from '../src/copy.js';
import { colorOf } from '../src/looks.js';
import { CHECKS, CODE_LINES, PLAN, PROMPT, STEPS } from '../src/run.js';

const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8');
const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];
/** The saved conversation as plain text: every string in it, without the JSON escapes. */
const SAVED = texts(JSON.parse(read('snail-mail-source.json'))).join('\n');
const words = s => s.toLowerCase().match(/[a-z0-9']+/g);

test('the run has five steps with the right agents, lights and sheets', () => {
  assert.deepEqual(STEPS.map(s => s.role), ['planner', 'coder', 'artist', 'tester', null]);
  assert.deepEqual(STEPS.map(s => s.sheet), ['plan', 'code', 'game', 'checks', 'checks']);
  for (const { role, light } of STEPS) assert.equal(light, role ? colorOf(role) : '#d8d3e0');
});

test('everything said on screen was really said', () => {
  for (const text of [...STEPS.map(s => s.quote.source), ...PLAN.en, ...CHECKS.en, PROMPT.en]) assert.ok(SAVED.includes(text), text);
  assert.deepEqual([PLAN.en, PLAN.pl, CHECKS.en, CHECKS.pl].map(list => list.length), [4, 4, 3, 3]);
});

test('the quotes are the source with words left out, never added', () => {
  for (const { quote } of STEPS) {
    const source = words(quote.source);
    let at = 0;
    for (const word of words(quote.en)) { at = source.indexOf(word, at) + 1; assert.ok(at > 0, `"${word}" in: ${quote.en}`); }
  }
});

test('the notes about the game come from the saved conversation', () => {
  for (const note of COPY.en.play.notes) assert.ok(SAVED.includes(note.replaceAll('’', "'")), note);
});

test('the code on screen is the real code of the game, in one piece', () => {
  assert.equal(CODE_LINES.length, 14);
  assert.match(CODE_LINES[0], /const SPEED/);
  assert.ok(read('../public/made/snail-mail/game.js').replaceAll('\r\n', '\n').includes(CODE_LINES.join('\n')));
});

test('the saved conversation has no private data', () => {
  assert.equal(JSON.parse(read('snail-mail-source.json')).wpisy.length, 14);
  for (const trace of ['Users', 'AppData', '@', ':\\']) assert.ok(!SAVED.includes(trace), trace);
});
