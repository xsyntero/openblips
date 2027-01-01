import { useEffect, useRef, useState } from 'react';
import { CREW, STEPS, useRun } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';
import { AppWindow, lookOf } from './AppWindow.jsx';
import { DownloadButton } from './DownloadButton.jsx';

/** False before the first look, off the screen, in a hidden tab and when the visitor wants less motion. */
const useMayMove = ref => {
  const [may, setMay] = useState(false);
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = false;
    const update = () => setMay(onScreen && !document.hidden && !still.matches);
    const observer = new IntersectionObserver(entries => { onScreen = entries.at(-1).isIntersecting; update(); });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); still.removeEventListener('change', update); };
  }, [ref]);
  return may;
};

/** Each sentence on its own line. The last two words stay together, so a narrow screen never leaves one word alone. */
const Headline = ({ title }) => title.split(/(?<=\.) /).map((sentence, i) => <span key={sentence} className="block">{i > 0 && ' '}{sentence.replace(/ (?=\S+$)/, '\u00a0')}</span>);

export const Hero = ({ t, lang }) => {
  const scene = useRef(null), mayMove = useMayMove(scene), { step, select } = useRun({ paused: !mayMove });
  const { roles } = t.team;
  return <section id="top" className="hero" data-still={!mayMove || undefined} style={{ '--light': STEPS[step].light }}>
    <div className="hero-words wrap">
      <h1><Headline title={t.hero.title} /></h1>
      <p className="hero-lead">{t.hero.lead} <span className="max-[899px]:hidden">{t.hero.leadWhere}</span></p>
      <div className="hero-buttons"><DownloadButton t={t.download} /><a className="pill clear max-sm:hidden" href="#how">{t.hero.seeHow}</a></div>
      <p className="hero-terms">{t.hero.terms}</p>
    </div>
    <div className="scene" ref={scene}>
      <div className="scene-light" />
      <div className="scene-crew">{CREW.map((role, i) => <button key={role} type="button" aria-pressed={i === step} aria-label={`${t.hero.showStep} ${roles[role].name}`} data-up={i === step || step === CREW.length || undefined} onClick={() => select(i)}>
        <AgentBlip role={role} size="100%" {...lookOf(i, step)} />
      </button>)}</div>
      <AppWindow t={t.hero} roles={roles} lang={lang} step={step} select={select} />
    </div>
  </section>;
};
