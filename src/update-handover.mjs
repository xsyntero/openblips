// Aktualizacja bez znikania okna. Windows nie podmieni działającego programu, więc na czas instalacji ekran przejmuje kopia aplikacji
// uruchomiona z folderu tymczasowego (src/update-window.mjs). Nowa wersja otwiera się w tym samym miejscu i dopiero wtedy kopia znika.
// Gdy coś tu zawiedzie, aktualizacja idzie dalej zwyczajnie: okno znika na czas instalacji i wraca.
import { app } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'original-fs';     // zwykłe „fs” w Electronie traktuje app.asar jak folder: nie skopiuje go i nie usunie
import path from 'node:path';
import v8 from 'node:v8';

const spij = ms => new Promise(r => setTimeout(r, ms)), SWIEZE = 15 * 60 * 1000;
const ZBEDNE = /^(LICENSE|NOTICE|Uninstall|dxcompiler\.dll$)/i;     // do pokazania jednej animacji niepotrzebne

/** Ustawia okno co do piksela. Przy skali ekranu innej niż 100% Electron dodaje oknu z ukrytą belką kilka pikseli, a okno rosłoby po każdej aktualizacji. */
export function ustawMiejsce(okno, b) {
  let { width, height } = b;
  for (let i = 0; i < 6; i++) { okno.setBounds({ ...b, width, height }); const g = okno.getBounds(); if (g.width <= b.width && g.height <= b.height) return; if (g.width > b.width) width--; if (g.height > b.height) height--; }
}

export class Przesiadka {
  constructor({ korzen, most, log }) { this.plik = path.join(korzen, 'po-aktualizacji.bin'); this.most = most; this.log = log; }
  /** Zapisuje, gdzie użytkownik był. Niewysłany tekst i zdjęcia też, bo okno zaraz zniknie. */
  zapamietaj(stan) { fs.writeFileSync(`${this.plik}.nowy`, v8.serialize({ ...stan, kiedy: Date.now() })); fs.renameSync(`${this.plik}.nowy`, this.plik); }
  zapomnij() { fs.rmSync(this.plik, { force: true }); }
  /** Czyta zapis jeden raz. `swieze` mówi, że to start zaraz po aktualizacji, `udana`, że wersja naprawdę się zmieniła. */
  odbierz(wersja) {
    let d; try { d = v8.deserialize(fs.readFileSync(this.plik)); } catch { return null; } finally { try { this.zapomnij(); } catch {} }
    if (!d || typeof d !== 'object') return null; return { ...d, swieze: Math.abs(Date.now() - d.kiedy) < SWIEZE, udana: wersja !== d.z };
  }
  /** Kopiuje aplikację do folderu tymczasowego i otwiera okno zastępcze. Zwraca true, gdy już je widać. */
  async otworz(dane) {
    if (!app.isPackaged) return false; const skad = path.dirname(process.execPath), t0 = Date.now();
    try {
      this.trwa = true; await this.sprzata?.catch(() => {}); await this.usun(2); await fs.promises.mkdir(path.join(this.most, 'resources'), { recursive: true });
      const pliki = (await fs.promises.readdir(skad, { withFileTypes: true })).filter(p => p.isFile() && !ZBEDNE.test(p.name)).map(p => p.name), exe = path.basename(process.execPath);
      // Inna nazwa programu, bo instalator zamyka wszystko, co nazywa się tak jak aplikacja.
      await Promise.all([...pliki.map(n => fs.promises.copyFile(path.join(skad, n), path.join(this.most, n === exe ? 'OpenBlips-update.exe' : n))), fs.promises.cp(path.join(skad, 'locales'), path.join(this.most, 'locales'), { recursive: true }),
        fs.promises.copyFile(path.join(process.resourcesPath, 'app.asar'), path.join(this.most, 'resources', 'app.asar'))]);
      fs.writeFileSync(path.join(this.most, 'dane.json'), JSON.stringify({ ...dane, exe: process.execPath })); const skopiowane = Date.now() - t0;
      this.proces = spawn(path.join(this.most, 'OpenBlips-update.exe'), [`--most=${this.most}`], { cwd: this.most, detached: true, stdio: 'ignore' }); let padl = false; this.proces.on('error', () => { padl = true; }); this.proces.on('exit', () => { padl = true; }); this.proces.unref();
      for (const kres = Date.now() + 20000; Date.now() < kres && !padl; await spij(50)) if (this.jest('widac')) { this.log('okno zastępcze widać', `kopia ${skopiowane} ms, razem ${Date.now() - t0} ms`); return true; }
      throw new Error(padl ? 'zamknęło się' : 'nie pokazało się na czas');
    } catch (e) { this.log('okno zastępcze nie działa', e.message); this.zamknij(); return false; }
  }
  zamknij() { this.trwa = false; try { this.proces?.kill(); } catch {} }
  jest(znak) { return fs.existsSync(path.join(this.most, znak)); }
  /** Nowa wersja jest już na ekranie, więc okno zastępcze może zniknąć. */
  jestem() { try { if (fs.existsSync(this.most)) fs.writeFileSync(path.join(this.most, 'nowa'), ''); } catch {} }
  /** Usuwa folder tymczasowy. Nigdy podczas aktualizacji i nigdy dwa razy naraz. */
  sprzatnij() { if (this.trwa) return Promise.resolve(); return this.sprzata ??= this.usun().finally(() => { this.sprzata = null; }); }
  /** Przed aktualizacją próbuje krótko, bo ktoś na nią patrzy. Potem może czekać dłużej, aż system zwolni pliki. */
  usun(proby = 10) { return fs.promises.rm(this.most, { recursive: true, force: true, maxRetries: proby, retryDelay: 200 }); }
}
