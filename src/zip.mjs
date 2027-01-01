// Kopia projektu w jednym pliku ZIP. Pakuje tar.exe, który jest w każdym Windows 10 i 11.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Pełna ścieżka, bo w PATH bywa inny tar, który nie umie zrobić pliku ZIP.
export const SYSTEMOWY = path.join(path.parse(os.homedir()).root, 'Windows', 'System32', 'tar.exe'); export const TAR = fs.existsSync(SYSTEMOWY) ? SYSTEMOWY : 'tar.exe';
/** Notatki zespołu i pliki dodane przez użytkownika nie są częścią wyniku, a bywają prywatne. Zostają w kopii tylko wtedy, gdy projekt z nich korzysta albo nie ma w nim nic innego. */
export function doPominiecia(folder) {
  const jest = fs.readdirSync(folder), dodatki = ['attachments', 'notes'].filter(n => jest.includes(n)); if (jest.every(n => dodatki.includes(n) || n.startsWith('.'))) return [];
  const teksty = []; const idz = (gdzie, ile) => { for (const e of fs.readdirSync(gdzie, { withFileTypes: true })) { if (gdzie === folder && dodatki.includes(e.name)) continue; const p = path.join(gdzie, e.name); if (e.isDirectory()) { if (ile < 6) idz(p, ile + 1); } else if (e.isFile() && /\.(html?|css|m?js|json|md|txt|ps1|cmd|bat|py)$/i.test(e.name) && fs.statSync(p).size < 5e6) teksty.push(fs.readFileSync(p, 'utf8')); } }; idz(folder, 0);
  return dodatki.filter(n => !teksty.some(t => new RegExp(`\\b${n}[\\\\/]`, 'i').test(t) || t.includes(`'${n}'`) || t.includes(`"${n}"`)));
}
export async function zapiszZip(folder, cel) {
  const bez = doPominiecia(folder);
  // Znaki @ i - na początku nazwy tar czyta po swojemu.
  const co = fs.readdirSync(folder).filter(n => !bez.includes(n)).map(n => (/^[@-]/.test(n) ? `./${n}` : n)); if (!co.length) throw new Error('pusty projekt');
  const tmp = `${cel}.nowy.zip`;
  try { await promisify(execFile)(TAR, ['-a', '-c', '--options', 'zip:hdrcharset=UTF-8', '-f', tmp, '-C', folder, ...co], { windowsHide: true, timeout: 120000 }); fs.renameSync(tmp, cel); }
  catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}
