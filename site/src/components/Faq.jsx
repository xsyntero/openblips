export const Faq = ({ t }) => <section id="questions" className="faq wrap">
  <h2>{t.title}</h2>
  <div>{t.items.map(({ q, a }) => <details key={q}>
    <summary>{q}</summary>
    <p>{a}</p>
  </details>)}</div>
</section>;
