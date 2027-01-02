// The models Claude Code has for the user's account. We ask for the list at start (without using the limit) and remember the last answer.
import fs from 'node:fs';
import { readModels } from './legacy-format.ts';
import { EFFORTS } from './appearance.ts';
import { capitalize, family, nameFromId } from './model-names.ts';
import type { ModelId, ModelInfo } from './shared/agents.ts';
import type { Log } from './shared/common.ts';
export { modelName, family } from './model-names.ts';

/** One model in Claude Code's answer, before it is checked. */
interface Offered { value: string; displayName?: string; resolvedModel?: string; overflow?: boolean; supportedEffortLevels?: readonly string[] }
type Ask = (claude: string, folder: string) => Promise<unknown>;

/** Identifiers that may be saved and passed on: short names of the always newest models or an exact version. */
export const isValid = (id: unknown): id is ModelId => typeof id === 'string' && /^(fable|opus|sonnet|haiku|claude-[a-z0-9-]{3,60}(\[1m\])?)$/.test(id);
const FALLBACK: ModelInfo[] = ['opus', 'sonnet', 'haiku'].map(id => ({ id, name: capitalize(id), fullId: id, older: false, efforts: EFFORTS }));
const ORDER = ['fable', 'opus', 'sonnet', 'haiku', 'another'];

/** Claude Code's answer → a list for the window. Current ones first, strongest first, then older versions. */
export function sortModels(answer: unknown): ModelInfo[] {
  const l = ((Array.isArray(answer) ? answer : []) as Offered[]).filter(m => m && m.value !== 'default' && isValid(m.value)).map(m => ({ id: m.value, name: String(m.displayName || nameFromId(m.value)).slice(0, 40), fullId: isValid(m.resolvedModel) ? m.resolvedModel : m.value, older: m.overflow === true, efforts: EFFORTS.filter(w => m.supportedEffortLevels?.includes(w)) }));
  return [...l.filter(m => !m.older).sort((a, b) => ORDER.indexOf(family(a.id)) - ORDER.indexOf(family(b.id))), ...l.filter(m => m.older)];
}

/** Asks the official program about the models and closes it at once. No message goes to a model. */
async function fromClaudeCode(claude: string, folder: string): Promise<unknown> {
  const { query } = await import('@anthropic-ai/claude-agent-sdk'), ac = new AbortController(), nothing = (async function* () { await new Promise(r => ac.signal.addEventListener('abort', r, { once: true })); })();
  const q = query({ prompt: nothing, options: { cwd: folder, settingSources: [], strictMcpConfig: true, skills: [], tools: [], pathToClaudeCodeExecutable: claude, abortController: ac } });
  let clock: NodeJS.Timeout | undefined; try { return await Promise.race([q.supportedModels(), new Promise((_, no) => { clock = setTimeout(() => no(new Error('Claude Code nie odpowiada')), 20000); })]); } finally { clearTimeout(clock); ac.abort(); }
}

export class Models {
  declare file: string; declare log: Log; declare ask: Ask; declare folder: string; declare fetched: ModelInfo[] | null;
  constructor(file: string, { log = () => {}, ask = fromClaudeCode, folder }: { log?: Log; ask?: Ask; folder?: string } = {}) {
    Object.assign(this, { file, log, ask, folder }); this.fetched = null;
    try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); const l = sortModels(readModels(d).answer); if (l.length) this.fetched = l; } catch {}
  }
  list() { return this.fetched ?? FALLBACK; }
  /** Only the identifiers, or null when we don't know yet what this account has. */
  known() { return this.fetched?.flatMap(m => [m.id, m.fullId]) ?? null; }
  async refresh(claude: string | null) {
    if (!claude) return false;
    try {
      const answer = await this.ask(claude, this.folder), l = sortModels(answer); if (!l.length) return false;
      this.fetched = l; fs.writeFileSync(this.file, JSON.stringify({ when: Date.now(), answer })); return true;
    } catch (e) { this.log('list of models not fetched', (e as Error).message); return false; }
  }
}
