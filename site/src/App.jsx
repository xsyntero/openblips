import { COPY } from './copy.js';
import { Nav } from './components/Nav.jsx';
import { Hero } from './components/Hero.jsx';
import { Relay } from './components/Relay.jsx';
import { Play } from './components/Play.jsx';
import { Team } from './components/Team.jsx';
import { Privacy } from './components/Privacy.jsx';
import { Install } from './components/Install.jsx';
import { Faq } from './components/Faq.jsx';
import { Footer } from './components/Footer.jsx';

/** Sections still to be built: the id from the menu and the key in copy.js. */
const WAITING = [['start', 'finale']];

export const App = ({ lang }) => {
  const t = COPY[lang];
  return <>
    <Nav t={t.nav} lang={lang} />
    <main id="main" tabIndex={-1} className="outline-none">
      <Hero t={t} lang={lang} />
      <Relay t={t.relay} roles={t.team.roles} lang={lang} />
      <Play t={t.play} lang={lang} />
      <Team t={t.team} />
      <Privacy t={t.privacy} />
      <Install t={t.install} />
      <Faq t={t.faq} />
      {WAITING.map(([id, key]) => <section key={id} id={id} className="wrap py-24"><h2>{t[key].title}</h2></section>)}
    </main>
    <Footer t={t.footer} nav={t.nav} lang={lang} />
  </>;
};
