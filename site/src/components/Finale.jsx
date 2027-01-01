import { MINT } from '../brand.js';
import { AgentBlip } from './AgentBlip.jsx';
import { DownloadButton } from './DownloadButton.jsx';

/** From left to right. The five from SMALL stay on a phone. */
const TABLE = ['analyst', 'researcher', 'translator', 'coder', 'artist', 'planner', 'soundDesigner', 'builder', 'editor', 'tester', 'toolmaker'];
const SMALL = ['coder', 'artist', 'planner', 'builder', 'tester'];

/** The whole team behind a mint table. Their eyes follow the pointer, and when it reaches the button they all jump. */
export const Finale = ({ t, download, terms }) => <section id="start" className="finale" data-light={`${MINT} .5 .5 .75`}>
  <div className="finale-crew" aria-hidden="true">{TABLE.map((role, i) => <div key={role} data-small={SMALL.includes(role) || undefined} style={{ '--i': Math.abs(i - 5) }}><AgentBlip role={role} size="100%" mood="waiting" gaze /></div>)}</div>
  <div className="finale-table">
    <h2>{t.title}</h2>
    <div className="finale-button"><DownloadButton t={download} tone="dark" size="lg" /></div>
    <p>{terms}</p>
  </div>
</section>;
