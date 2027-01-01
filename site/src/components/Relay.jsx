import { useEffect, useRef, useState } from 'react';
import { colorOf } from '../looks.js';
import { useMotion } from '../motion.js';
import { CREW, STEPS } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';
import { Sheet } from './Sheet.jsx';

/** The same condition as in styles.css (.relay). Anywhere else the four tracks stand open, one under another. */
const PINNED = '(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)';
const LAST = CREW.length - 1;

/** The track the scroll position points at. The HTML from the server has the last one, with all the work done. */
const useActive = ref => {
  const [active, setActive] = useState(LAST);
  useEffect(() => {
    const pinned = matchMedia(PINNED);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const { top, height } = ref.current.getBoundingClientRect();
      const progress = Math.max(0, -top / (height - innerHeight));
      setActive(pinned.matches ? Math.min(LAST, Math.floor(progress * CREW.length)) : LAST);
    };
    const later = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', later); removeEventListener('resize', later); };
  }, [ref]);
  return active;
};

/** Four agents as tall heads, each with its sign above. The open one holds the work at its stage, the others look around.
 *  On a computer the section stays on the screen while scrolling opens one track after another. */
export const Relay = ({ t, roles, lang }) => {
  const pin = useRef(null), active = useActive(pin), { seen } = useMotion(pin);
  const open = i => {
    const { top, height } = pin.current.getBoundingClientRect();
    scrollTo({ top: scrollY + top + (height - innerHeight) * (i + .5) / CREW.length, behavior: 'smooth' });
  };
  const arrows = (event, i) => {
    const to = i + ({ ArrowRight: 1, ArrowLeft: -1 }[event.key] ?? 0);
    if (to === i || !CREW[to]) return;
    event.preventDefault();
    event.currentTarget.closest('ol').querySelectorAll('button')[to].focus({ preventScroll: true });
    open(to);
  };
  return <section id="how" className="relay" data-light={`${colorOf(CREW[active])} ${.2 + active * .2} .5 .8`}>
    <div className="relay-pin" ref={pin}>
      <div className="relay-stage">
        <h2 className="wrap">{t.title}</h2>
        <ol className="relay-tracks">{CREW.map((role, i) => <li key={role} className="track" data-role={role} data-open={i === active || undefined} style={{ '--a': colorOf(role) }}>
          <div className="track-sign" aria-hidden="true"><AgentBlip role={role} size="100%" mood={i === active ? STEPS[i].mood : 'waiting'} alive={i === active && seen} /></div>
          <div className="track-face" aria-hidden="true">
            <div className="track-eyes"><AgentBlip role={role} size="100%" mood={i < active ? 'done' : 'waiting'} gaze /></div>
            {/* Until its turn a track has the work as the previous agent left it. */}
            <div className="track-work"><Sheet stage={i <= active ? i + 1 : i} lang={lang} /></div>
          </div>
          <div className="track-words"><h3>{roles[role].name}</h3><p>{t.steps[i]}</p></div>
          <button type="button" aria-label={roles[role].name} aria-current={i === active ? 'step' : undefined} onClick={() => open(i)} onKeyDown={event => arrows(event, i)} />
        </li>)}</ol>
      </div>
    </div>
    <div className="wrap"><p className="relay-fixes">{t.fixes}</p></div>
  </section>;
};
