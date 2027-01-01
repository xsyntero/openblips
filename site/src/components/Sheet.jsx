import { COPY } from '../copy.js';
import { CHECKS, CODE_LINES, PLAN, PROMPT } from '../run.js';

const Tick = () => <svg className="size-[1.2em] flex-none text-[#54d6a3]" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.4 3.4L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** One sheet of work at four stages: 1 the plan, 2 the code, 3 the game, 4 the game with what was checked. It fills its parent, the parent sets the font size. */
export const Sheet = ({ stage, lang }) => <div className="sheet" data-stage={stage}>
  <div className="sheet-plan" aria-hidden={stage !== 1}>
    <p>{PROMPT[lang]}</p>
    <ul>{PLAN[lang].map(line => <li key={line}>{line}</li>)}</ul>
  </div>
  <div className="sheet-code" aria-hidden="true">{CODE_LINES.map((line, i) => <span key={i} style={{ '--i': i }}>{line.replace(/^ {2}/, '') || ' '}</span>)}</div>
  <div className="sheet-game" aria-hidden={stage < 3}><img src="/made/snail-mail-1120.webp" srcSet="/made/snail-mail-800.webp 800w, /made/snail-mail-1120.webp 1120w" sizes="(min-width:1180px) 452px, (min-width:900px) 45vw, min(100vw, 640px)" alt={COPY[lang].hero.gameAlt} width="1120" height="666" /></div>
  <ul className="sheet-checks" aria-hidden={stage < 4}>{CHECKS[lang].map((check, i) => <li key={check} style={{ '--i': i }}><Tick /><span>{check}</span></li>)}</ul>
</div>;
