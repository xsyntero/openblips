// "Delete" erases nothing: the project folder and the conversation go to the archive together and can be restored.
import fs from 'node:fs';
import path from 'node:path';
import { readTitle } from './legacy-format.ts';
import type { ArchivedProject } from './shared/ipc.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Windows holds a folder for a moment after an agent stops, hence the few attempts. */
export async function move(z: string, target: string, attempts = 25) {
  for (let i = 1; ; i++) {
    try { return fs.renameSync(z, target); }
    catch (e) {
      // Documents can be on another drive than the app data: then the conversation file has to be copied.
      if ((e as NodeJS.ErrnoException).code === 'EXDEV' && fs.statSync(z).isFile()) { fs.copyFileSync(z, target); fs.rmSync(z); return; }
      if (i >= attempts || !['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes((e as NodeJS.ErrnoException).code!)) throw e; await sleep(200); }
  }
}
export class Archive {
  declare folder: string; declare attempts: number | undefined;
  constructor(folder: string, { attempts }: { attempts?: number | undefined } = {}) { this.folder = folder; this.attempts = attempts; }
  /** Moves both items or neither. Returns the name of the archive entry. */
  async stash(id: string, folder: string, conversation: string, versions?: string) {
    const d = new Date(), z2 = (n: number) => String(n).padStart(2, '0');
    const base = `${id}_${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}_${z2(d.getHours())}${z2(d.getMinutes())}${z2(d.getSeconds())}`;
    let name = base, n = 1; while (fs.existsSync(path.join(this.folder, name))) name = `${base}-${++n}`;
    const target = path.join(this.folder, name); fs.mkdirSync(target, { recursive: true });
    const hasItems = fs.existsSync(folder);
    if (hasItems) await move(folder, path.join(target, 'pliki'), this.attempts);
    try { await move(conversation, path.join(target, 'rozmowa.json'), this.attempts); }
    catch (e) { if (hasItems) await move(path.join(target, 'pliki'), folder, this.attempts); throw e; }
    // Versions are an extra: if they cannot be moved, the project is still safe in the archive.
    if (versions && fs.existsSync(versions)) await move(versions, path.join(target, 'wersje'), this.attempts).catch(() => {});
    return name;
  }
  /** The project name from an entry name, or null when it is not an archive entry. */
  id(name: string) { const m = /^([a-z0-9-]+)_\d{4}-\d\d-\d\d_\d{6}(-\d+)?$/.exec(name); return m && fs.existsSync(path.join(this.folder, name, 'rozmowa.json')) ? m[1]! : null; }
  /** Projects that can be restored, most recently deleted first. Damaged entries are skipped. */
  list(): ArchivedProject[] {
    let names: string[] = []; try { names = fs.readdirSync(this.folder); } catch {}
    return names.filter(n => this.id(n)).flatMap(n => {
      try { const title = readTitle(JSON.parse(fs.readFileSync(path.join(this.folder, n, 'rozmowa.json'), 'utf8'))), [, r, m, d, g, i, s] = /_(\d{4})-(\d\d)-(\d\d)_(\d\d)(\d\d)(\d\d)/.exec(n)!.map(Number) as [number, number, number, number, number, number, number]; return [{ archive: n, name: title, deletedAt: +new Date(r, m - 1, d, g, i, s) }]; } catch { return []; }
    }).sort((a, b) => b.deletedAt - a.deletedAt);
  }
  async restoreItem(name: string, folder: string, conversation: string, versions?: string) {
    const z = path.join(this.folder, name), files = path.join(z, 'pliki'), hasItems = fs.existsSync(files);
    if (hasItems) await move(files, folder, this.attempts);
    try { await move(path.join(z, 'rozmowa.json'), conversation, this.attempts); }
    catch (e) { if (hasItems) await move(folder, files, this.attempts); throw e; }
    if (versions && fs.existsSync(path.join(z, 'wersje'))) { fs.mkdirSync(path.dirname(versions), { recursive: true }); await move(path.join(z, 'wersje'), versions, this.attempts).catch(() => {}); }
    try { fs.rmdirSync(z); } catch {}     // only an empty folder
  }
}
