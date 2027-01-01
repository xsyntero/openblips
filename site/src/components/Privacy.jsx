/** Both columns look the same on purpose: what leaves the computer matters as much as what stays. */
export const Privacy = ({ t }) => <section id="privacy" className="privacy wrap">
  <h2>{t.title}</h2>
  <div className="privacy-columns">
    {[[t.staysTitle, t.stays], [t.leavesTitle, t.leaves]].map(([title, items]) => <div key={title}>
      <h3>{title}</h3>
      <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
    </div>)}
  </div>
</section>;
