import { useEffect, useRef, useState } from 'react';
import FILMS from '../films.json';
import { MINT } from '../brand.js';
import { colorOf } from '../looks.js';
import { useMotion } from '../motion.js';
import { DownloadButton } from './DownloadButton.jsx';

export const SCENES = ['team', 'point', 'agent'];
/** Phones get a closer, upright cut of the same recording. */
const TALL = '(max-width: 639px)';
const fileOf = (lang, scene, cut, type) => `/films/${scene}-${lang}-${cut}.${type}`;

const PlayIcon = ({ playing }) => <svg className="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{playing ? <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" /> : <path d="M4.5 2.6v10.8a.8.8 0 0 0 1.2.7l8.3-5.4a.8.8 0 0 0 0-1.4L5.7 1.9a.8.8 0 0 0-1.2.7z" />}</svg>;

/** Three recordings of the real window, one after another. films.json says who works at which second, and the light takes their color.
 *  A film is fetched only when its turn comes. With less motion, or in a browser that saves data, nothing starts by itself. */
export const Films = ({ t, download, lang }) => {
  const stage = useRef(null), bars = useRef([]), players = useRef([]), { wanted, seen } = useMotion(stage);
  const [at, setAt] = useState(0), [choice, setChoice] = useState(null), [cut, setCut] = useState(null), [role, setRole] = useState(FILMS[lang].team.cues[0][1]);
  const playing = seen && (choice ?? (wanted && !navigator.connection?.saveData)), scene = SCENES[at];

  useEffect(() => { if (seen && !cut) setCut(matchMedia(TALL).matches ? 'tall' : 'wide'); }, [seen, cut]);
  useEffect(() => {
    const player = players.current[at];
    players.current.forEach((p, i) => { if (p && i !== at) p.pause(); });
    if (!player) return;
    if (!playing) { player.pause(); return; }
    player.play().catch(() => { /* the browser saves power or data: the picture stays and the button still works */ });
    let frame = 0;
    const follow = () => {
      const { cues, seconds } = FILMS[lang][scene];
      bars.current[at]?.style.setProperty('--done', Math.min(1, player.currentTime / seconds));
      setRole(cues.findLast(([second]) => second <= player.currentTime)?.[1] ?? cues[0][1]);
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [at, playing, cut, lang, scene]);

  const show = (i, play = choice) => {
    const player = players.current[i];
    if (player) player.currentTime = 0;
    bars.current.forEach(bar => bar?.style.setProperty('--done', 0));
    setRole(FILMS[lang][SCENES[i]].cues[0][1]);
    setAt(i);
    setChoice(play);
  };

  const color = role === 'done' ? MINT : colorOf(role);
  return <section id="app" className="films wrap" data-light={`${color} .5 .42 .85`} style={{ '--light': color }}>
    <h2>{t.title}</h2>
    <div className="films-stage" ref={stage}>
      <div className="films-window" role="group" aria-label={t.label}>
        {SCENES.map((name, i) => <div key={name} className="film" data-shown={i === at || undefined} aria-hidden={i !== at}>
          <picture>
            <source media={TALL} srcSet={fileOf(lang, name, 'tall', 'webp')} width="864" height="1080" />
            <img src={fileOf(lang, name, 'wide', 'webp')} alt={t.scenes[name].alt} width="1600" height="1000" loading="lazy" />
          </picture>
          {cut && (i === at || (playing && i === (at + 1) % SCENES.length)) && <video ref={p => { players.current[i] = p; }} src={fileOf(lang, name, cut, 'mp4')} muted playsInline preload={i === at ? 'auto' : 'metadata'} tabIndex={-1} aria-hidden="true"
            onPlaying={event => { event.target.dataset.started = ''; }} onEnded={() => show((i + 1) % SCENES.length)} />}
        </div>)}
        {cut && <button type="button" className="round-button" aria-label={playing ? t.pause : t.play} onClick={() => setChoice(!playing)}><PlayIcon playing={playing} /></button>}
      </div>
      <div className="neon" />
    </div>
    <ol className="films-list">{SCENES.map((name, i) => <li key={name}><button type="button" aria-pressed={i === at} onClick={() => show(i, true)} ref={b => { bars.current[i] = b; }}>
      <strong>{t.scenes[name].title}</strong><span>{t.scenes[name].line}</span>
    </button></li>)}</ol>
    <div className="films-end">
      <p>{t.note.replace('{minutes}', FILMS[lang].minutes)}</p>
      <div className="films-button"><DownloadButton t={download} /></div>
    </div>
  </section>;
};
