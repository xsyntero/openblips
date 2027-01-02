// Searching projects: in names and in what was written in conversations. Ignores letter case and accents.
import type { AnyEntry } from './shared/conversation.ts';

const ACCENTS = /[̀-ͯ]/g;
/** Letter by letter, so that positions in the text stay the same. */
export const simplify = (t: unknown) => [...String(t ?? '')].map(z => { const p = z.toLowerCase().replace('ł', 'l').normalize('NFD').replace(ACCENTS, ''); return p.length === z.length ? p : z; }).join('');
const oneLine = (t: unknown) => String(t ?? '').replace(/\s+/g, ' ');
/** A piece of the conversation with the searched word, newest message first. Null when it is not there. */
export function fragment(entries: AnyEntry[], wantedText: string) {
  const q = simplify(oneLine(wantedText).trim()); if (q.length < 2) return null;
  for (const w of [...entries].reverse()) {
    if (!['user', 'message', 'final', 'handover'].includes(w.t)) continue;
    for (const t of [w.text, w.title, w.summary].map(oneLine)) { const i = simplify(t).indexOf(q); if (i < 0) continue; const from = i < 28 ? 0 : t.lastIndexOf(' ', i - 18) + 1, snippet = t.slice(from, from + 110); return `${from ? '…' : ''}${snippet}${from + 110 < t.length ? '…' : ''}`; }
  }
  return null;
}
