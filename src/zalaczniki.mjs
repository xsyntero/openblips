// Pliki użytkownika: teksty, tabele i PDF. Trafiają do folderu projektu jako „attachments”, a teksty zawsze w UTF-8, żeby agent widział polskie litery.
import fs from 'node:fs';
import path from 'node:path';

export const MAKS_PLIKOW = 8, MAKS_TEKST = 5e6, MAKS_PDF = 20e6, FOLDER = 'attachments';
const TEKSTY = ['txt', 'csv', 'tsv', 'md', 'json'];
/** Bajty → tekst. Program sprzed lat i Excel zapisują po polsku inaczej niż reszta świata. Null, gdy to nie jest tekst. */
function naTekst(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  if (b.includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1250').decode(b); }
}
function nazwaPliku(n, roz) {
  const baza = String(n ?? '').split(/[\\/]/).pop().slice(0, -(roz.length + 1)).normalize('NFC').replace(/[<>:"|?*\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. -]+|[. ]+$/g, '').slice(0, 60).trim() || 'file';
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(baza) ? `_${baza}` : baza;
}
export function zapiszPliki(projekt, lista) {
  const folder = path.join(projekt, FOLDER), wynik = [];
  for (const z of (Array.isArray(lista) ? lista : []).slice(0, MAKS_PLIKOW)) {
    const roz = String(z?.nazwa ?? '').split('.').pop().toLowerCase(), b = Buffer.from(z?.dane ?? []), pdf = roz === 'pdf'; if (!b.length || (!pdf && !TEKSTY.includes(roz)) || b.length > (pdf ? MAKS_PDF : MAKS_TEKST)) continue;
    const t = pdf ? null : naTekst(b); if (pdf ? !b.subarray(0, 1024).includes('%PDF-') : t === null) continue;
    fs.mkdirSync(folder, { recursive: true }); const baza = nazwaPliku(z.nazwa, roz); let nazwa = `${baza}.${roz}`, n = 1; while (fs.existsSync(path.join(folder, nazwa))) nazwa = `${baza}-${++n}.${roz}`;
    fs.writeFileSync(path.join(folder, nazwa), pdf ? b : t); const stron = pdf ? (b.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length : 0;
    wynik.push({ plik: `${FOLDER}/${nazwa}`, rozmiar: b.length, ...(pdf ? stron && { stron } : { linie: t.replace(/\r?\n$/, '').split('\n').length }) });
  }
  return wynik;
}
