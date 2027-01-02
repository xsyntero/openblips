// Questions that split apart when one opens. Adapted from "Card Split Accordion" by Watermelon UI.
import { useState } from 'react'; import { motion } from 'motion/react'; import { ChevronDown } from 'lucide-react';
import { island } from './island.tsx';
const SPRING = { type: 'spring', stiffness: 600, damping: 50, mass: 1 } as const;
/** `icon` and `answer` are the page's own HTML. */
interface Question { title: string | undefined; icon: string | undefined; answer: string; open: boolean }
interface Data { items: Question[]; Level: 'h2' | 'h3' | 'h4' | 'h5' }
function Faq({ id, items, Level }: Data & { id: string }) {
  const [open, setOpen] = useState(items.findIndex(i => i.open)), last = items.length - 1;
  return <ul>{items.map((q, i) => { const on = i === open, above = i === 0 || on || i === open + 1 && open >= 0, below = i === last || on || i === open - 1, a = above ? 20 : 0, b = below ? 20 : 0;
    return <motion.li layout="position" transition={SPRING} key={i}><motion.div initial={false} animate={{ borderTopLeftRadius: a, borderTopRightRadius: a, borderBottomLeftRadius: b, borderBottomRightRadius: b, marginTop: on && i > 0 ? 10 : 0, marginBottom: on && i < last ? 10 : 0 }} transition={SPRING} className="box" style={{ borderTopWidth: above ? 1 : 0 }}>
      <Level><button type="button" aria-expanded={on} aria-controls={`${id}-${i}`} id={`${id}-q${i}`} onClick={() => setOpen(on ? -1 : i)}>{q.icon && <span className="icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: q.icon }} />}<span className="title">{q.title}</span><motion.span initial={false} animate={{ rotate: on ? 180 : 0 }} transition={SPRING} className="arrow"><ChevronDown size={24} aria-hidden="true" /></motion.span></button></Level>
      <motion.div id={`${id}-${i}`} role="region" aria-labelledby={`${id}-q${i}`} inert={!on} initial={false} animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }} transition={SPRING} className="fold"><div className="answer" dangerouslySetInnerHTML={{ __html: q.answer }} /></motion.div></motion.div></motion.li>; })}</ul>;
}
island('faq', (el): Data => {
  const items = [...el.querySelectorAll('details')].map(d => { const s = d.querySelector('summary'), body = d.cloneNode(true) as HTMLDetailsElement, head = body.querySelector('summary'), icon = head?.querySelector('svg'); icon?.remove(); head?.remove(); return { title: s?.textContent.replace(/\s+/g, ' ').trim(), icon: icon?.outerHTML, answer: body.innerHTML, open: d.open }; });
  if (items.length < 2 || items.some(i => !i.title)) throw new Error('every question is a <details> with a <summary>, and there are at least two'); return { items, Level: /^h[2-5]$/.test(el.dataset.level!) ? el.dataset.level as 'h2' : 'h3' };
}, Faq, `.faq{width:100%}.box{overflow:hidden;background:var(--surface);border:1px solid var(--line)}.fx button{display:flex;width:100%;align-items:center;gap:14px;min-height:56px;padding:13px 18px;text-align:start}.fx button:focus-visible{outline-offset:-4px;border-radius:18px}.title{flex:1;font-size:18px;font-weight:600;line-height:1.3}.icon svg{width:24px;height:24px}.arrow{color:var(--soft)}
.fold{overflow:hidden}.answer{padding:0 18px 20px;max-width:68ch;color:var(--soft);font-size:17px;line-height:1.5}.answer>*+*{margin-top:.7em}.fx .answer ul{list-style:disc;padding-inline-start:1.3em}.answer a{color:var(--ink)}`);
