// The whole team on the new project screen. The agents come in one after another, and their eyes follow the pointer, or the message field while the user types.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useStore } from '../store.ts';
import { play, still } from '../motion.ts';
import { Face } from './primitives.tsx';
import { ChatLink } from './team.tsx';

/** How far the eyes go, in units of the drawing, and from how many pixels away they go all the way. */
const ASIDE = 9, UP = 8, FAR = 120;
const SIZE = 54, GAP = 16;

export function Crowd() {
  const roles = useStore(s => s.roles), list = Object.keys(roles).filter(k => !roles[k]!.deleted), inRow = Math.ceil(list.length / Math.ceil(list.length / 9)), box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { [...box.current!.children].forEach((e, i) => play(e, [{ transform: 'translateY(26px) scale(.6)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i % inRow * 24 + Math.floor(i / inRow) * 50 })); }, []);
  useEffect(() => {
    const crowd = box.current!, area = crowd.closest<HTMLElement>('#middle')!; let eyes: { e: SVGGElement; x: number; y: number }[] | null = null, frame = 0, at = { x: 0, y: 0 };
    // At most once a frame, and only when something moved. Where the faces stand is measured again only after the layout has changed.
    const draw = () => {
      frame = 0; eyes ??= [...crowd.querySelectorAll('.blip')].map(b => { const r = b.getBoundingClientRect(); return { e: b.querySelector<SVGGElement>('.blip-eyes')!, x: r.left + r.width / 2, y: r.top + r.height * .62 }; });
      for (const { e, x, y } of eyes) { const dx = at.x - x, dy = at.y - y, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / FAR); e.style.transform = `translate(${(dx / d * ASIDE * f).toFixed(1)}px,${(dy / d * UP * f).toFixed(1)}px)`; }
    };
    // Under another screen or the settings nobody looks.
    const look = (x: number, y: number) => { if (still() || crowd.closest('[inert]')) return; at = { x, y }; frame ||= requestAnimationFrame(draw); }, moved = () => { eyes = null; };
    const pointer = (e: PointerEvent) => look(e.clientX, e.clientY), away = () => { cancelAnimationFrame(frame); frame = 0; for (const e of crowd.querySelectorAll<SVGGElement>('.blip-eyes')) e.style.transform = ''; }, typing = (e: Event) => { const f = (e.target as HTMLElement).id === 'field' && (e.target as HTMLElement).getBoundingClientRect(); if (f) look(f.left + f.width / 3, f.top + 12); };
    const settled = setTimeout(moved, 700), o = new ResizeObserver(moved); o.observe(area); o.observe(crowd); area.addEventListener('pointermove', pointer); area.addEventListener('pointerleave', away); area.addEventListener('input', typing); area.addEventListener('scroll', moved, true);
    return () => { clearTimeout(settled); cancelAnimationFrame(frame); o.disconnect(); area.removeEventListener('pointermove', pointer); area.removeEventListener('pointerleave', away); area.removeEventListener('input', typing); area.removeEventListener('scroll', moved, true); };
  }, [list.length]);
  return <div ref={box} className="crowd mx-auto mb-5.5 flex flex-wrap justify-center gap-x-4 gap-y-2.5 low:mb-2.5 low:[zoom:.72]" style={{ maxWidth: inRow * (SIZE + GAP) }}>{list.map(k => <ChatLink key={k} k={k} className="rounded-2xl transition-[translate] hover:-translate-y-1"><Face k={k} size={SIZE} className="align-bottom" /></ChatLink>)}</div>;
}
