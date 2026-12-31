// Wersje projektu: po każdym ogłoszonym wyniku kopia folderu. Powrót też nic nie kasuje, bo stan sprzed powrotu zostaje jako osobna wersja.
import fs from 'node:fs';
import path from 'node:path';
import { przenies } from './archiwum.mjs';

const ILE = 15, NUMER = /^(w\d+|przed-\d+)$/;
export class Wersje {
  /** Folder musi leżeć na tym samym dysku co projekty, bo powrót to dwie zamiany nazw. */
  constructor(folder, { proby } = {}) { this.folder = folder; this.proby = proby; }
  gdzie(id) { return path.join(this.folder, id); }
  jest(id) { return fs.existsSync(this.gdzie(id)); }
  /** Kolejność wersji to data folderu. Ustawiamy ją sami, bo przeniesiony folder projektu ma starą. */
  data(id, nr) { const t = new Date(); fs.utimesSync(path.join(this.gdzie(id), nr), t, t); }
  /** Numery zapisanych wersji, od najstarszej. */
  lista(id) {
    let n = []; try { n = fs.readdirSync(this.gdzie(id)); } catch {}
    return n.filter(x => NUMER.test(x)).map(x => [x, fs.statSync(path.join(this.gdzie(id), x)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  async kopiuj(z, na) { fs.rmSync(na, { recursive: true, force: true }); await fs.promises.cp(z, na, { recursive: true }); }
  async zapisz(id, nr, projekt) {
    if (!NUMER.test(nr)) throw new Error('zły numer wersji');
    // Najpierw pod nazwą roboczą: przerwana kopia nie udaje całej wersji.
    const robocza = path.join(this.gdzie(id), '_robocza'), cel = path.join(this.gdzie(id), nr);
    fs.mkdirSync(this.gdzie(id), { recursive: true }); await this.kopiuj(projekt, robocza);
    fs.rmSync(cel, { recursive: true, force: true }); await przenies(robocza, cel, this.proby);
    this.data(id, nr); this.odchudz(id);
  }
  odchudz(id) { for (const n of this.lista(id).slice(0, -ILE)) fs.rmSync(path.join(this.gdzie(id), n), { recursive: true, force: true }); }
  /** Podmienia folder projektu na zapisaną wersję. Zwraca numer, pod którym leży stan sprzed powrotu. */
  async przywroc(id, nr, projekt) {
    if (!NUMER.test(nr) || !this.lista(id).includes(nr)) throw new Error('nie ma takiej wersji');
    const nowy = path.join(this.gdzie(id), '_nowy'); let n = Date.now(); while (fs.existsSync(path.join(this.gdzie(id), `przed-${n}`))) n++;
    const przed = `przed-${n}`, stary = path.join(this.gdzie(id), przed);
    await this.kopiuj(path.join(this.gdzie(id), nr), nowy);
    await przenies(projekt, stary, this.proby);
    try { await przenies(nowy, projekt, this.proby); } catch (e) { await przenies(stary, projekt, this.proby); throw e; }
    this.data(id, przed); this.odchudz(id); return przed;
  }
}
