import { AgentBlip } from './AgentBlip.jsx';
import { DownloadButton } from './DownloadButton.jsx';

/** From left to right. The five from SMALL stay on a phone. */
const TABLE = ['analyst', 'researcher', 'translator', 'coder', 'artist', 'planner', 'soundDesigner', 'builder', 'editor', 'tester', 'toolmaker'];
const SMALL = ['coder', 'artist', 'planner', 'builder', 'tester'];

/** The whole team behind a coral table. The only place where coral covers a large area, so all text on it is dark. */
export const Finale = ({ t, download, terms }) => <section id="start" className="finale">
  <div className="finale-crew" aria-hidden="true">{TABLE.map(role => <div key={role} data-small={SMALL.includes(role) || undefined}><AgentBlip role={role} size="100%" mood="waiting" /></div>)}</div>
  <div className="finale-table">
    <h2>{t.title}</h2>
    <div className="finale-button"><DownloadButton t={download} tone="dark" size="lg" /></div>
    <p>{terms}</p>
  </div>
</section>;
