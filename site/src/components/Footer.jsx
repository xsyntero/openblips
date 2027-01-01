import { REPOSITORY } from '../brand.js';
import { Logo, otherLanguage, pageOf } from './Nav.jsx';

export const Footer = ({ t, nav, lang }) => <footer className="wrap grid gap-8 py-14 text-[.95rem] text-quiet">
  <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
    <span className="text-ink"><Logo /></span>
    <nav aria-label={t.label} className="-my-2.5 flex flex-wrap gap-x-7">
      <a className="text-link py-2.5" href={REPOSITORY}>{t.github}</a>
      <a className="text-link py-2.5" href={`${REPOSITORY}/releases`}>{t.releases}</a>
      <a className="text-link py-2.5" href={`${REPOSITORY}/issues`}>{t.issues}</a>
      <a className="text-link py-2.5" href={`${REPOSITORY}/blob/main/LICENSE.md`}>{t.license}</a>
      <a className="text-link py-2.5" href={pageOf(otherLanguage(lang))} hrefLang={otherLanguage(lang)} lang={otherLanguage(lang)}>{nav.otherName}</a>
    </nav>
  </div>
  <p className="max-w-[68ch]">{t.independent}</p>
</footer>;
