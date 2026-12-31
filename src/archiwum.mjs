// „Usuń" niczego nie kasuje: folder projektu i rozmowa jadą razem do archiwum i da się je przywrócić.
import fs from 'node:fs';
import path from 'node:path';

const spij = ms => new Promise(r => setTimeout(r, ms));
/** Windows trzyma folder jeszcze chwilę po zatrzymaniu agenta, dlatego kilka prób. */
export async function przenies(z, na, proby = 25) {
  for (let i = 1; ; i++) {
    try { return fs.renameSync(z, na); }
    catch (e) {
      // Dokumenty bywają na innym dysku niż dane aplikacji: wtedy plik rozmowy trzeba skopiować.
      if (e.code === 'EXDEV' && fs.statSync(z).isFile()) { fs.copyFileSync(z, na); fs.rmSync(z); return; }
      if (i >= proby || !['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes(e.code)) throw e; await spij(200); }
  }
}
export class Archiwum {
  constructor(folder, { proby } = {}) { this.folder = folder; this.proby = proby; }
  /** Przenosi oba elementy albo żaden. Zwraca nazwę wpisu w archiwum. */
  async schowaj(id, folder, rozmowa, wersje) {
    const d = new Date(), z2 = n => String(n).padStart(2, '0');
    const baza = `${id}_${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}_${z2(d.getHours())}${z2(d.getMinutes())}${z2(d.getSeconds())}`;
    let nazwa = baza, n = 1; while (fs.existsSync(path.join(this.folder, nazwa))) nazwa = `${baza}-${++n}`;
    const cel = path.join(this.folder, nazwa); fs.mkdirSync(cel, { recursive: true });
    const sa = fs.existsSync(folder);
    if (sa) await przenies(folder, path.join(cel, 'pliki'), this.proby);
    try { await przenies(rozmowa, path.join(cel, 'rozmowa.json'), this.proby); }
    catch (e) { if (sa) await przenies(path.join(cel, 'pliki'), folder, this.proby); throw e; }
    // Wersje to dodatek: gdy się nie przeniosą, projekt i tak jest bezpieczny w archiwum.
    if (wersje && fs.existsSync(wersje)) await przenies(wersje, path.join(cel, 'wersje'), this.proby).catch(() => {});
    return nazwa;
  }
  /** Nazwa projektu z nazwy wpisu, albo null, gdy to nie jest wpis archiwum. */
  id(nazwa) { const m = /^([a-z0-9-]+)_\d{4}-\d\d-\d\d_\d{6}(-\d+)?$/.exec(nazwa); return m && fs.existsSync(path.join(this.folder, nazwa, 'rozmowa.json')) ? m[1] : null; }
  /** Projekty do przywrócenia, od ostatnio usuniętego. Uszkodzone wpisy pomija. */
  lista() {
    let nazwy = []; try { nazwy = fs.readdirSync(this.folder); } catch {}
    return nazwy.filter(n => this.id(n)).flatMap(n => {
      try { const { stan } = JSON.parse(fs.readFileSync(path.join(this.folder, n, 'rozmowa.json'), 'utf8')), [, r, m, d, g, i, s] = /_(\d{4})-(\d\d)-(\d\d)_(\d\d)(\d\d)(\d\d)/.exec(n).map(Number); return [{ archiwum: n, nazwa: stan.nazwa || stan.tytul, usunieto: +new Date(r, m - 1, d, g, i, s) }]; } catch { return []; }
    }).sort((a, b) => b.usunieto - a.usunieto);
  }
  async przywroc(nazwa, folder, rozmowa, wersje) {
    const z = path.join(this.folder, nazwa), pliki = path.join(z, 'pliki'), sa = fs.existsSync(pliki);
    if (sa) await przenies(pliki, folder, this.proby);
    try { await przenies(path.join(z, 'rozmowa.json'), rozmowa, this.proby); }
    catch (e) { if (sa) await przenies(folder, pliki, this.proby); throw e; }
    if (wersje && fs.existsSync(path.join(z, 'wersje'))) { fs.mkdirSync(path.dirname(wersje), { recursive: true }); await przenies(path.join(z, 'wersje'), wersje, this.proby).catch(() => {}); }
    try { fs.rmdirSync(z); } catch {}     // tylko pusty folder
  }
}
