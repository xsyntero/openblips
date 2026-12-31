// Zdjęcia użytkownika. Okno zmniejsza je i zamienia na WebP (bez danych o miejscu i aparacie), tutaj tylko sprawdzenie i zapis w folderze projektu.
import fs from 'node:fs';
import path from 'node:path';

export const MAKS_ZDJEC = 8, MAKS_BAJTOW = 8e6;
const webp = d => d.length > 16 && d.toString('latin1', 0, 4) === 'RIFF' && d.toString('latin1', 8, 12) === 'WEBP', liczba = n => Math.min(10000, Math.max(1, Math.round(Number(n)) || 1));
export function zapiszZdjecia(projekt, lista) {
  const folder = path.join(projekt, 'photos'), wynik = [];
  for (const z of (Array.isArray(lista) ? lista : []).slice(0, MAKS_ZDJEC)) {
    const dane = Buffer.from(z?.dane ?? []); if (!webp(dane) || dane.length > MAKS_BAJTOW) continue;
    const baza = String(z.nazwa ?? '').replace(/\.[^.]*$/, '').toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';
    fs.mkdirSync(folder, { recursive: true }); let nazwa = `${baza}.webp`, n = 1; while (fs.existsSync(path.join(folder, nazwa))) nazwa = `${baza}-${++n}.webp`;
    fs.writeFileSync(path.join(folder, nazwa), dane);
    wynik.push({ plik: `photos/${nazwa}`, szer: liczba(z.szer), wys: liczba(z.wys), mini: /^data:image\/webp;base64,[A-Za-z0-9+/=]{1,80000}$/.test(z.mini) ? z.mini : null });
  }
  return wynik;
}
