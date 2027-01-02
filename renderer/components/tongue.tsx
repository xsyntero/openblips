// What marks the chosen row in the sidebar: the tongue of the island and the ball of the mark. Shared by the sections and the settings.
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { play } from '../motion.ts';

/** The island reaches out to the chosen row. `out` tucks it back in when nothing here is chosen. */
export const Tongue = ({ at, out = false }: { at: number; out?: boolean }) => <span className="tongue of-section" data-out={out || undefined} style={{ '--at': at } as CSSProperties} aria-hidden="true" />;
/** The ball of the mark hops between the rows: it squashes, flies and lands. */
export function Ball({ at }: { at: number }) {
  const r = useRef<HTMLSpanElement>(null), before = useRef(at);
  useLayoutEffect(() => {
    const from = before.current; before.current = at; if (from === at) return; const y = (n: number) => `translateY(calc(${n} * var(--sec)))`, far = Math.abs(at - from), past = at < from ? -.1 : .1;
    const a = play(r.current, [{ transform: `${y(from)} scale(1)` }, { transform: `${y(from)} scale(1.35,.6)`, offset: .16, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: `${y(from + (at - from) * .55)} scale(.78,1.4)`, offset: .48, easing: 'cubic-bezier(.3,.4,.5,1)' }, { transform: `${y(at + past)} scale(1.3,.62)`, offset: .74 }, { transform: `${y(at)} scale(.92,1.1)`, offset: .88 }, { transform: `${y(at)} scale(1)` }], { duration: 360 + far * 40, easing: 'linear' });
    return () => a?.cancel();
  }, [at]);
  return <span ref={r} className="ball" style={{ transform: `translateY(calc(${at} * var(--sec)))` }} aria-hidden="true" />;
}
