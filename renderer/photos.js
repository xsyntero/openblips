// Plik tekstowy, tabela albo PDF idzie dalej bez zmian. Zdjęcie z dysku, schowka albo upuszczone → mniejszy WebP i miniatura. Przerysowanie usuwa z pliku dane o miejscu i aparacie.
const BOK = 2000, MINI = 260;
async function rysuj(bmp, bok, jakosc) {
  const s = Math.min(1, bok / Math.max(bmp.width, bmp.height)), c = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * s)), Math.max(1, Math.round(bmp.height * s)));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
  return { blob: await c.convertToBlob({ type: 'image/webp', quality: jakosc }), szer: c.width, wys: c.height };
}
const jakoTekst = b => new Promise((ok, nie) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = nie; r.readAsDataURL(b); });
let nr = 0;
export const PLIKI = ['txt', 'csv', 'tsv', 'md', 'json', 'pdf'], rozszerzenie = n => String(n).split('.').pop().toLowerCase();
async function zwykly(plik) {
  if (!plik.size || plik.size > (rozszerzenie(plik.name) === 'pdf' ? 20e6 : 5e6)) throw new Error('rozmiar');
  return { id: ++nr, nazwa: plik.name, dane: new Uint8Array(await plik.arrayBuffer()), rozmiar: plik.size };
}
export async function przygotuj(plik) {
  if (PLIKI.includes(rozszerzenie(plik.name))) return zwykly(plik);
  const bmp = await createImageBitmap(plik, { imageOrientation: 'from-image' });
  try { const duze = await rysuj(bmp, BOK, .86), male = await rysuj(bmp, MINI, .72); return { id: ++nr, nazwa: plik.name || 'photo.png', dane: new Uint8Array(await duze.blob.arrayBuffer()), szer: duze.szer, wys: duze.wys, mini: await jakoTekst(male.blob) }; }
  finally { bmp.close(); }
}
