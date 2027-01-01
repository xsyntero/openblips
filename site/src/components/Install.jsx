import { LogoMark } from '../../../renderer/components/logo.jsx';
import { colorOf } from '../looks.js';

const Pointer = () => <svg className="pointer" viewBox="0 0 20 28" aria-hidden="true"><path d="M2 2v20l4.8-4.3 3.3 7.6 3.9-1.7-3.3-7.4H17z" fill="#fff" stroke="#1b1a1f" strokeWidth="2" strokeLinejoin="round" /></svg>;
const Arrow = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4.5M4.8 9.7 10 4.5l5.2 5.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

const File = ({ t }) => <div className="shot shot-file" aria-hidden="true"><div><LogoMark size={54} /><p><b>OpenBlips-Setup.exe</b><span>{t.downloaded}</span></p></div></div>;
/** The blue Windows window, drawn twice: “Run anyway” appears only after a click on “More info”. The bars stand for its longer text. */
const Warning = ({ t }) => <div className="shot shot-warning" role="img" aria-label={t.alt}>
  <div><p>{t.title}</p><i /><i /><span className="warning-more">{t.more}<Pointer /></span></div>
  <div><p>{t.title}</p><i /><i /><span className="warning-run">{t.run}<Pointer /></span></div>
</div>;
const Field = ({ t }) => <div className="shot shot-field" aria-hidden="true"><div><p>{t.sentence}</p><span><Arrow /></span></div></div>;

export const Install = ({ t }) => <section id="install" className="install wrap" data-light={`${colorOf('coder')} .8 .5 .5`}>
  <h2>{t.title}</h2>
  <ol>{[<File t={t} />, <Warning t={t.warning} />, <Field t={t} />].map((picture, i) => <li key={t.steps[i].title}>
    {picture}
    <h3>{t.steps[i].title}</h3>
    <p>{t.steps[i].line}</p>
  </li>)}</ol>
  <div className="install-needs">
    <h3>{t.needsTitle}</h3>
    <ul>{t.needs.map(need => <li key={need}>{need}</li>)}</ul>
  </div>
</section>;
