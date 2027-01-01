// A copy of the project in one ZIP file. Packed by tar.exe, which every Windows 10 and 11 has.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The full path, because PATH may hold another tar that cannot make a ZIP file.
export const SYSTEM_TAR = path.join(path.parse(os.homedir()).root, 'Windows', 'System32', 'tar.exe'); export const TAR = fs.existsSync(SYSTEM_TAR) ? SYSTEM_TAR : 'tar.exe';
/** The team's notes and the files added by the user are not part of the result and may be private. They stay in the copy only when the project uses them or has nothing else in it. */
export function toSkip(folder: string) {
  const exists = fs.readdirSync(folder), extras = ['attachments', 'notes'].filter(n => exists.includes(n)); if (exists.every(n => extras.includes(n) || n.startsWith('.'))) return [];
  const texts: string[] = []; const walk = (where: string, count: number) => { for (const e of fs.readdirSync(where, { withFileTypes: true })) { if (where === folder && extras.includes(e.name)) continue; const p = path.join(where, e.name); if (e.isDirectory()) { if (count < 6) walk(p, count + 1); } else if (e.isFile() && /\.(html?|css|m?js|json|md|txt|ps1|cmd|bat|py)$/i.test(e.name) && fs.statSync(p).size < 5e6) texts.push(fs.readFileSync(p, 'utf8')); } }; walk(folder, 0);
  return extras.filter(n => !texts.some(t => new RegExp(`\\b${n}[\\\\/]`, 'i').test(t) || t.includes(`'${n}'`) || t.includes(`"${n}"`)));
}
export async function saveZip(folder: string, target: string) {
  const without = toSkip(folder);
  // tar reads @ and - at the start of a name in its own way.
  const what = fs.readdirSync(folder).filter(n => !without.includes(n)).map(n => (/^[@-]/.test(n) ? `./${n}` : n)); if (!what.length) throw new Error('empty project');
  const tmp = `${target}.nowy.zip`;
  try { await promisify(execFile)(TAR, ['-a', '-c', '--options', 'zip:hdrcharset=UTF-8', '-f', tmp, '-C', folder, ...what], { windowsHide: true, timeout: 120000 }); fs.renameSync(tmp, target); }
  catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}
