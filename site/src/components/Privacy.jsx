import { AgentBlip } from './AgentBlip.jsx';
import { colorOf } from '../looks.js';

const Folder = () => <svg className="place-folder" viewBox="0 0 72 56" aria-hidden="true"><path d="M4 12a8 8 0 0 1 8-8h14a8 8 0 0 1 6 2.7l4 4.6a8 8 0 0 0 6 2.7h18a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8z" fill="var(--a)" /><path d="M4 24h64v20a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8z" fill="#fff" opacity=".28" /></svg>;

/** One picture instead of two lists: your computer with what stays in it, and every connection that leaves it. The last one isn't there. */
export const Privacy = ({ t, roles }) => <section id="privacy" className="privacy wrap" data-light={`${colorOf('soundDesigner')} .22 .55 .7`}>
  <h2>{t.title}</h2>
  <div className="privacy-scene">
    <div className="computer">
      <h3>{t.staysTitle}</h3>
      <div className="place" style={{ '--a': colorOf('planner') }}>
        <Folder />
        <div><p>{t.projects}</p><p className="place-path">{t.path}</p></div>
      </div>
      <div className="place ask">
        <AgentBlip role="artist" size={56} mood="asks" gaze />
        <div>
          <p className="ask-card" aria-hidden="true"><b style={{ color: colorOf('artist') }}>{roles.artist.name}</b>{t.ask.who}<br />{t.ask.what}<span><i>{t.ask.yes}</i><i>{t.ask.no}</i></span></p>
          <p>{t.others}</p>
        </div>
      </div>
      <div className="place">
        <span className="place-password" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
        <p>{t.password}</p>
      </div>
    </div>
    <div className="ways">
      <h3>{t.leavesTitle}</h3>
      <ul>{t.leaves.map(({ to, what }, i) => <li key={to} data-none={i === t.leaves.length - 1 || undefined} style={{ '--i': i }}><strong>{to}</strong><p>{what}</p></li>)}</ul>
    </div>
  </div>
</section>;
