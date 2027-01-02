// Dictation without a window and without the real model: downloading, cutting long recordings and the life of the process. Run: node test/dictation.ts
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { createHash, randomBytes } from 'node:crypto'; import { EventEmitter } from 'node:events';
import { Dictation, MODEL, RATE, MAX_SECONDS, split, tidy } from '../src/dictation.ts'; import { LANGUAGES } from '../src/i18n.ts';
import type { AddressInfo } from 'node:net'; import type { WorkerProcess } from '../src/dictation.ts'; import type { SpeechState } from '../src/shared/ipc.ts';
type Options = ConstructorParameters<typeof Dictation>[0]; type Sound = Parameters<WorkerProcess['postMessage']>[0];
/** A pretend process with the library. `got`: what it was asked to recognize. */
type Fake = EventEmitter & WorkerProcess & { folder: string; got: Sound[]; dead?: boolean };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dictation-')), sleep = (ms: number) => new Promise(r => setTimeout(r, ms)), until = async (f: () => unknown, ms = 3000) => { const k = Date.now() + ms; while (!f()) { if (Date.now() > k) throw Error(`waited too long: ${f}`); await sleep(5); } };

// The real list of files: a fixed revision, checksums and the size shown to the user.
assert.match(MODEL.address, /^https:\/\/huggingface\.co\/[^/]+\/[^/]+\/resolve\/[0-9a-f]{40}\/$/); for (const f of MODEL.files) assert.match(f.sha256, /^[0-9a-f]{64}$/); assert.equal(Math.round(MODEL.files.reduce((n, f) => n + f.size, 0) / 1e6), 672);

/* ── downloading, from a server on this computer ── */
const data: Record<string, Buffer> = { 'big.onnx': randomBytes(900_000), 'tokens.txt': Buffer.from('a 1\nb 2\n') }, sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
let requests: [name: string, from: number][] = [], mode = 'ok'; const server = http.createServer((q, a): void | boolean | object => {
  const name = q.url!.slice(1), b = data[name]!, from = Number(/bytes=(\d+)-/.exec(q.headers.range ?? '')?.[1] ?? 0); requests.push([name, from]);
  if (mode === '500') { a.writeHead(500); return a.end('no'); } const part = b.subarray(mode === 'noRange' ? 0 : from);
  a.writeHead(from && mode !== 'noRange' ? 206 : 200, { 'content-length': part.length });
  if (mode === 'breaks' && name === 'big.onnx') { a.write(part.subarray(0, 300_000)); return setTimeout(() => a.destroy(), 60); }
  if (mode === 'stuck' && name === 'big.onnx') return a.write(part.subarray(0, 300_000));
  if (mode === 'damaged') return a.end(Buffer.alloc(part.length)); a.end(part);
}); await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const model = { folder: 'try', address: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, files: Object.entries(data).map(([name, b]) => ({ name, size: b.length, sha256: sha(b) })) }, total = model.files.reduce((n, f) => n + f.size, 0);
let count = 0; const make = (o?: Partial<Options>) => { const told: SpeechState[] = [], d = new Dictation({ root: path.join(tmp, `r${++count}`), fetch, model, tell: x => told.push(x), log() {}, fork() { throw Error('not now'); }, ...o }); return { d, told, file: (n: string) => path.join(d.folder, n) }; };

