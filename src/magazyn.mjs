// Zapis rozmów na dysku: jeden plik na projekt, poza folderem projektu, żeby agenci go nie widzieli.
import fs from 'node:fs';
import path from 'node:path';

export class Magazyn {
  constructor(folder, log = () => {}) { this.folder = folder; this.log = log; this.czeka = new Map(); fs.mkdirSync(folder, { recursive: true }); }
  plik(id) { return path.join(this.folder, `${id}.json`); }
  jest(id) { return fs.existsSync(this.plik(id)); }

  /** Uszkodzony plik zostaje na dysku nietknięty, a reszta projektów wczytuje się normalnie. */
  wczytaj() {
    return fs.readdirSync(this.folder).filter(n => n.endsWith('.json')).flatMap(n => {
      try { const d = JSON.parse(fs.readFileSync(path.join(this.folder, n), 'utf8')); if (d.wersja !== 1 || !Array.isArray(d.wpisy) || !d.stan?.agenci) throw new Error('nieznany format'); return [{ ...d, id: n.slice(0, -5) }]; }
      catch (e) { this.log('nie wczytano zapisu', n, e.message); return []; }
    });
  }
  /** Zapisuje najwyżej dwa razy na sekundę, żeby nie pisać na dysk przy każdym kroku agenta. */
  zapisz(id, daj) { if (!this.czeka.has(id)) this.czeka.set(id, { daj, zegar: setTimeout(() => this.teraz(id), 500) }); }
  teraz(id) {
    const c = this.czeka.get(id); if (!c) return;
    clearTimeout(c.zegar); this.czeka.delete(id);
    const cel = this.plik(id), tmp = `${cel}.nowy`;
    // Najpierw obok, potem podmiana: przerwany zapis nie niszczy poprzedniego.
    try { fs.writeFileSync(tmp, JSON.stringify(c.daj())); fs.renameSync(tmp, cel); } catch (e) { this.log('nie zapisano rozmowy', id, e.message); }
  }
  wszystko() { for (const id of [...this.czeka.keys()]) this.teraz(id); }
}
