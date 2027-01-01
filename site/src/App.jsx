import { COPY } from './copy.js';
import { Nav } from './components/Nav.jsx';
import { Hero } from './components/Hero.jsx';
import { Relay } from './components/Relay.jsx';
import { Play } from './components/Play.jsx';
import { Team } from './components/Team.jsx';
import { Privacy } from './components/Privacy.jsx';
import { Install } from './components/Install.jsx';
import { Faq } from './components/Faq.jsx';
import { Finale } from './components/Finale.jsx';
import { Footer } from './components/Footer.jsx';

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
      <Finale t={t.finale} download={t.download} terms={t.hero.terms} />
    </main>
    <Footer t={t.footer} nav={t.nav} lang={lang} />
  </>;
};
