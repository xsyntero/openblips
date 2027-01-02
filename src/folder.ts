// The user's existing folder as a project. We always work on a copy: the original stays as it was.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const UNNEEDED = ['node_modules', '__pycache__', 'venv', 'bower_components', '$RECYCLE.BIN', 'System Volume Information'], SECRET = /\.(pem|key|pfx|p12|kdbx|ppk)$|^id_(rsa|ed25519)|^credentials\.json$/i;
const contains = (a: string, b: string) => { const r = path.relative(a, b); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
/** What goes into the copy. Hidden files, shortcuts, third-party libraries and keys stay where they are. Keys are counted so we can mention them. */
export function inspect(folder: string, projects: string, { maxFiles = 3000, maxBytes = 300e6 } = {}): { ok: true; files: string[]; bytes: number; skipped: number } | { ok: false; reason: string } {
  const no = (reason: string): { ok: false; reason: string } => ({ ok: false, reason }); let z; try { z = fs.realpathSync.native(folder); if (!fs.statSync(z).isDirectory()) return no('invalid'); } catch { return no('invalid'); }
  const where = (() => { try { return fs.realpathSync.native(projects); } catch { return path.resolve(projects); } })();
  if (contains(z, os.homedir()) || path.parse(z).root === z || contains(z, where) || contains(where, z)) return no('invalid');
  const files: string[] = []; let bytes = 0, skipped = 0, big = false;
  const walk = (subfolder: string) => { for (const e of fs.readdirSync(path.join(z, subfolder), { withFileTypes: true })) {
    if (big) return; if (e.name.startsWith('.') || e.isSymbolicLink() || UNNEEDED.includes(e.name)) continue; const s = subfolder ? `${subfolder}/${e.name}` : e.name;
    if (e.isDirectory()) { walk(s); continue; } if (!e.isFile()) continue; if (SECRET.test(e.name)) { skipped++; continue; }
    files.push(s); bytes += fs.statSync(path.join(z, s)).size; if (files.length > maxFiles || bytes > maxBytes) big = true;
  } };
  try { walk(''); } catch { return no('error'); }
  return big ? no('tooBig') : !files.length ? no('empty') : { ok: true, files, bytes, skipped };
}
export async function copyFiles(folder: string, dest: string, files: string[]) {
  for (const p of files) { const target = path.join(dest, p); await fs.promises.mkdir(path.dirname(target), { recursive: true }); await fs.promises.copyFile(path.join(folder, p), target, fs.constants.COPYFILE_EXCL); }
}
