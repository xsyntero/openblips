import { useEffect, useRef, useState } from 'react';
import { PROMPT } from '../run.js';
import { AgentBlip } from './AgentBlip.jsx';

const GAME = '/made/snail-mail/index.html', PLANTS = '/made/my-plants/index.html';
/** Below this width the game covers the whole window. */
const SMALL = '(max-width: 899px)';

/** The game listens to the arrow keys, so it exists only between Play and Close, and has the focus from the start. */
const Game = ({ title }) => {
  const frame = useRef(null);
  return <iframe ref={frame} className="play-game" src={GAME} title={title} loading="lazy" onLoad={() => frame.current.focus()} />;
};

const FullWindow = ({ t, close }) => {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="play-window" aria-label={t.frameTitle} onClose={close}>
    <Game title={t.frameTitle} />
    <button type="button" className="play-stop" onClick={() => dialog.current.close()}>{t.stop}</button>
  </dialog>;
};

export const Play = ({ t, lang }) => {
  const [place, setPlace] = useState(null), start = useRef(null);
  const play = event => {
    // Without JavaScript, or with a key for a new tab, it is a plain link to the game.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPlace(matchMedia(SMALL).matches ? 'window' : 'page');
  };
  const close = () => { setPlace(null); requestAnimationFrame(() => start.current?.focus({ preventScroll: true })); };

  return <section id="play" className="play wrap">
    <h2>{t.title}</h2>
    <div className="play-stage">
      <p className="play-prompt">{PROMPT[lang]}</p>
      <div className="play-frame">
        {place === 'page' ? <Game title={t.frameTitle} /> : <a ref={start} href={GAME} onClick={play}>
          <img src="/made/snail-mail.jpg" alt="" width="1120" height="666" loading="lazy" />
          <span className="pill dark large">{t.play}</span>
        </a>}
      </div>
      {place === 'page' && <button type="button" className="play-stop" onClick={close}>{t.stop}</button>}
    </div>
    <div className="play-notes">
      <h3><AgentBlip role="planner" size={56} mood="waiting" />{t.notesTitle}</h3>
      <ul>{t.notes.map(note => <li key={note}>{note}</li>)}</ul>
    </div>
    <a className="play-plants" href={PLANTS} target="_blank" rel="noopener">
      <img src="/made/my-plants.jpg" alt={t.plantsAlt} width="1200" height="760" loading="lazy" />
      <span><strong>{t.plants}</strong> <span className="text-link">{t.plantsOpen}</span></span>
    </a>
    <p className="play-not-yet">{t.notYet}</p>
    {place === 'window' && <FullWindow t={t} close={close} />}
  </section>;
};
