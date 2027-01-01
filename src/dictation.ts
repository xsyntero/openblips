// Speech to text on the user's computer. The window records, this file downloads the model once and gives the sound to a separate process, where the library works.
// The recording stays in memory: it never goes to the disk, the log or the internet.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { WorkerAnswer } from './dictation-worker.ts';
import type { Failure, Log } from './shared/common.ts';
import type { Recognized, SpeechDownload, SpeechState } from './shared/ipc.ts';

interface ModelFile { name: string; size: number; sha256: string }
interface SpeechModel { folder: string; address: string; files: ModelFile[] }
/** The process with the library: Electron's utilityProcess, or a pretend one in tests. */
export interface WorkerProcess { postMessage(m: { id: number; samples: Float32Array }): void; kill(): unknown; on(event: 'message', f: (m: WorkerAnswer) => void): unknown; on(event: 'exit', f: (code: number) => void): unknown }
/** Downloads from the internet: Electron's `net.fetch`, or a pretend one in tests. */
type Download = (url: string, options: { headers: Record<string, string>; signal: AbortSignal }) => Promise<Response>;
/** A running process, the questions it has not answered yet, and how to end it. `gone`: it has let go of the files. */
interface Worker {
  process: WorkerProcess; answers: Map<number, { ok: (text: string | undefined) => void; fail: (e: Error) => void }>;
  ready: Promise<void>; ok: () => void; fail: (e: Error) => void; gone: Promise<void>; left: () => void; failed?: string; end: (why?: string) => Promise<void>;
}
interface Options { root: string; fork: (folder: string) => WorkerProcess; fetch: Download; tell?: (s: SpeechState) => void; log?: Log; model?: SpeechModel; idle?: number; silence?: number; answerWithin?: number; space?: (folder: string) => Promise<number> }

/** Parakeet TDT 0.6b v3 by NVIDIA (CC BY 4.0), converted by the sherpa-onnx project. The revision is fixed, so the checksums always match. */
export const MODEL: SpeechModel = {
  folder: 'parakeet-v3', address: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/1b9656b62082e659d631466eedad15e7fa75b2e0/',
  files: [
    { name: 'encoder.int8.onnx', size: 653312901, sha256: '75746d7d8c3c386eb12e4a853f97bc821c577f2635aba078777ed3466c5dfd2f' },
    { name: 'decoder.int8.onnx', size: 11845274, sha256: '0222a86147299d4dee90edf95b6d13827edb42ad8b7c9cf0b2582f030937c0b5' },
    { name: 'joiner.int8.onnx', size: 6355277, sha256: 'cbd02f3696e9944970111fb439d9c3fd365a80374565f13f2b9c7007d253fc98' },
    { name: 'tokens.txt', size: 93939, sha256: 'd58544679ea4bc6ac563d1f545eb7d474bd6cfa467f0a6e2c1dc1c7d37e3c35d' },
  ],
};
export const RATE = 16000, MAX_SECONDS = 300;
const SPARE = 200e6;     // free space left on the disk after downloading

const LONGEST = 28, SHORTEST = 10, FRAME = 320;
/** The model loses words in long recordings, so they are cut into parts of up to 28 s, in the middle of the longest pause. The quietest moment alone is often inside a sentence. */
export function split(a: Float32Array) {
  const out: Float32Array[] = []; let start = 0;
  while (a.length - start > LONGEST * RATE) {
    const from = start + SHORTEST * RATE, n = Math.floor((LONGEST - SHORTEST) * RATE / FRAME), loud = new Float32Array(n);
    for (let i = 0; i < n; i++) { let x = 0; for (let j = from + i * FRAME, end = j + FRAME; j < end; j++) x += a[j]! * a[j]!; loud[i] = Math.sqrt(x / FRAME); }
    // "Quiet" depends on the recording: twice its background noise, but always well below the voice, because someone may speak almost without pauses.
    const sorted = loud.slice().sort(), voice = sorted[Math.floor(n * .9)]!, limit = Math.max(Math.min(sorted[Math.floor(n * .1)]! * 2, voice * .25), voice * .05); let longest = 0, at = loud.indexOf(sorted[0]!);
    for (let i = 0, run = 0; i < n; i++) { run = loud[i]! <= limit ? run + 1 : 0; if (run > longest) { longest = run; at = i + 1 - run / 2; } }
    const cut = from + Math.round(at * FRAME); out.push(a.subarray(start, cut)); start = cut;
  }
  out.push(a.subarray(start)); return out;
}

