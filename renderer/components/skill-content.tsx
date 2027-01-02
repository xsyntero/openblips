// What a skill says, in a window of its own: from the agent's settings and from the screen "Skills".
import { useEffect, useState } from 'react';
import { skillContent } from '../store.ts';
import { T } from '../text.ts';
import { Modal } from './primitives.tsx';
import type { OwnSkill } from '../../src/shared/agents.ts';

export type AnySkill = Pick<OwnSkill, 'id' | 'name' | 'description'> & Partial<OwnSkill>;
export function SkillContent({ x, close }: { x: AnySkill | null; close: () => void }) {
  const [content, setContent] = useState<string | null>(null), id = x?.id;
  useEffect(() => { let live = true; setContent(null); if (id) skillContent(id).then(c => { if (live) setContent(c); }); return () => { live = false; }; }, [id]);
  return <Modal id="skillContent" open={!!x} onOpenChange={o => !o && close()} title={x?.name} description={x?.description || T.noDescription}><pre tabIndex={0} className="selectable mt-4 min-h-0 overflow-y-auto rounded-2xl bg-raised p-4 font-sans text-[13.5px] whitespace-pre-wrap shadow-[inset_0_0_0_1px_var(--line)]">{content}</pre></Modal>;
}
