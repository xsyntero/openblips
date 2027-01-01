import { COPY } from './copy.js';
import { Nav } from './components/Nav.jsx';
import { DownloadButton } from './components/DownloadButton.jsx';
import { Footer } from './components/Footer.jsx';

/** Sections still to be built: the id from the menu and the key in copy.js. */
const WAITING = [['how', 'relay'], ['play', 'play'], ['team', 'team'], ['privacy', 'privacy'], ['install', 'install'], ['questions', 'faq'], ['start', 'finale']];

export const App = ({ lang }) => {
  const t = COPY[lang];
  return <>
    <Nav t={t.nav} lang={lang} />
    <main id="main" tabIndex={-1} className="outline-none">
      <section id="top" className="wrap py-10"><h1 className="text-[clamp(2.8rem,6.5vw,5.875rem)]">{t.hero.title}</h1><div className="mt-6 flex flex-wrap gap-x-3"><DownloadButton t={t.download} /></div></section>
      {WAITING.map(([id, key]) => <section key={id} id={id} className="wrap py-24"><h2>{t[key].title}</h2></section>)}
    </main>
    <Footer t={t.footer} nav={t.nav} lang={lang} />
  </>;
};