/** The model hears a pause as a dash ("menu- godzinami") and writes dark and light colours the wrong way ("ciemno-zielony"). Hyphens inside words, ranges and minus signs stay. */
export function tidy(text: string) {
  return text.replace(/(?<!\p{L})(ciemno|jasno)-(?=\p{L})/giu, '$1').replace(/(?:\s*[-–—])+\s*/g, (m: string, at: number, all: string) => {
    const before = all[at - 1] ?? '', rest = all.slice(at + m.length), word = /[\p{L}\d]/u;
    if (m === '-' && word.test(before) && word.test(rest[0] ?? '')) return m;
    if (/^\d/.test(rest) && (/\d/.test(before) || /^\s+-$/.test(m) || (!before && m === '-'))) return m;
    return !before || !rest || /^[,.!?;:)](?!\p{L})/u.test(rest) ? '' : ' ';
  }).trim();
}

const sizeOf = (f: string) => { try { return fs.statSync(f).size; } catch { return 0; } };
const checksum = async (f: string) => { const h = createHash('sha256'); for await (const b of fs.createReadStream(f, { highWaterMark: 1 << 20 })) h.update(b); return h.digest('hex'); };
const problem: (name: string, cause?: unknown) => Failure = name => Object.assign(new Error(name), { code: name });

