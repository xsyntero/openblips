import { LogoMark, Wordmark } from '../../../renderer/components/logo.jsx';

export const REPOSITORY = 'https://github.com/xsyntero/openblips';
export const pageOf = lang => lang === 'pl' ? '/pl/' : '/';
export const otherLanguage = lang => lang === 'pl' ? 'en' : 'pl';

/** The horizontal logo with the proportions from the brand kit: capitals stand on the line where the head ends. */
export const Logo = () => <span className="flex items-end"><span className="-ml-[3px] mr-[2px] flex-none"><LogoMark size={31} /></span><span className="-mb-[4px] flex-none"><Wordmark h={18} /></span></span>;

const Item = ({ children, ...link }) => <a className="flex min-h-11 items-center rounded-full px-[14px] text-ink/85 transition-colors hover:text-ink" {...link}>{children}</a>;

export const Nav = ({ t, lang }) => <header className="relative z-10">
  <a href="#main" className="pill light fixed top-3 left-3 z-20 -translate-y-24 focus:translate-y-0">{t.skip}</a>
  <nav aria-label={t.label} className="wrap flex max-w-[1536px] min-h-16 items-center justify-between gap-4 sm:min-h-19">
    <a href={pageOf(lang)} className="rounded-md py-1.5"><Logo /></a>
    <div className="-mr-[14px] flex items-center text-[.97rem] font-medium">
      <div className="hidden items-center md:flex"><Item href="#how">{t.how}</Item><Item href="#team">{t.team}</Item><Item href="#questions">{t.questions}</Item><Item href={REPOSITORY}>{t.github}</Item></div>
      <Item href={pageOf(otherLanguage(lang))} hrefLang={otherLanguage(lang)} lang={otherLanguage(lang)} aria-label={`${t.otherCode}, ${t.otherName}`}>{t.otherCode}</Item>
    </div>
  </nav>
</header>;
