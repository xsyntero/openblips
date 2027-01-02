// Searching and pinning projects, without a window: node test/search.ts
import assert from 'node:assert/strict'; import { simplify, fragment } from '../src/search.ts'; import { forSidebar, inOrder } from '../renderer/order.ts'; import type { AnyEntry } from '../src/shared/conversation.ts'; import type { ProjectRow } from '../src/shared/ipc.ts';
assert.equal(simplify('ŻÓŁĆ Łoś İ'), simplify('zolc los i').slice(0, 9) + simplify('İ')); assert.equal(simplify('Zażółć 🎉 ok').length, 'Zażółć 🎉 ok'.length);
const w = [{ t: 'user', text: 'Zrób stronę o żółwiach' }, { t: 'steps', text: 'żółw w krokach' }, { t: 'message', text: `${'słowo '.repeat(20)}i tutaj jest ŻÓŁW, a potem\n\njeszcze ${'dalej '.repeat(30)}` }] as AnyEntry[];
const f = fragment(w, 'zolw')!; assert.match(f, /^….*ŻÓŁW.*…$/); assert(!f.includes('\n')); assert(f.length < 120); assert.equal(fragment(w.slice(0, 2), 'żółwiach'), 'Zrób stronę o żółwiach'); assert.equal(fragment(w, 'krokach'), null); assert.equal(fragment(w, 'z'), null); assert.equal(fragment(w, '(.*'), null);
const p = { a: { id: 'a', changedAt: 3 }, b: { id: 'b', changedAt: 1, pinned: true }, c: { id: 'c', changedAt: 2, pinned: true } } as Record<string, Partial<ProjectRow>> as Record<string, ProjectRow>; assert.deepEqual(forSidebar(p).map(x => x.id), ['c', 'b', 'a']); assert.deepEqual(inOrder(p).map(x => x.id), ['a', 'c', 'b']);
console.log('OK search');
