// Model names. Nothing from Node here, because both the main process and the window use it.
import type { ModelId, ModelInfo } from './shared/agents.ts';
export const family = (id: unknown) => (String(id).match(/fable|opus|sonnet|haiku/)?.[0] ?? 'another') as 'fable' | 'opus' | 'sonnet' | 'haiku' | 'another';
export const capitalize = (t: string) => t[0]!.toUpperCase() + t.slice(1);
/** "claude-opus-5-5" → "Opus 5.5". For models missing from the list. */
export const nameFromId = (id: ModelId) => { const r = family(id); return r === 'another' ? id : [capitalize(r), id.match(/-(\d{1,2}(?:-\d{1,2})?)(?:-\d{6,})?(?:\[|$)/)?.[1]!.replace('-', '.')].filter(Boolean).join(' '); };
export const findModel = (id: ModelId, list: ModelInfo[]) => list.find(m => m.id === id) ?? list.find(m => m.fullId === id);
export const modelName = (id: ModelId, list: ModelInfo[]) => findModel(id, list)?.name ?? nameFromId(id);
