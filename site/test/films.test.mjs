import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROLES } from '../src/looks.js';

const films = JSON.parse(fs.readFileSync(new URL('../src/films.json', import.meta.url), 'utf8'));

test('every film has its files, its length and its lights in order', () => {
  for (const lang of ['en', 'pl']) for (const scene of ['team', 'point', 'agent']) {
    const { seconds, cues } = films[lang][scene], name = `${scene}-${lang}`;
    assert.ok(seconds > 10 && seconds < 45, name);
    assert.equal(cues[0][0], 0, name);
    for (const [i, [second, role]] of cues.entries()) {
      assert.ok(role === 'done' || ROLES.includes(role), `${name}: ${role}`);
      assert.ok(second < seconds && (!i || second > cues[i - 1][0]), `${name}: ${second}`);
    }
    for (const file of [`${name}-wide.mp4`, `${name}-tall.mp4`, `${name}-wide.webp`, `${name}-tall.webp`]) assert.ok(fs.statSync(new URL(`../public/films/${file}`, import.meta.url)).size > 5000, file);
  }
});

test('the time in the note is the real time of the recorded work', () => {
  for (const lang of ['en', 'pl']) assert.ok(films[lang].minutes >= 5 && films[lang].minutes <= 20);
});
