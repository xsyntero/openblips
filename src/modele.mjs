// Modele, które Claude Code ma dla konta użytkownika. Pytamy go o listę przy starcie (bez zużywania limitu) i pamiętamy ostatnią odpowiedź.
import fs from 'node:fs';
import { WYSILKI } from './wyglad.mjs';

/** Identyfikatory, które wolno zapisać i przekazać dalej: krótkie nazwy zawsze najnowszych modeli albo dokładna wersja. */
export const poprawny = id => typeof id === 'string' && /^(opus|sonnet|haiku|claude-[a-z0-9-]{3,60}(\[1m\])?)$/.test(id);
export const rodzina = id => String(id).match(/fable|opus|sonnet|haiku/)?.[0] ?? 'inny';
const duza = t => t[0].toUpperCase() + t.slice(1);
/** „claude-opus-5-5” → „Opus 5.5”. Dla modeli, których nie ma na liście. */
const zNazwy = id => { const r = rodzina(id); return r === 'inny' ? id : [duza(r), id.match(/-(\d{1,2}(?:-\d{1,2})?)(?:-\d{6,})?(?:\[|$)/)?.[1].replace('-', '.')].filter(Boolean).join(' '); };
const ZAPAS = ['opus', 'sonnet', 'haiku'].map(id => ({ id, nazwa: duza(id), pelne: id, starszy: false, wysilki: WYSILKI }));
const KOLEJ = ['fable', 'opus', 'sonnet', 'haiku', 'inny'];

/** Odpowiedź Claude Code → lista dla okna. Najpierw bieżące, od najmocniejszego, potem starsze wersje. */
export function uporzadkuj(odp) {
  const l = (Array.isArray(odp) ? odp : []).filter(m => m && m.value !== 'default' && poprawny(m.value)).map(m => ({ id: m.value, nazwa: String(m.displayName || zNazwy(m.value)).slice(0, 40), pelne: poprawny(m.resolvedModel) ? m.resolvedModel : m.value, starszy: m.overflow === true, wysilki: WYSILKI.filter(w => m.supportedEffortLevels?.includes(w)) }));
  return [...l.filter(m => !m.starszy).sort((a, b) => KOLEJ.indexOf(rodzina(a.id)) - KOLEJ.indexOf(rodzina(b.id))), ...l.filter(m => m.starszy)];
}
export const nazwaModelu = (id, lista) => (lista.find(m => m.id === id) ?? lista.find(m => m.pelne === id))?.nazwa ?? zNazwy(id);

/** Pyta oficjalny program o modele i od razu go zamyka. Żadna wiadomość do modelu nie wychodzi. */
async function zClaudeCode(claude, folder) {
  const { query } = await import('@anthropic-ai/claude-agent-sdk'), ac = new AbortController(), nic = (async function* () { await new Promise(r => ac.signal.addEventListener('abort', r, { once: true })); })();
  const q = query({ prompt: nic, options: { cwd: folder, settingSources: [], strictMcpConfig: true, skills: [], tools: [], pathToClaudeCodeExecutable: claude, abortController: ac } });
  let zegar; try { return await Promise.race([q.supportedModels(), new Promise((_, nie) => { zegar = setTimeout(() => nie(new Error('Claude Code nie odpowiada')), 20000); })]); } finally { clearTimeout(zegar); ac.abort(); }
}

export class Modele {
  constructor(plik, { log = () => {}, pytaj = zClaudeCode, folder } = {}) {
    Object.assign(this, { plik, log, pytaj, folder }); this.pobrane = null;
    try { const d = JSON.parse(fs.readFileSync(plik, 'utf8')); const l = uporzadkuj(d.odp); if (l.length) this.pobrane = l; } catch {}
  }
  lista() { return this.pobrane ?? ZAPAS; }
  /** Same identyfikatory albo null, gdy jeszcze nie wiadomo, co ma to konto. */
  znane() { return this.pobrane?.flatMap(m => [m.id, m.pelne]) ?? null; }
  async odswiez(claude) {
    if (!claude) return false;
    try {
      const odp = await this.pytaj(claude, this.folder), l = uporzadkuj(odp); if (!l.length) return false;
      this.pobrane = l; fs.writeFileSync(this.plik, JSON.stringify({ kiedy: Date.now(), odp })); return true;
    } catch (e) { this.log('nie pobrano listy modeli', e.message); return false; }
  }
}
