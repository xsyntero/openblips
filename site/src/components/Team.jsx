import { useRef, useState } from 'react';
import { ROLES, colorOf, textColorOf } from '../looks.js';
import { useMotion } from '../motion.js';
import { AgentBlip } from './AgentBlip.jsx';

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Everyone in a row. The chosen blip wakes up and the light of the section takes its color and place. */
export const Team = ({ t }) => {
  const [chosen, setChosen] = useState('planner'), row = useRef(null), { seen } = useMotion(row);
  const at = ROLES.indexOf(chosen);
  const arrows = event => {
    const to = { Home: 0, End: ROLES.length - 1 }[event.key] ?? (STEP[event.key] && (at + STEP[event.key] + ROLES.length) % ROLES.length);
    if (to === undefined) return;
    event.preventDefault();
    setChosen(ROLES[to]);
    row.current.children[to].focus({ preventScroll: true });
  };
  return <section id="team" className="team" data-light={`${colorOf(chosen)} ${(.08 + .84 * (at + .5) / ROLES.length).toFixed(3)} .5 1`} style={{ '--light': colorOf(chosen) }}>
    <div className="wrap">
      <h2>{t.title}</h2>
      <div className="team-row" role="radiogroup" aria-label={t.title} ref={row} onKeyDown={arrows}>
        {ROLES.map(role => <button key={role} type="button" role="radio" aria-checked={role === chosen} tabIndex={role === chosen ? 0 : -1} onClick={() => setChosen(role)}>
          <AgentBlip role={role} size="100%" gaze mood={role === chosen ? 'waiting' : 'sleeps'} alive={role === chosen && seen} />
          <span className="team-name">{t.roles[role].name}</span>
        </button>)}
      </div>
      <div className="team-chosen" aria-live="polite" style={{ '--a': textColorOf(chosen) }}>
        <h3>{t.roles[chosen].name}</h3>
        <p>{t.roles[chosen].line}</p>
      </div>
      {/* Without JavaScript nobody can be chosen, so the row gives way to the whole list. */}
      <ul className="team-list">{ROLES.map(role => <li key={role} style={{ '--a': textColorOf(role) }}>
        <AgentBlip role={role} size={72} mood="waiting" />
        <div><h3>{t.roles[role].name}</h3><p>{t.roles[role].line}</p></div>
      </li>)}</ul>
      <p className="team-note">{t.note}</p>
    </div>
  </section>;
};