export class Dictation {
  declare fork: Options['fork']; declare fetch: Download; declare tell: (s: SpeechState) => void; declare log: Log; declare model: SpeechModel; declare idle: number; declare silence: number; declare answerWithin: number; declare space: (folder: string) => Promise<number>; declare folder: string; declare total: number;
  #download: { stop: AbortController; result?: Promise<SpeechDownload> } | null = null; #worker: Worker | null = null; #queue: Promise<unknown> = Promise.resolve(); #clock: NodeJS.Timeout | null = null;
  /** `fork(folder)` starts the process with the library, `tell(state)` reports changes to the window. */
  constructor({ root, fork, fetch, tell = () => {}, log = () => {}, model = MODEL, idle = 5 * 60e3, silence = 30e3, answerWithin = 90e3, space = async d => { const s = await fs.promises.statfs(d); return s.bavail * s.bsize; } }: Options) {
    Object.assign(this, { fork, fetch, tell, log, model, idle, silence, answerWithin, space, folder: path.join(root, model.folder), total: model.files.reduce((n, f) => n + f.size, 0) });
  }
  #path(f: ModelFile) { return path.join(this.folder, f.name); }
  #has(f: ModelFile) { return sizeOf(this.#path(f)) === f.size; }
  state(): SpeechState {
    const done = this.model.files.reduce((n, f) => n + (this.#has(f) ? f.size : Math.min(sizeOf(`${this.#path(f)}.part`), f.size)), 0);
    return { state: this.#download ? 'downloading' : this.model.files.every(f => this.#has(f)) ? 'ready' : 'missing', done, total: this.total };
  }

  /** Returns 'ready', 'stopped' or the name of the problem. An interrupted download continues from where it ended. */
  download(): Promise<SpeechDownload> {
    if (this.#download) return this.#download.result!;
    const stop = new AbortController(), work = async (): Promise<SpeechDownload> => {
      try {
        fs.mkdirSync(this.folder, { recursive: true }); const { done } = this.state(); if (await this.space(this.folder) < this.total - done + SPARE) throw problem('noSpace');
        for (const f of this.model.files) if (!this.#has(f)) await this.#get(f, stop.signal);
        return 'ready';
      } catch (e) {
        const r = stop.signal.aborted ? 'stopped' : (e as Failure).code === 'ENOSPC' ? 'noSpace' : ['noSpace', 'damaged', 'offline'].includes((e as Failure).code!) ? (e as Failure).code as SpeechDownload : 'error';
        if (r !== 'stopped') this.log('dictation: download', r, (e as Error).message); return r;
      }
    };
    this.#download = { stop }; this.tell(this.state());
    return this.#download.result = work().then(r => { this.#download = null; this.tell(this.state()); return r; });
  }
  cancel() { this.#download?.stop.abort(); }
  async #get(f: ModelFile, stopped: AbortSignal) {
    const part = `${this.#path(f)}.part`; let have = sizeOf(part), last = 0; if (have > f.size) have = 0;
    if (have < f.size) {
      // A connection can go silent without an error, so every piece of data winds the clock again.
      const quiet = new AbortController(); let clock: NodeJS.Timeout | undefined; const wind = () => { clearTimeout(clock); clock = setTimeout(() => quiet.abort(), this.silence); }; wind();
      let out: fs.promises.FileHandle | null | undefined;
      try {
        const r = await this.fetch(this.model.address + f.name, { headers: have ? { Range: `bytes=${have}-` } : {}, signal: AbortSignal.any([stopped, quiet.signal]) }).catch(e => { throw problem(stopped.aborted ? 'stopped' : 'offline', e); });
        if (!r.ok || !r.body) throw problem('offline'); if (r.status !== 206) have = 0;
        out = await fs.promises.open(part, have ? 'a' : 'w'); const reader = r.body.getReader();
        for (;;) {
          const { done, value } = await reader.read().catch(() => { throw problem('offline'); }); if (done) break; wind();
          have += value.length; if (have > f.size) throw problem('damaged'); await out.write(value); if (Date.now() - last > 250) { last = Date.now(); this.tell(this.state()); }
        }
      } catch (e) { if ((e as Failure).code === 'damaged') { await out?.close(); out = null; fs.rmSync(part, { force: true }); } throw e; } finally { clearTimeout(clock); await out?.close(); }
      if (have < f.size) throw problem('offline');
    }
    if (await checksum(part) !== f.sha256) { fs.rmSync(part, { force: true }); throw problem('damaged'); }
    if (stopped.aborted) throw problem('stopped'); fs.renameSync(part, this.#path(f));
  }
  async remove() {
    this.cancel(); await this.#download?.result; await this.close();
    await fs.promises.rm(this.folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(e => this.log('dictation: model not deleted', e.message)); this.tell(this.state()); return this.state();
  }

  /** Starts loading the model while the user is still speaking. */
  warmUp() { if (this.state().state === 'ready') { this.#start(); this.#rest(MAX_SECONDS * 1000); } }
  #start(): Worker {
    if (this.#worker) return this.#worker;
    const w = { answers: new Map(), process: this.fork(this.folder) } as Worker, t = Date.now(); this.#worker = w; w.gone = new Promise(r => { w.left = r; });
    const end = (why: string) => { if (this.#worker === w) { this.#worker = null; clearTimeout(this.#clock!); } w.failed = why; w.fail(problem('error')); for (const a of w.answers.values()) a.fail(problem('error')); w.answers.clear(); };
    w.ready = new Promise((ok, fail) => { w.ok = ok; w.fail = fail; }); w.ready.catch(() => {});
    w.end = why => { if (why) this.log('dictation:', why); end(why!); w.process.kill(); return w.gone; };
    w.process.on('message', m => { if (m.ready) { this.log('dictation: model loaded', Date.now() - t, 'ms'); return w.ok(); } if (m.fatal) return void w.end(m.fatal); const a = w.answers.get(m.id!); w.answers.delete(m.id!); if (m.error) { this.log('dictation:', m.error); a?.fail(problem('error')); } else a?.ok(m.text); });
    w.process.on('exit', code => { if (this.#worker === w) { this.log('dictation: the process ended', code); end('exit'); } w.left(); });
    return w;
  }
  /** The model takes about 1 GB of memory, so after a while without dictation the process ends. */
  #rest(extra = 0) { clearTimeout(this.#clock!); this.#clock = setTimeout(() => this.close(), this.idle + extra); this.#clock.unref?.(); }
  /** `samples`: mono, 16 kHz. Returns { text } or { error }. Recordings wait for each other. */
  recognize(samples: Float32Array): Promise<Recognized> {
    const work = async (): Promise<Recognized> => {
      if (!(samples instanceof Float32Array) || samples.length > (MAX_SECONDS + 5) * RATE) return { error: 'error' }; if (this.state().state !== 'ready') return { error: 'missing' }; if (samples.length < RATE / 5) return { text: '' };
      const t = Date.now(); let w: Worker | undefined, clock: NodeJS.Timeout | undefined;
      try {
        w = this.#start(); clearTimeout(this.#clock!); const texts: (string | undefined)[] = [], parts = split(samples), late = new Promise<never>((_, fail) => { clock = setTimeout(() => fail(problem('late')), this.answerWithin); });
        await Promise.race([w.ready, late]);
        for (const [i, part] of parts.entries()) { clearTimeout(clock); const slow = new Promise<never>((_, fail) => { clock = setTimeout(() => fail(problem('late')), this.answerWithin); }); texts.push(await Promise.race([new Promise<string | undefined>((ok, fail) => { w!.answers.set(i, { ok, fail }); w!.process.postMessage({ id: i, samples: part.slice() }); }), slow])); }
        this.log('dictation:', Math.round(samples.length / RATE), 's of speech in', Date.now() - t, 'ms'); return { text: tidy(texts.map(x => String(x).trim()).filter(Boolean).join(' ')) };
      } catch (e) { if ((e as Failure).code === 'late') w!.end('no answer'); else if ((e as Failure).code !== 'error') this.log('dictation: error', (e as Error).message); return { error: 'error' }; } finally { clearTimeout(clock); if (this.#worker) this.#rest(); }
    };
    return (this.#queue = this.#queue.then(work)) as Promise<Recognized>;
  }
  /** Ends the process. The promise waits until it lets go of the files. */
  close() { clearTimeout(this.#clock!); return this.#worker?.end() ?? Promise.resolve(); }
}
