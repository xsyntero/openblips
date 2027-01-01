import { useRef } from 'react';
import { COPY } from './copy.js';
import { useGaze, useLight } from './motion.js';
import { Nav } from './components/Nav.jsx';
import { Hero } from './components/Hero.jsx';
import { Relay } from './components/Relay.jsx';
import { Films } from './components/Films.jsx';
import { Team } from './components/Team.jsx';
import { Privacy } from './components/Privacy.jsx';
import { Install } from './components/Install.jsx';
import { Faq } from './components/Faq.jsx';
import { Finale } from './components/Finale.jsx';
import { Footer } from './components/Footer.jsx';

export const App = ({ lang }) => {
  const t = COPY[lang], light = useRef(null);
  useLight(light);
  useGaze();
  return <>
    <div className="sky" aria-hidden="true"><div ref={light} /></div>
    <Nav t={t.nav} lang={lang} />
    <main id="main" tabIndex={-1} className="outline-none">
      <Hero t={t} lang={lang} />
      <Relay t={t.relay} roles={t.team.roles} lang={lang} />
      <Films t={t.films} download={t.download} lang={lang} />
      <Team t={t.team} />
      <Privacy t={t.privacy} roles={t.team.roles} />
      <Install t={t.install} />
      <Faq t={t.faq} />
      <Finale t={t.finale} download={t.download} terms={t.hero.terms} />
    </main>
    <Footer t={t.footer} nav={t.nav} lang={lang} />
  </>;
};
