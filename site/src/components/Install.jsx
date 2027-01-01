const Pointer = () => <svg className="warning-pointer" viewBox="0 0 20 28" aria-hidden="true"><path d="M2 2v20l4.8-4.3 3.3 7.6 3.9-1.7-3.3-7.4H17z" fill="#fff" stroke="#1b1a1f" strokeWidth="2" strokeLinejoin="round" /></svg>;

/** The blue Windows window, drawn twice: “Run anyway” appears only after a click on “More info”. The bars stand for its longer text. */
const Warning = ({ t }) => <div className="warning" role="img" aria-label={t.alt}>
  <div><p>{t.title}</p><i /><i /><span className="warning-more">{t.more}<Pointer /></span></div>
  <div><p>{t.title}</p><i /><i /><span className="warning-run">{t.run}<Pointer /></span></div>
</div>;

export const Install = ({ t }) => <section id="install" className="install wrap">
  <h2>{t.title}</h2>
  <div className="install-columns">
    <div className="install-needs">
      <h3>{t.needsTitle}</h3>
      <ul>{t.needs.map(need => <li key={need}>{need}</li>)}</ul>
    </div>
    <ol>{t.steps.map((step, i) => <li key={step}><div><p>{step}</p>{i === 1 && <Warning t={t.warning} />}</div></li>)}</ol>
  </div>
</section>;
