// Choosing a model: a pill next to the message field (this project only) and a list in the settings. Claude Code provides the names and versions.
import { DropdownMenu as M } from 'radix-ui';
import { Check, ChevronDown, ChevronRight, Cpu } from 'lucide-react';
import { useStore, openSettings, changeInProject } from '../store.ts';
import { T } from '../text.ts';
import { EFFORTS } from '../../src/appearance.ts';
import { modelName, family, findModel } from '../../src/model-names.ts';
import { clsx } from './primitives.tsx';
import type { ReactNode } from 'react';
import type { Effort } from '../../src/appearance.ts';
import type { AgentChange, AgentFields, AgentKey, ModelId, ModelInfo } from '../../src/shared/agents.ts';

/** How much this model can think. An unknown model gets the usual choice, one without thinking an empty list. */
export const modelEfforts = (id: ModelId | null | undefined, models: ModelInfo[]) => findModel(id!, models)?.efforts ??  EFFORTS.slice(0, 3);
const WINDOW = 'modal no-drag z-50 max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto rounded-2xl border border-line bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/.35)]';
const LINE = 'flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 outline-none data-highlighted:bg-tint data-[state=open]:bg-tint';
const Option = ({ v, name, description: describe }: { v: string; name: string; description?: string | undefined }) => <M.RadioItem value={v} data-model={v} className={LINE}><span className="min-w-0 flex-1"><span className="block font-medium">{name}</span>{describe && <span className="block text-[13px] leading-snug text-quiet">{describe}</span>}</span><span className="w-4 flex-none"><M.ItemIndicator><Check size={16} strokeWidth={2.6} /></M.ItemIndicator></span></M.RadioItem>;
const Submenu = ({ id, name, now, children }: { id: string; name: string; now?: string | undefined; children: ReactNode }) => <M.Sub><M.SubTrigger id={id} className={LINE}><span className="min-w-0 flex-1">{name}</span>{now && <span className="text-[13px] text-quiet">{now}</span>}<ChevronRight size={15} className="flex-none text-quiet" /></M.SubTrigger><M.Portal><M.SubContent sideOffset={6} collisionPadding={12} className={clsx(WINDOW, 'min-w-52')}>{children}</M.SubContent></M.Portal></M.Sub>;

/** What the team works on (`k` empty), or one agent in the open project. */
export function ModelPicker({ k }: { k: AgentKey | null }) {
  const models = useStore(s => s.models), roles = useStore(s => s.roles), agents = useStore(s => s.agents), lineup = useStore(s => s.state!.lineup), changes = useStore(s => s.state!.changes), isNew = useStore(s => s.active === null), key = k ?? '*', here: AgentFields = changes?.[key] ?? {};
  if (k && (!lineup.includes(k) || roles[k]!.deleted)) return null;
  const team = lineup.length > 1 ? lineup : Object.keys(roles).filter(x => !roles[x]!.deleted && !roles[x]!.custom && !roles[x]!.optionalRole), different = [...new Set(team.map(x => roles[x]!.model))];
  const template = k ? changes?.['*']?.model ?? agents[k]?.model ?? roles[k]!.modelId : null, now = here.model ?? (k ? roles[k]!.modelId : null), name = k ? roles[k]!.model : here.model ? modelName(here.model, models) : different.length > 2 ? T.differentModels : different.join(', ');
  const efforts = modelEfforts(now ?? models[0]?.id, models), full = here.effort && efforts.includes(here.effort) ? `${name} · ${T.efforts[here.effort]}` : name, current = models.filter(m => !m.older), olderModels = models.filter(m => m.older), change = (z: AgentChange) => changeInProject(key, z);
  const chooseForMe = (v: string) => { const model = v || null, knows = model && modelEfforts(model, models); change({ model, ...(here.effort && knows && !knows.includes(here.effort) && { effort: null }) }); };
  return <M.Root modal={false}><M.Trigger asChild><button type="button" id="model" title={T.changeModel(full)} aria-label={T.changeModel(full)} className="inline-flex h-[30px] min-w-[62px] items-center gap-1.5 rounded-full px-2.5 text-[13.5px] text-quiet transition-colors hover:bg-tint hover:text-ink data-[state=open]:bg-tint data-[state=open]:text-ink"><Cpu size={15} className="flex-none" /><span className="truncate">{full}</span><ChevronDown size={14} className="flex-none" /></button></M.Trigger>
    <M.Portal><M.Content id="modelMenu" side="top" align="start" sideOffset={8} collisionPadding={12} className={clsx(WINDOW, 'w-[372px] max-w-[calc(100vw-24px)]')}>
      <M.Label className="px-2.5 pt-1.5 pb-1 text-[13px] text-quiet">{k ? T.agentModelHere(roles[k]!.name) : isNew ? T.teamModelNew : T.teamModelHere}</M.Label>
      <M.RadioGroup value={here.model ?? ''} onValueChange={chooseForMe}><Option v="" name={k ? T.asInSettings : T.recommendedModels} description={k ? modelName(template!, models) : T.recommendedModelsHint} />{current.map(m => <Option key={m.id} v={m.id} name={m.name} description={T.models[family(m.id)]} />)}
        {olderModels.length > 0 && <Submenu id="olderModels" name={T.olderTitle} now={olderModels.find(m => m.id === here.model)?.name}>{olderModels.map(m => <Option key={m.id} v={m.id} name={m.name} />)}</Submenu>}</M.RadioGroup>
      <M.Separator className="mx-2.5 my-1.5 h-px bg-line" />
      {efforts.length > 0 && <Submenu id="thinkingCount" name={T.effort} now={here.effort && T.efforts[here.effort]}><M.RadioGroup value={here.effort ?? ''} onValueChange={v => change({ effort: v as Effort || null })}><Option v="" name={T.asInSettings} />{efforts.map(w => <Option key={w} v={w} name={T.efforts[w]} />)}</M.RadioGroup></Submenu>}
      <M.Item id="modelSettings" className={LINE} onSelect={() => openSettings('team', k)}>{T.allSettings}</M.Item>
      <p className="px-2.5 pt-1 pb-1.5 text-[13px] text-quiet">{T.fromNextTask}</p>
    </M.Content></M.Portal></M.Root>;
}