{ const { d, told, file } = make(); assert.deepEqual(d.state(), { state: 'missing', done: 0, total });
  const [a, b] = await Promise.all([d.download(), d.download()]); assert.equal(a, 'ready'); assert.equal(b, 'ready'); assert.equal(requests.length, 2, 'two clicks download once');
  for (const [n, x] of Object.entries(data)) assert(fs.readFileSync(file(n)).equals(x)); assert(!fs.readdirSync(d.folder).some(f => f.endsWith('.part'))); assert.equal(d.state().state, 'ready'); assert.equal(told.at(-1)!.state, 'ready'); assert(told.some(t => t.state === 'downloading'));
  await d.remove(); assert.equal(d.state().state, 'missing'); assert(!fs.existsSync(d.folder)); assert.equal(told.at(-1)!.state, 'missing'); }
{ const { d } = make(); mode = 'breaks'; assert.equal(await d.download(), 'offline'); const had = d.state(); assert.equal(had.state, 'missing'); assert(had.done >= 200_000, 'the downloaded part stays');
  mode = 'ok'; requests = []; assert.equal(await d.download(), 'ready'); assert.deepEqual(requests[0], ['big.onnx', had.done], 'the rest is downloaded, not everything'); }
{ const { d } = make(); mode = 'breaks'; await d.download(); mode = 'noRange'; assert.equal(await d.download(), 'ready', 'a server that always starts from the beginning'); }
{ const { d, file } = make(); mode = 'damaged'; assert.equal(await d.download(), 'damaged'); assert.equal(d.state().state, 'missing'); assert(!fs.existsSync(file('big.onnx'))); assert.equal(d.state().done, 0, 'a damaged file is not continued'); mode = 'ok'; assert.equal(await d.download(), 'ready'); }
{ const { d, told } = make(); mode = 'stuck'; const p = d.download(); await until(() => d.state().done >= 300_000); assert.equal(told.at(-1)!.state, 'downloading'); d.cancel(); assert.equal(await p, 'stopped'); assert.equal(told.at(-1)!.state, 'missing'); mode = 'ok'; assert.equal(await d.download(), 'ready'); }
{ const { d } = make({ silence: 100 }); mode = 'stuck'; assert.equal(await d.download(), 'offline', 'a connection that went silent'); mode = '500'; assert.equal(await d.download(), 'offline'); mode = 'ok'; }
{ const { d } = make({ space: async () => 1000 }); requests = []; assert.equal(await d.download(), 'noSpace'); assert.equal(requests.length, 0); }
{ const { d, file } = make(); await d.download(); fs.truncateSync(file('big.onnx'), 10); assert.equal(d.state().state, 'missing', 'a cut file is not a ready model'); requests = []; assert.equal(await d.download(), 'ready'); assert.deepEqual(requests, [['big.onnx', 0]]); }
console.log('OK downloading');

/* ── cutting ── */
const sound = (list: [seconds: number, loudness: number][]) => { const o = new Float32Array(Math.round(list.reduce((n, [s]) => n + s, 0) * RATE)); let p = 0; for (const [s, v] of list) { const n = Math.round(s * RATE); for (let i = 0; i < n; i++) o[p + i] = Math.sin(i / 5) * v; p += n; } return o; }, seconds = (l: Float32Array[]) => l.map(x => +(x.length / RATE).toFixed(1));
assert.deepEqual(seconds(split(sound([[27, .3]]))), [27]); assert.equal(split(new Float32Array(0)).length, 1);
assert.deepEqual(seconds(split(sound([[14, .3], [.2, .001], [6, .3], [1, .004], [15, .3]]))), [20.7, 15.5], 'the longest pause, not the quietest one');
const constant = split(sound([[100, .3]])); assert.equal(constant.reduce((n, x) => n + x.length, 0), 100 * RATE, 'nothing is lost'); assert(constant.every(x => x.length <= 28 * RATE)); assert(constant.every(x => x.length > 0));
assert.equal(split(new Float32Array(70 * RATE)).reduce((n, x) => n + x.length, 0), 70 * RATE);
console.log('OK cutting');

/* ── dashes ── */
for (const [heard, written] of [
  ['stronę z menu- godzinami otwarcia', 'stronę z menu godzinami otwarcia'], ['kolor na ciemno-zielony i Jasno-niebieski', 'kolor na ciemnozielony i Jasnoniebieski'],
  ['- Dodaj mapę - taką dużą -', 'Dodaj mapę taką dużą'], ['menu,- godziny', 'menu, godziny'], ['Tak. - Nie', 'Tak. Nie'], ['mapa -, a potem', 'mapa, a potem'], ['to jest -- no – gra—taka', 'to jest no gra taka'], ['dodaj - .mp4', 'dodaj .mp4'], ['-', ''], ['', ''],
  ...['biało-czerwony e-mail przez Wi-Fi', 'a to-do list with drag-and-drop', 'GPT-5 i COVID-19', 'od 10-12 albo 10 - 12', '2020–2024', 'jest -5 stopni', '-5 stopni', 'plik .mp4, potem reszta.'].map(x => [x, x]),
] as [string, string][]) assert.equal(tidy(heard), written);
console.log('OK dashes');

