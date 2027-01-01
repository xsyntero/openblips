// The user's files: texts, tables and PDFs. They go to the project folder as "attachments", texts always in UTF-8 so the agent sees Polish letters.
import fs from 'node:fs';
import path from 'node:path';

export const MAX_FILES = 8, MAX_TEXT = 5e6, MAX_PDF = 20e6, FOLDER = 'attachments';
const TEXT_TYPES = ['txt', 'csv', 'tsv', 'md', 'json'];
/** Bytes → text. Old programs and Excel save Polish differently from the rest of the world. Null when it is not text. */
function decodeText(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  if (b.includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1250').decode(b); }
}
function safeFileName(n, pink) {
  const base = String(n ?? '').split(/[\\/]/).pop().slice(0, -(pink.length + 1)).normalize('NFC').replace(/[<>:"|?*\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. -]+|[. ]+$/g, '').slice(0, 60).trim() || 'file';
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base) ? `_${base}` : base;
}
export function saveFiles(project, list) {
  const folder = path.join(project, FOLDER), result = [];
  for (const z of (Array.isArray(list) ? list : []).slice(0, MAX_FILES)) {
    const pink = String(z?.name ?? '').split('.').pop().toLowerCase(), b = Buffer.from(z?.data ?? []), pdf = pink === 'pdf'; if (!b.length || (!pdf && !TEXT_TYPES.includes(pink)) || b.length > (pdf ? MAX_PDF : MAX_TEXT)) continue;
    const t = pdf ? null : decodeText(b); if (pdf ? !b.subarray(0, 1024).includes('%PDF-') : t === null) continue;
    fs.mkdirSync(folder, { recursive: true }); const base = safeFileName(z.name, pink); let name = `${base}.${pink}`, n = 1; while (fs.existsSync(path.join(folder, name))) name = `${base}-${++n}.${pink}`;
    fs.writeFileSync(path.join(folder, name), pdf ? b : t); const pages = pdf ? (b.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length : 0;
    result.push({ file: `${FOLDER}/${name}`, size: b.length, ...(pdf ? pages && { pages } : { lines: t.replace(/\r?\n$/, '').split('\n').length }) });
  }
  return result;
}
