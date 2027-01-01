// Istniejący folder użytkownika jako projekt. Zawsze pracujemy na kopii: oryginał zostaje, jak był.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ZBEDNE = ['node_modules', '__pycache__', 'venv', 'bower_components', '$RECYCLE.BIN', 'System Volume Information'], SEKRETNE = /\.(pem|key|pfx|p12|kdbx|ppk)$|^id_(rsa|ed25519)|^credentials\.json$/i;
const wSrodku = (a, b) => { const r = path.relative(a, b); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
/** Co trafi do kopii. Ukryte pliki, skróty, cudze biblioteki i klucze zostają na miejscu. Klucze liczymy, żeby o nich powiedzieć. */
export function obejrzyj(folder, projekty, { maksPlikow = 3000, maksBajtow = 300e6 } = {}) {
  const nie = powod => ({ ok: false, powod }); let z; try { z = fs.realpathSync.native(folder); if (!fs.statSync(z).isDirectory()) return nie('zly'); } catch { return nie('zly'); }
  const gdzie = (() => { try { return fs.realpathSync.native(projekty); } catch { return path.resolve(projekty); } })();
  if (wSrodku(z, os.homedir()) || path.parse(z).root === z || wSrodku(z, gdzie) || wSrodku(gdzie, z)) return nie('zly');
  const pliki = []; let bajty = 0, pominiete = 0, duzy = false;
  const idz = gdzieS => { for (const e of fs.readdirSync(path.join(z, gdzieS), { withFileTypes: true })) {
    if (duzy) return; if (e.name.startsWith('.') || e.isSymbolicLink() || ZBEDNE.includes(e.name)) continue; const s = gdzieS ? `${gdzieS}/${e.name}` : e.name;
    if (e.isDirectory()) { idz(s); continue; } if (!e.isFile()) continue; if (SEKRETNE.test(e.name)) { pominiete++; continue; }
    pliki.push(s); bajty += fs.statSync(path.join(z, s)).size; if (pliki.length > maksPlikow || bajty > maksBajtow) duzy = true;
  } };
  try { idz(''); } catch { return nie('blad'); }
  return duzy ? nie('duzy') : !pliki.length ? nie('pusty') : { ok: true, pliki, bajty, pominiete };
}
export async function skopiuj(folder, na, pliki) {
  for (const p of pliki) { const cel = path.join(na, p); await fs.promises.mkdir(path.dirname(cel), { recursive: true }); await fs.promises.copyFile(path.join(folder, p), cel, fs.constants.COPYFILE_EXCL); }
}
