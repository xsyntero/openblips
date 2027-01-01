// Saving conversations on disk: one file per project, outside the project folder, so agents cannot see it.
import fs from 'node:fs';
import path from 'node:path';
import { readConversation, keepOriginal, FORMAT } from './legacy-format.mjs';

export class Storage {
  constructor(folder, log = () => {}) { this.folder = folder; this.log = log; this.waiting = new Map(); fs.mkdirSync(folder, { recursive: true }); }
  file(id) { return path.join(this.folder, `${id}.json`); }
  has(id) { return fs.existsSync(this.file(id)); }

  /** A damaged file stays on disk untouched, and the other projects load normally. */
  load() {
    return fs.readdirSync(this.folder).filter(n => n.endsWith('.json')).flatMap(n => {
      const id = n.slice(0, -5); try { return [{ ...this.read(id), id }]; }
      catch (e) { this.log('saved file not loaded', n, e.message); return []; }
    });
  }
  /** One conversation in today's format. The original file of an older version is copied before anything overwrites it. */
  read(id) {
    const saved = JSON.parse(fs.readFileSync(this.file(id), 'utf8')), d = readConversation(saved); if (!d) throw new Error('unknown format');
    if (saved.version !== FORMAT) { const copies = path.join(this.folder, 'old-format'); fs.mkdirSync(copies, { recursive: true }); keepOriginal(this.file(id), path.join(copies, `${id}.json`)); }
    return d;
  }
  /** Saves at most twice a second, so as not to write to disk at every step of an agent. */
  save(id, produce) { if (!this.waiting.has(id)) this.waiting.set(id, { produce, clock: setTimeout(() => this.now(id), 500) }); }
  now(id) {
    const c = this.waiting.get(id); if (!c) return;
    clearTimeout(c.clock); this.waiting.delete(id);
    const target = this.file(id), tmp = `${target}.nowy`;
    // Write next to it first, then swap: an interrupted save does not ruin the previous one.
    try { fs.writeFileSync(tmp, JSON.stringify(c.produce())); fs.renameSync(tmp, target); } catch (e) { this.log('conversation not saved', id, e.message); }
  }
  flush() { for (const id of [...this.waiting.keys()]) this.now(id); }
}
