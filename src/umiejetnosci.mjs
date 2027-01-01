// Skille: krótkie instrukcje, które agent czyta dopiero wtedy, gdy są mu potrzebne. Gotowe leżą w src/umiejetnosci, własne użytkownika kopiujemy do danych aplikacji.
// Format jest ten sam co w Claude Code: SKILL.md z polami `name` i `description` na górze. Nazwy gotowych dla ludzi są w jezyki.mjs (pole `skille`).
import fs from 'node:fs';
import path from 'node:path';

const TU = path.join(import.meta.dirname, 'umiejetnosci');
export const MAKS_PLIKOW = 300, MAKS_ROZMIAR = 5e6, MAKS_CZYTANIA = 60000, MAKS_MOICH = 30;

/** Rozdziela opis z góry pliku od treści. Opis bywa w cudzysłowie albo zawinięty na kilka linii. */
export function czytajOpis(t) {
  t = String(t).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const m = t.match(/^---\n([\s\S]*?)\n---(?:\n|$)/), pola = {}; let pole = null;
  for (const l of m?.[1].split('\n') ?? []) {
    const k = l.match(/^([\w-]+):\s*(.*)$/);
    if (k) { pole = k[1].toLowerCase(); pola[pole] = /^[>|][+-]?$/.test(k[2].trim()) ? '' : k[2].trim(); } else if (pole && /^\s+\S/.test(l)) pola[pole] = `${pola[pole]} ${l.trim()}`.trim();
  }
  const czysty = x => x?.replace(/^(["'])([\s\S]*)\1$/, '$2').replace(/\s+/g, ' ').trim() || null;
  return { nazwa: czysty(pola.name), opis: czysty(pola.description), tresc: (m ? t.slice(m[0].length) : t).trim() };
}

export const GOTOWE = Object.fromEntries(fs.readdirSync(TU).filter(f => f.endsWith('.md')).sort().map(f => { const d = czytajOpis(fs.readFileSync(path.join(TU, f), 'utf8')); return [f.slice(0, -3), { opis: d.opis, tresc: d.tresc }]; }));

/** Pliki folderu, względnie i bez dowiązań. Przerywa, gdy jest ich za dużo, zanim cokolwiek skopiujemy. */
function spis(folder) {
  const pliki = []; let rozmiar = 0;
  const idz = gdzie => { for (const e of fs.readdirSync(path.join(folder, gdzie), { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.isSymbolicLink()) continue; const s = gdzie ? `${gdzie}/${e.name}` : e.name;
    if (e.isDirectory()) { if (s.split('/').length < 8) idz(s); } else if (e.isFile()) { pliki.push(s); rozmiar += fs.statSync(path.join(folder, s)).size; }
    if (pliki.length > MAKS_PLIKOW || rozmiar > MAKS_ROZMIAR) throw Object.assign(new Error('za duży'), { powod: 'zaDuzy' });
  } };
  idz(''); return pliki.sort();
}
const GLOWNY = /^skill\.md$/i;

export class Umiejetnosci {
  constructor(folder, log = () => {}) { this.folder = folder; this.log = log; this.moje = new Map(); this.wczytaj(); }
  wczytaj() {
    this.moje.clear(); let lista = []; try { lista = fs.readdirSync(this.folder, { withFileTypes: true }); } catch { return; }
    for (const e of lista) if (e.isDirectory() && /^m-[a-z0-9]{4,12}$/.test(e.name)) try {
      const gdzie = path.join(this.folder, e.name), pliki = spis(gdzie), glowny = pliki.find(p => GLOWNY.test(p)), d = czytajOpis(fs.readFileSync(path.join(gdzie, glowny), 'utf8')); let info = {}; try { info = JSON.parse(fs.readFileSync(path.join(gdzie, '.info.json'), 'utf8')); } catch {}
      this.moje.set(e.name, { id: e.name, nazwa: (d.nazwa ?? String(info.folder ?? e.name)).slice(0, 60), opis: (d.opis ?? '').slice(0, 500), dodano: Number(info.dodano) || 0, tresc: d.tresc, pliki: pliki.filter(p => p !== glowny) });
    } catch (x) { this.log('pominięto skill', e.name, x.message); }
  }
  /** Własne skille, bez treści. */
  lista() { return [...this.moje.values()].sort((a, b) => a.dodano - b.dodano).map(({ id, nazwa, opis, pliki }) => ({ id, nazwa, opis, pliki: pliki.length })); }
  znane() { return [...Object.keys(GOTOWE), ...this.moje.keys()]; }
  /** Nazwa i opis dla agenta. */
  opis(id) { const m = this.moje.get(id); return m ? { nazwa: m.nazwa, opis: m.opis || 'The user added this skill without a description.', wlasny: true } : Object.hasOwn(GOTOWE, id) ? { nazwa: id, opis: GOTOWE[id].opis, wlasny: false } : null; }
  pliki(id) { return this.moje.get(id)?.pliki ?? []; }
  /** Treść skilla albo jednego z jego plików. Tylko to, co jest w spisie, więc ścieżka nie wyjdzie poza folder. */
  tekst(id, plik = null) {
    if (!plik) return this.moje.get(id)?.tresc ?? (Object.hasOwn(GOTOWE, id) ? GOTOWE[id].tresc : null);
    const p = this.pliki(id).find(x => x === String(plik).replaceAll('\\', '/').replace(/^\.\//, '')); if (!p) return null;
    try { const b = fs.readFileSync(path.join(this.folder, id, p)); return b.includes(0) ? null : b.toString('utf8').slice(0, MAKS_CZYTANIA); } catch { return null; }
  }
  /** Kopiuje skill z folderu użytkownika. Oryginału nie rusza. */
  dodaj(zrodlo) {
    if (this.moje.size >= MAKS_MOICH) return { powod: 'zaDuzo' };
    let pliki, cel = null; try {
      pliki = spis(zrodlo); const glowny = pliki.find(p => GLOWNY.test(p)); if (!glowny) return { powod: 'brakPliku' };
      if (!czytajOpis(fs.readFileSync(path.join(zrodlo, glowny), 'utf8')).tresc) return { powod: 'pusty' };
      let id; do id = `m-${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`; while (fs.existsSync(path.join(this.folder, id)));
      cel = path.join(this.folder, id); for (const p of pliki) { const d = path.join(cel, p); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(zrodlo, p), d); }
      fs.writeFileSync(path.join(cel, '.info.json'), JSON.stringify({ folder: path.basename(zrodlo), dodano: Date.now() })); this.wczytaj(); return this.moje.has(id) ? { id } : { powod: 'blad' };
    } catch (e) {
      if (e.powod) return { powod: e.powod }; if (!pliki) return { powod: 'brakPliku' };
      this.log('nie dodano skilla', e.message); if (cel) try { this.schowaj(path.basename(cel)); } catch {} return { powod: 'blad' };
    }
  }
  /** Własne skille do kopii ustawień, z treścią plików. */
  spakuj() { return [...this.moje.keys()].map(id => { const gdzie = path.join(this.folder, id); return { id, pliki: Object.fromEntries([...spis(gdzie), '.info.json'].filter(p => fs.existsSync(path.join(gdzie, p))).map(p => [p, fs.readFileSync(path.join(gdzie, p)).toString('base64')])) }; }); }
  /** Dokłada skille z kopii. Te, które już są, zostają bez zmian. */
  rozpakuj(lista) {
    for (const s of lista.slice(0, MAKS_MOICH)) try {
      const wpisy = Object.entries(s?.pliki ?? {}), gdzie = path.join(this.folder, String(s?.id)); if (!/^m-[a-z0-9]{4,12}$/.test(s?.id) || fs.existsSync(gdzie) || this.moje.size >= MAKS_MOICH) continue;
      if (!wpisy.some(([p]) => GLOWNY.test(p)) || wpisy.length > MAKS_PLIKOW + 1 || wpisy.some(([p, t]) => typeof t !== 'string' || /(^|[\\/])\.\.([\\/]|$)|^[\\/]|[:\x00-\x1f]/.test(p)) || wpisy.reduce((n, [, t]) => n + t.length, 0) > MAKS_ROZMIAR * 1.4) continue;
      for (const [p, t] of wpisy) { const d = path.join(gdzie, p); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, Buffer.from(t, 'base64')); }
    } catch (e) { this.log('nie wczytano skilla z kopii', e.message); }
    this.wczytaj();
  }
  schowaj(id) { const a = path.join(this.folder, '_archive'); fs.mkdirSync(a, { recursive: true }); fs.renameSync(path.join(this.folder, id), path.join(a, `${id}-${Date.now()}`)); }
  /** Zabiera skill z listy. Pliki zostają w archiwum. */
  usun(id) { if (!this.moje.has(id)) return false; try { this.schowaj(id); } catch (e) { this.log('nie usunięto skilla', e.message); return false; } this.moje.delete(id); return true; }
}