const Dot = ({ yes }: { yes: boolean }) => <i className={clsx('size-[18px] flex-none rounded-full transition-shadow', yes ? 'shadow-[inset_0_0_0_5.5px_var(--ink)]' : 'shadow-[inset_0_0_0_1.5px_var(--quiet)]')} />;
/** One row of a choice, with a description. A radio input lies underneath, so the keyboard works. */
interface RowProps { fieldName: string; v: string; yes: boolean; change: (v: string) => void; name: ReactNode; description?: ReactNode }
export const ProjectRow = ({ fieldName, v, yes, change, name, description: describe }: RowProps) => <label className="relative cursor-pointer"><input type="radio" name={fieldName} value={v} className="peer sr-only" checked={yes} onChange={() => change(v)} /><span className="flex items-center gap-3.5 rounded-2xl px-4 py-3 shadow-[inset_0_0_0_1px_var(--line)] transition-colors peer-checked:bg-raised peer-checked:shadow-[inset_0_0_0_1.5px_var(--ink)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:bg-tint"><Dot yes={yes} /><span className="min-w-0"><b className="block font-semibold">{name}</b>{describe && <span className="block text-[13.5px] text-quiet">{describe}</span>}</span></span></label>;
/** The list of models in the settings. `value` null means the first row: as recommended. */
interface ListProps { name?: string; label: string; value: ModelId | null | undefined; change: (v: ModelId | null) => unknown; recommendedIds: readonly [name: string, hint: string] }
export function ModelList({ name = 'model', label, value, change, recommendedIds }: ListProps) {
  const models = useStore(s => s.models), olderModels = models.filter(m => m.older), chosenOne = value && findModel(value, models)?.id, produce = (v: string) => change(v || null), row = (m: ModelInfo) => <ProjectRow key={m.id} fieldName={name} v={m.id} yes={chosenOne === m.id} change={produce} name={m.name} description={m.older ? null : T.models[family(m.id)]} />;
  return <div role="radiogroup" aria-label={label} className="grid gap-1.5"><ProjectRow fieldName={name} v="" yes={!chosenOne} change={produce} name={recommendedIds[0]} description={recommendedIds[1]} />{models.filter(m => !m.older).map(row)}
    {olderModels.length > 0 && <details className="group" open={olderModels.some(m => m.id === chosenOne) || undefined}><summary className="inline-flex items-center gap-1.5 py-1.5 text-[13.5px] text-quiet hover:text-ink"><ChevronRight size={14} className="transition-transform group-open:rotate-90" />{T.olderTitle}</summary><div className="mt-1 grid gap-1.5">{olderModels.map(row)}</div></details>}</div>;
}