/* ── the process ── */
const ready = async (o: Partial<Options> & { answer?: (w: Fake, m: Sound) => void; start?: false | ((w: Fake) => void) }) => { const all: Fake[] = [], x = make({ fork: folder => { const w = new EventEmitter() as Fake; Object.assign(w, { folder, got: [], kill() { if (!w.dead) { w.dead = true; setTimeout(() => w.emit('exit', 0), 5); } }, postMessage(m: Sound) { w.got.push(m); setTimeout(() => !w.dead && (o.answer ?? (() => w.emit('message', { id: m.id, text: `część ${w.got.length} ` })))(w, m), 5); } }); all.push(w); if (o.start !== false) setTimeout(() => o.start ? o.start(w) : w.emit('message', { ready: true }), 10); return w; }, ...o }); await x.d.download(); return { ...x, all }; };
const speech = (s: number) => sound([[s, .3]]);
{ const { d, all } = await ready({ idle: 80 }); d.warmUp(); d.warmUp(); assert.equal(all.length, 1); assert.deepEqual(await d.recognize(speech(2)), { text: 'część 1' }); assert.equal(all.length, 1); assert.equal(all[0]!.folder, d.folder);
  assert.deepEqual(await d.recognize(speech(60)), { text: 'część 2 część 3 część 4' }); await until(() => all[0]!.dead); await sleep(20); assert.deepEqual(await d.recognize(speech(1)), { text: 'część 1' }, 'after a break the process starts again'); assert.equal(all.length, 2); d.close(); assert(all[1]!.dead); }
{ const { d, all } = await ready({}); const r = await Promise.all([d.recognize(speech(1)), d.recognize(speech(1))]); assert.deepEqual(r.map(x => x.text), ['część 1', 'część 2']); assert.equal(all.length, 1); d.close(); }
{ const { d } = await ready({ answer: (w, m) => w.emit('message', { id: m.id, text: ' - menu- ' }) }); assert.deepEqual(await d.recognize(speech(60)), { text: 'menu menu menu' }, 'also where the parts meet'); d.close(); }
{ const { d, all } = await ready({ answer: w => { w.dead = true; w.emit('exit', 5); } }); assert.deepEqual(await d.recognize(speech(1)), { error: 'error' }, 'a crash does not hang the window'); assert.deepEqual(await d.recognize(speech(1)), { error: 'error' }); assert.equal(all.length, 2); }
{ const { d, all } = await ready({ start: w => w.emit('message', { fatal: 'bad model' }) }); d.warmUp(); assert.deepEqual(await d.recognize(speech(1)), { error: 'error' }); await until(() => all[0]!.dead); }
{ const { d, all } = await ready({ start: false, answerWithin: 60 }); assert.deepEqual(await d.recognize(speech(1)), { error: 'error' }, 'a process that never answers'); assert(all[0]!.dead); }
{ const { d, all } = await ready({ answer: (w, m) => w.emit('message', { id: m.id, error: 'x' }) }); assert.deepEqual(await d.recognize(speech(1)), { error: 'error' }); d.close(); assert.equal(all.length, 1); }
{ const { d, all } = await ready({}); await d.recognize(speech(1)); await d.remove(); assert(all[0]!.dead, 'the process lets go of the files first'); assert.equal(d.state().state, 'missing'); assert.deepEqual(await d.recognize(speech(1)), { error: 'missing' }); d.warmUp(); assert.equal(all.length, 1); }
{ const { d, all } = await ready({}); for (const bad of [null, 'x', [1, 2], new Float32Array((MAX_SECONDS + 10) * RATE)]) assert.deepEqual(await d.recognize(bad as Float32Array), { error: 'error' }); assert.deepEqual(await d.recognize(new Float32Array(100)), { text: '' }, 'a click, not speech'); assert.equal(all.length, 0); }
console.log('OK process');

for (const L of Object.values(LANGUAGES)) { const t = L.dictation; for (const k of ['offline', 'noSpace', 'damaged', 'error', 'missing', 'noMicrophone', 'blocked', 'busy', 'nothing'] as const) assert(t.problems[k]?.length > 10, k); }
assert.deepEqual(Object.keys(LANGUAGES.pl.dictation), Object.keys(LANGUAGES.en.dictation)); console.log('OK texts');
server.closeAllConnections(); server.close(); fs.rmSync(tmp, { recursive: true }); console.log('END OK');
