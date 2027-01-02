// Adding a skill from a GitHub link: the link, a choice when the repository has several skills, and a preview. Nothing is added before the last button.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronRight, ExternalLink, FolderGit2 } from 'lucide-react';
import { findWebSkills, addWebSkill, seeWebSkill } from '../store.ts';
import { T } from '../text.ts';
import { AgentName, Face, FIELD, Modal } from './primitives.tsx';
import type { AgentKey, WebSkill as Skill } from '../../src/shared/agents.ts';

const Buttons = ({ children }: { children: ReactNode }) => <div className="mt-5 flex flex-none flex-wrap justify-end gap-2.5">{children}</div>;

function Preview({ repo, x, again, close, k }: { repo: string; x: Skill; again: () => void; close: () => void; k: AgentKey }) {
  const t = T.webSkill, [running, setRunning] = useState(false), [error, setError] = useState<string | null>(null);
  const add = async () => { setRunning(true); setError(null); const e = await addWebSkill(k, x.path); if (e) { setError(e); setRunning(false); } else close(); };
  return <><div className="selectable mt-4 min-h-0 flex-1 overflow-y-auto pr-1" tabIndex={0} role="group" aria-label={x.name}>
    <h3 className="text-[17px] font-semibold wrap-anywhere">{x.name}</h3><p className="mt-0.5 text-pretty wrap-anywhere">{x.description || T.noDescription}</p>
    <p className="mt-2 flex flex-wrap gap-x-4 text-[13.5px] text-quiet wrap-anywhere"><span>{t.author(repo.split('/')[0]!)}</span><span>{x.license === null ? t.noLicense : t.license(x.license || t.otherLicense)}</span><span>{t.files(x.files)}</span></p>
    <ul className="mt-4 list-disc space-y-1 rounded-[18px] bg-raised py-4 pr-5 pl-9 shadow-[inset_0_0_0_1px_var(--line)]">{t.warnings.map(w => <li key={w} className="text-pretty">{w}</li>)}</ul>
    <p className="mt-4 text-pretty">{x.programs > 0 && `${t.programs(x.programs)} `}{t.commands}</p>
    <details className="group mt-4"><summary className="flex w-fit cursor-pointer items-center gap-1.5 font-medium"><ChevronRight size={16} className="transition-transform group-open:rotate-90" />{t.read}</summary><pre className="mt-2 rounded-2xl bg-raised p-4 font-sans text-[13.5px] whitespace-pre-wrap wrap-anywhere shadow-[inset_0_0_0_1px_var(--line)]">{x.content}</pre></details></div>
    {(error || x.tooLarge) && <p role="alert" className="mt-3 flex-none text-[13.5px] text-bad">{error ?? T.webSkillError.tooLarge}</p>}
    <Buttons><button type="button" className="btn mr-auto" onClick={() => seeWebSkill(x.path)}><ExternalLink size={15} />{t.see}</button><button type="button" className="btn" disabled={running} onClick={again}>{t.back}</button><button type="button" id="webSkillAdd" className="btn primary" disabled={running || x.tooLarge} onClick={add}>{running ? t.adding : t.add}</button></Buttons></>;
}

interface Found { repo: string; skills: Skill[] }
/** The button with its window. */
export function WebSkill({ k }: { k: AgentKey }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" id="addWebSkill" className="btn small" onClick={() => setOpen(true)}><FolderGit2 size={15} />{T.addWebSkill}</button><WebSkillWindow k={k} open={open} onOpenChange={setOpen} /></>;
}
/** The window alone. `k`: the agent who gets the skill. */
export function WebSkillWindow({ k, open, onOpenChange }: { k: AgentKey; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = T.webSkill, [link, setLink] = useState(''), [found, setFound] = useState<Found | null>(null), [chosen, setChosen] = useState<Skill | null>(null), [running, setRunning] = useState(false), [error, setError] = useState<string | null>(null), attempt = useRef(0);
  useEffect(() => { attempt.current++; setRunning(false); setError(null); setFound(null); setChosen(null); setLink(''); }, [open]);
  // An answer that comes after the window was closed is ignored.
  const check = async (e: FormEvent) => { e.preventDefault(); e.stopPropagation(); const n = ++attempt.current; setRunning(true); setError(null); const r = await findWebSkills(link); if (n !== attempt.current) return; setRunning(false); if (r.error) return setError(r.error); setFound(r as Found); setChosen((r as Found).skills.length === 1 ? (r as Found).skills[0]! : null); };
  const back = () => { setError(null); if (chosen && found!.skills.length > 1) setChosen(null); else { setFound(null); setChosen(null); } };
  return <Modal id="webSkill" open={open} onOpenChange={onOpenChange} title={t.title} description={chosen ? found!.repo : found ? t.choose : t.hint}>
      <p id="webSkillFor" className="mt-3 flex flex-none items-center gap-2.5"><Face k={k} state={running ? 'working' : 'waiting'} now={['looksThrough']} size={36} /><span className="min-w-0 wrap-anywhere">{t.goesTo} <AgentName k={k} /></span></p>
      {chosen ? <Preview key={chosen.path} k={k} repo={found!.repo} x={chosen} again={back} close={() => onOpenChange(false)} />
        : found ? <><ul className="mt-4 min-h-0 flex-1 overflow-y-auto">{found.skills.map(x => <li key={x.path} className="border-b border-line last:border-0"><button type="button" className="w-full rounded-xl px-2 py-3 text-left hover:bg-tint" onClick={() => setChosen(x)}><b className="block font-medium wrap-anywhere">{x.name}</b><span className="line-clamp-2 text-[13.5px] text-quiet">{x.description || T.noDescription}</span></button></li>)}</ul><Buttons><button type="button" className="btn" onClick={back}>{t.back}</button></Buttons></>
          : <form onSubmit={check} className="mt-4"><label htmlFor="webSkillLink" className="text-[13.5px] font-medium">{t.link}</label><input id="webSkillLink" className={`${FIELD} mt-1.5`} autoFocus autoComplete="off" spellCheck={false} maxLength={500} value={link} placeholder="github.com/…" aria-invalid={!!error || undefined} aria-describedby="webSkillError" onChange={e => { setLink(e.target.value); setError(null); }} /><p id="webSkillError" role="alert" className="mt-1.5 text-[13.5px] text-bad">{error}</p>
            <Buttons><button type="submit" id="webSkillCheck" className="btn primary" disabled={running || !link.trim()}>{running ? t.checking : t.check}</button></Buttons></form>}
    </Modal>;
}
