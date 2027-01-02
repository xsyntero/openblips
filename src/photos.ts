// The user's photos. The window makes them smaller and turns them into WebP (without data about the place and the camera); here they are only checked and saved in the project folder.
import fs from 'node:fs';
import path from 'node:path';
import type { NewPhoto } from './shared/ipc.ts';

/** A photo saved in the project folder. `mini`: a thumbnail for the conversation. */
export interface SavedPhoto { file: string; width: number; height: number; mini: string | null }

export const MAX_PHOTOS = 8, MAX_BYTES = 8e6;
const webp = (d: Buffer) => d.length > 16 && d.toString('latin1', 0, 4) === 'RIFF' && d.toString('latin1', 8, 12) === 'WEBP', number = (n: unknown) => Math.min(10000, Math.max(1, Math.round(Number(n)) || 1));
export function savePhotos(project: string, list: NewPhoto[] | undefined) {
  const folder = path.join(project, 'photos'), result: SavedPhoto[] = [];
  for (const z of (Array.isArray(list) ? list : []).slice(0, MAX_PHOTOS)) {
    const data = Buffer.from(z?.data ?? []); if (!webp(data) || data.length > MAX_BYTES) continue;
    const base = String(z.name ?? '').replace(/\.[^.]*$/, '').toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';
    fs.mkdirSync(folder, { recursive: true }); let name = `${base}.webp`, n = 1; while (fs.existsSync(path.join(folder, name))) name = `${base}-${++n}.webp`;
    fs.writeFileSync(path.join(folder, name), data);
    result.push({ file: `photos/${name}`, width: number(z.width), height: number(z.height), mini: /^data:image\/webp;base64,[A-Za-z0-9+/=]{1,80000}$/.test(z.mini!) ? z.mini! : null });
  }
  return result;
}
