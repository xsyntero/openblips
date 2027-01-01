import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n').split('\n');

test('the blips move exactly as in the app', () => {
  const app = read('../../renderer/styles.css'), site = read('../src/blip.css').filter(line => line && !line.startsWith('/* Blips, word'));
  const from = app.findIndex(line => line.startsWith('.blip{')), to = app.findLastIndex(line => line.startsWith('@keyframes blip-'));
  assert.deepEqual(site, app.slice(from, to + 1));
});
