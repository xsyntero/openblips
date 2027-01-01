// Project versions: a copy of the folder after every announced result. Going back erases nothing either, because the state before it stays as a separate version.
import fs from 'node:fs';
import path from 'node:path';
import { move } from './archive.mjs';

const KEEP = 15, NUMBER = /^(w\d+|przed-\d+)$/;     // "przed" means before: the state before going back
export class Versions {
  /** The folder must be on the same drive as the projects, because going back is two renames. */
  constructor(folder, { attempts } = {}) { this.folder = folder; this.attempts = attempts; }
  where(id) { return path.join(this.folder, id); }
  has(id) { return fs.existsSync(this.where(id)); }
  /** The order of versions is the folder date. We set it ourselves, because a moved project folder has an old one. */
  stamp(id, nr) { const t = new Date(); fs.utimesSync(path.join(this.where(id), nr), t, t); }
  /** The numbers of the saved versions, oldest first. */
  list(id) {
    let n = []; try { n = fs.readdirSync(this.where(id)); } catch {}
    return n.filter(x => NUMBER.test(x)).map(x => [x, fs.statSync(path.join(this.where(id), x)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  async copy(z, target) { fs.rmSync(target, { recursive: true, force: true }); await fs.promises.cp(z, target, { recursive: true }); }
  async save(id, nr, project) {
    if (!NUMBER.test(nr)) throw new Error('bad version number');
    // Under a temporary name first: an interrupted copy does not pretend to be a whole version.
    const draftPath = path.join(this.where(id), '_robocza'), target = path.join(this.where(id), nr);
    fs.mkdirSync(this.where(id), { recursive: true }); await this.copy(project, draftPath);
    fs.rmSync(target, { recursive: true, force: true }); await move(draftPath, target, this.attempts);
    this.stamp(id, nr); this.prune(id);
  }
  prune(id) { for (const n of this.list(id).slice(0, -KEEP)) fs.rmSync(path.join(this.where(id), n), { recursive: true, force: true }); }
  /** Replaces the project folder with a saved version. Returns the number under which the state before going back is kept. */
  async restoreItem(id, nr, project) {
    if (!NUMBER.test(nr) || !this.list(id).includes(nr)) throw new Error('no such version');
    const incoming = path.join(this.where(id), '_nowy'); let n = Date.now(); while (fs.existsSync(path.join(this.where(id), `przed-${n}`))) n++;
    const before = `przed-${n}`, oldPath = path.join(this.where(id), before);
    await this.copy(path.join(this.where(id), nr), incoming);
    await move(project, oldPath, this.attempts);
    try { await move(incoming, project, this.attempts); } catch (e) { await move(oldPath, project, this.attempts); throw e; }
    this.stamp(id, before); this.prune(id); return before;
  }
}
