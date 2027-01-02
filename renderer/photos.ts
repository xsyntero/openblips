// A text file, a table or a PDF goes on unchanged. A photo from the disk, the clipboard or dropped → a smaller WebP and a thumbnail. Redrawing removes the data about the place and the camera from the file.
import type { Photo } from './types.ts';

const MAX_SIDE = 2000, MINI = 260;
async function draw(bmp: ImageBitmap, side: number, quality: number) {
  const s = Math.min(1, side / Math.max(bmp.width, bmp.height)), c = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * s)), Math.max(1, Math.round(bmp.height * s)));
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
  return { blob: await c.convertToBlob({ type: 'image/webp', quality: quality }), width: c.width, height: c.height };
}
const toDataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b); });
let nr = 0;
export const FILE_TYPES = ['txt', 'csv', 'tsv', 'md', 'json', 'pdf'], extension = (n: string) => String(n).split('.').pop()!.toLowerCase();
async function plainFile(file: File): Promise<Photo> {
  if (!file.size || file.size > (extension(file.name) === 'pdf' ? 20e6 : 5e6)) throw new Error('size');
  return { id: ++nr, name: file.name, data: new Uint8Array(await file.arrayBuffer()), size: file.size };
}
export async function prepare(file: File): Promise<Photo> {
  if (FILE_TYPES.includes(extension(file.name))) return plainFile(file);
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try { const large = await draw(bmp, MAX_SIDE, .86), smallCopy = await draw(bmp, MINI, .72); return { id: ++nr, name: file.name || 'photo.png', data: new Uint8Array(await large.blob.arrayBuffer()), width: large.width, height: large.height, mini: await toDataUrl(smallCopy.blob) }; }
  finally { bmp.close(); }
}
