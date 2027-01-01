import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MINT } from '../src/brand.js';
import { COPY } from '../src/copy.js';
import { ROLES, colorOf, headOf } from '../src/looks.js';

/** Every leaf as [path, value]. Array positions count as keys, so different lengths show up too. */
const leaves = (value, path = '') => typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => leaves(v, `${path}.${k}`)) : [[path, value]];

test('both languages have the same keys', () => {
  assert.deepEqual(leaves(COPY.pl).map(([path]) => path), leaves(COPY.en).map(([path]) => path));
});

test('every text is a non-empty string', () => {
  for (const [lang, t] of Object.entries(COPY)) for (const [path, text] of leaves(t)) assert.ok(typeof text === 'string' && text.trim(), `${lang}${path}`);
});

test('nothing calls the app open source', () => {
  for (const [lang, t] of Object.entries(COPY)) for (const [path, text] of leaves(t)) assert.doesNotMatch(text, /open[\s-]?source/i, `${lang}${path}`);
});

test('each of the eleven roles has a name, a line, a color and a head', () => {
  assert.deepEqual(ROLES, ['planner', 'researcher', 'builder', 'coder', 'analyst', 'toolmaker', 'artist', 'soundDesigner', 'editor', 'translator', 'tester']);
  for (const role of ROLES) {
    assert.match(colorOf(role), /^#[0-9a-f]{6}$/);
    assert.ok(headOf(role));
    for (const t of Object.values(COPY)) assert.deepEqual(Object.keys(t.team.roles[role]), ['name', 'line']);
  }
  for (const t of Object.values(COPY)) assert.deepEqual(Object.keys(t.team.roles), ROLES);
});

test('there are eight questions and the headline is the approved one', () => {
  for (const t of Object.values(COPY)) assert.equal(t.faq.items.length, 8);
  assert.equal(COPY.en.hero.title, 'Write one sentence. The team does the rest.');
  assert.equal(COPY.pl.hero.title, 'Napisz jedno zdanie. Zespół zrobi resztę.');
});

test('mint is the color of the logo in the app', () => {
  assert.ok(fs.readFileSync(new URL('../../renderer/components/logo.jsx', import.meta.url), 'utf8').includes(`mint: '${MINT}'`));
});
