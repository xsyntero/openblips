import { useEffect, useRef } from 'react';
import { useMotion } from '../motion.js';
import { CREW, STEPS, useRun } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';
import { AppWindow, lookOf } from './AppWindow.jsx';
import { DownloadButton } from './DownloadButton.jsx';

/** Each sentence on its own line. The last two words stay together, so a narrow screen never leaves one word alone. */
const Headline = ({ title }) => title.split(/(?<=\.) /).map((sentence, i) => <span key={sentence} className="block">{i > 0 && ' '}{sentence.replace(/ (?=\S+$)/, '\u00a0')}</span>);

/** The light stands behind the agent who is working. When everybody is done, it spreads along the whole window. */
const useLightPlace = (scene, crew, step) => useEffect(() => {
  const place = () => {
    const b = crew.current.children[step];
    scene.current.style.setProperty('--spot', b ? `${(crew.current.offsetLeft + b.offsetLeft + b.offsetWidth / 2) / scene.current.offsetWidth * 100}%` : '50%');
  };
  place();
  addEventListener('resize', place);
  return () => removeEventListener('resize', place);
}, [scene, crew, step]);

export const Hero = ({ t, lang }) => {
  const scene = useRef(null), crew = useRef(null), { wanted, seen } = useMotion(scene), paused = !wanted || !seen;
  const { step, select, stopped, toggle } = useRun({ paused });
  const { roles } = t.team, done = step === CREW.length, light = STEPS[step].light;
  useLightPlace(scene, crew, step);
  return <section id="top" className="hero" data-light={`${light} .5 .62 .5`} data-still={paused || stopped || undefined} style={{ '--light': light }}>
    <div className="hero-words wrap">
      <h1><Headline title={t.hero.title} /></h1>
      <p className="hero-lead">{t.hero.lead} <span className="max-[899px]:hidden">{t.hero.leadWhere}</span></p>
      <div className="hero-buttons"><DownloadButton t={t.download} /><a className="pill clear max-sm:hidden" href="#how">{t.hero.seeHow}</a></div>
      <p className="hero-terms">{t.hero.terms}</p>
    </div>
    <div className="scene" ref={scene} data-done={done || undefined}>
      <div className="scene-light"><div><i /><i /></div></div>
      <div className="scene-crew" ref={crew}>{CREW.map((role, i) => <button key={role} type="button" aria-pressed={i === step} aria-label={`${t.hero.showStep} ${roles[role].name}`} data-up={i === step || done || undefined} onClick={() => select(i)}>
        <AgentBlip role={role} size="100%" gaze {...lookOf(i, step)} />
      </button>)}</div>
      <AppWindow t={t.hero} roles={roles} lang={lang} step={step} select={select} pause={wanted && { stopped, toggle }} />
      <div className="neon" />
    </div>
  </section>;
};
