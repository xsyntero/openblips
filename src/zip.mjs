// Kopia projektu w jednym pliku ZIP. Pakuje tar.exe, który jest w każdym Windows 10 i 11.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Pełna ścieżka, bo w PATH bywa inny tar, który nie umie zrobić pliku ZIP.
const SYSTEMOWY = path.join(path.parse(os.homedir()).root, 'Windows', 'System32', 'tar.exe'), TAR = fs.existsSync(SYSTEMOWY) ? SYSTEMOWY : 'tar.exe';
export async function zapiszZip(folder, cel) {
  // Znaki @ i - na początku nazwy tar czyta po swojemu.
  const co = fs.readdirSync(folder).map(n => (/^[@-]/.test(n) ? `./${n}` : n)); if (!co.length) throw new Error('pusty projekt');
  const tmp = `${cel}.nowy.zip`;
  try { await promisify(execFile)(TAR, ['-a', '-c', '--options', 'zip:hdrcharset=UTF-8', '-f', tmp, '-C', folder, ...co], { windowsHide: true, timeout: 120000 }); fs.renameSync(tmp, cel); }
  catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}
