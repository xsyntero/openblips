import { colorOf } from '../looks.js';

export const Faq = ({ t }) => <section id="questions" className="faq wrap" data-light={`${colorOf('editor')} .14 .5 .45`}>
  <h2>{t.title}</h2>
  <div>{t.items.map(({ q, a }) => <details key={q}>
    <summary>{q}</summary>
    <p>{a}</p>
  </details>)}</div>
</section>;
