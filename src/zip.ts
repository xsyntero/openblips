// A copy of the project in one ZIP file. Written here and not by tar.exe from Windows, which fails on names outside the alphabet of the computer's language.
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { crc32, createDeflateRaw } from 'node:zlib';

/** The team's notes and the files added by the user are not part of the result and may be private. They stay in the copy only when the project uses them or has nothing else in it. */
export function toSkip(folder: string) {
  const exists = fs.readdirSync(folder), extras = ['attachments', 'notes'].filter(n => exists.includes(n)); if (exists.every(n => extras.includes(n) || n.startsWith('.'))) return [];
  const texts: string[] = []; const walk = (where: string, count: number) => { for (const e of fs.readdirSync(where, { withFileTypes: true })) { if (where === folder && extras.includes(e.name)) continue; const p = path.join(where, e.name); if (e.isDirectory()) { if (count < 6) walk(p, count + 1); } else if (e.isFile() && /\.(html?|css|m?js|json|md|txt|ps1|cmd|bat|py)$/i.test(e.name) && fs.statSync(p).size < 5e6) texts.push(fs.readFileSync(p, 'utf8')); } }; walk(folder, 0);
  return extras.filter(n => !texts.some(t => new RegExp(`\\b${n}[\\\\/]`, 'i').test(t) || t.includes(`'${n}'`) || t.includes(`"${n}"`)));
}
/** A file or a folder to pack. The name inside the ZIP has / between folders and, for a folder, at the end. */
interface Item { file: string; name: string; isFolder: boolean; time: Date; size: number }
/** `above`: the real places of the folders we are in, so a link that leads back to one of them does not go round forever. */
async function collect(folder: string, names: string[], prefix: string, above: string[]): Promise<Item[]> {
  const list: Item[] = [];
  for (const n of names) {
    const file = path.join(folder, n), name = prefix + n; let s: fs.Stats;
    try { s = await fs.promises.stat(file); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') continue; throw e; }     // a link that leads nowhere
    if (s.isFile()) list.push({ file, name, isFolder: false, time: s.mtime, size: s.size });
    else if (s.isDirectory()) { const real = await fs.promises.realpath(file); if (above.includes(real)) continue; list.push({ file, name: `${name}/`, isFolder: true, time: s.mtime, size: 0 }, ...await collect(file, await fs.promises.readdir(file), `${name}/`, [...above, real])); }
  }
  return list;
}

/** Numbers one after another, each in the given count of bytes, the way a ZIP file wants them. */
const bytes = (...fields: [size: 2 | 4 | 8, value: number][]) => Buffer.concat(fields.map(([size, value]) => { const b = Buffer.alloc(size); if (size === 8) b.writeBigUInt64LE(BigInt(value)); else b.writeUIntLE(value, 0, size); return b; }));
const MAX2 = 0xffff, MAX4 = 0xffffffff, UTF8_NAMES = 0x0800, DEFLATE = 8;
/** ZIP keeps local time with an accuracy of two seconds, and only the years 1980–2107. */
function dosTime(d: Date): [2, number][] { const year = d.getFullYear(); if (year < 1980) return [[2, 0], [2, 0x21]]; if (year > 2107) return [[2, 0xbf7d], [2, 0xff9f]]; return [[2, d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1], [2, year - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()]]; }

/** Sizes and places that do not fit in 4 bytes go to an extra field (Zip64), and 0xffffffff stands in their place. */
async function writeZip(items: Item[], target: string) {
  const out = await fs.promises.open(target, 'w'); let at = 0;
  const write = async (b: Buffer, where: number) => { for (let n = 0; n < b.length;) n += (await out.write(b, n, b.length - n, where + n)).bytesWritten; }, add = async (b: Buffer) => { await write(b, at); at += b.length; };
  try {
    const index: Buffer[] = [];
    for (const { file, name, isFolder, time, size: expected } of items) {
      const start = at, title = Buffer.from(name), big = expected > 0xf0000000; let crc = 0, size = 0, packed = 0;     // a file this close to 4 GB may not fit once it is packed
      const common = (large: boolean, extra: number): [2 | 4, number][] => [[2, large ? 45 : 20], [2, UTF8_NAMES], [2, isFolder ? 0 : DEFLATE], ...dosTime(time), [4, crc], [4, large ? MAX4 : packed], [4, large ? MAX4 : size], [2, title.length], [2, extra]];
      const header = () => Buffer.concat([bytes([4, 0x04034b50], ...common(big, big ? 20 : 0)), title, big ? bytes([2, 1], [2, 16], [8, size], [8, packed]) : Buffer.alloc(0)]);
      await add(header());
      if (!isFolder) {
        const before = at;
        await pipeline(fs.createReadStream(file), async function* (chunks: AsyncIterable<Buffer>) { for await (const c of chunks) { crc = crc32(c, crc); size += c.length; yield c; } }, createDeflateRaw(), async (chunks: AsyncIterable<Buffer>) => { for await (const c of chunks) await add(c); });
        packed = at - before; if (!big && Math.max(size, packed) >= MAX4) throw new Error(`the file grew while it was being packed: ${name}`);
        await write(header(), start);     // now the sizes are known
      }
      const large = big || start >= MAX4;
      index.push(bytes([4, 0x02014b50], [2, large ? 45 : 20], ...common(large, large ? 28 : 0), [2, 0], [2, 0], [2, 0], [4, isFolder ? 0x10 : 0], [4, large ? MAX4 : start]), title, ...(large ? [bytes([2, 1], [2, 24], [8, size], [8, packed], [8, start])] : []));
    }
    const start = at, count = items.length; await add(Buffer.concat(index)); const length = at - start, end = at;
    if (count >= MAX2 || end >= MAX4) await add(bytes([4, 0x06064b50], [8, 44], [2, 45], [2, 45], [4, 0], [4, 0], [8, count], [8, count], [8, length], [8, start], [4, 0x07064b50], [4, 0], [8, end], [4, 1]));
    await add(bytes([4, 0x06054b50], [2, 0], [2, 0], [2, Math.min(count, MAX2)], [2, Math.min(count, MAX2)], [4, Math.min(length, MAX4)], [4, Math.min(start, MAX4)], [2, 0]));
  } finally { await out.close(); }
}
export async function saveZip(folder: string, target: string) {
  const without = toSkip(folder), what = fs.readdirSync(folder).filter(n => !without.includes(n)); if (!what.length) throw new Error('empty project');
  const items = await collect(folder, what, '', [await fs.promises.realpath(folder)]), tmp = `${target}.nowy.zip`;
  try { await writeZip(items, tmp); fs.renameSync(tmp, target); }
  catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}
