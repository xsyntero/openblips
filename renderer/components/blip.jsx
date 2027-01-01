// Blipy: boty z antenką. Kształt głowy mówi, kto to jest, a oczy na ekranie, co robi. Ruch jest w styl.css (.blip).
// Kształt i kolor wybiera użytkownik. Klucze głów są w src/appearance.mjs.
const GLOWY = {
  miekka: <rect x="18" y="34" width="84" height="66" rx="24" />,
  skrzynka: <rect x="16" y="38" width="88" height="62" rx="12" />,
  kula: <circle cx="60" cy="66" r="38" />,
  balon: <path d="M60 28c26 0 42 20 42 44 0 18-10 28-24 28H42c-14 0-24-10-24-28 0-24 16-44 42-44z" />,
  krysztal: <path d="M38 32h44a10 10 0 0 1 9 5l13 24a11 11 0 0 1 0 10L92 95a10 10 0 0 1-9 5H37a10 10 0 0 1-9-5L16 71a11 11 0 0 1 0-10l13-24a10 10 0 0 1 9-5z" />,
  kapsula: <rect x="10" y="42" width="100" height="58" rx="29" />,
  domek: <path d="M54.5 29.5a9 9 0 0 1 11 0l33 25a11 11 0 0 1 4.5 9V88a12 12 0 0 1-12 12H29a12 12 0 0 1-12-12V63.5a11 11 0 0 1 4.5-9z" />,
  wiadro: <path d="M25 36h70a11 11 0 0 1 11 13l-7 42a11 11 0 0 1-11 9H32a11 11 0 0 1-11-9l-7-42a11 11 0 0 1 11-13z" />,
};
const Kreska = ({ d }) => <path d={d} fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />;
const Slupki = ({ w, h, r = w / 2 }) => [46, 74].map(x => <rect key={x} x={x - w / 2} y={69 - h / 2} width={w} height={h} rx={r} fill="#fff" />);
const ZWYKLE = {
  miekka: <Slupki w={8} h={17} />, skrzynka: <Slupki w={12} h={13} r={3} />, kapsula: <Slupki w={19} h={10} />, domek: [46, 74].map(x => <path key={x} d={`M${x} 60l8 9-8 9-8-9z`} fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />), wiadro: [46, 74].map(x => <path key={x} d={`M${x - 8} 65h16a8 8 0 0 1-16 0z`} fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />),
  kula: <><Kreska d="M42 62l8 7-8 7" /><Kreska d="M78 62l-8 7 8 7" /></>, balon: <><Kreska d="M40 71q6 8 12 0" /><Kreska d="M68 71q6 8 12 0" /></>,
  krysztal: [46, 74].map(x => <g key={x}><circle cx={x} cy="69" r="8.5" fill="#fff" /><circle cx={x + 2.5} cy="69" r="4" fill="#1b1a1f" /></g>),
};
const WESOLE = <><Kreska d="M40 72q6-11 12 0" /><Kreska d="M68 72q6-11 12 0" /></>;
const OCZY = { pyta: <Slupki w={12} h={22} />, spi: <><Kreska d="M40 70h12" /><Kreska d="M68 70h12" /></>, gotowe: WESOLE, swieto: WESOLE };

/** mina: czeka, pracuje, pisze, oglada, mysli, pyta, spi, gotowe, swieto. Rusza się tylko z `zyje`. */
export const Blip = ({ glowa, mina = 'czeka', zyje = false, size = 36 }) => <svg className="blip" data-mina={mina} data-zyje={zyje || undefined} width={size} height={size} viewBox="5 0 110 110" aria-hidden="true">
  <g className="blip-cialo"><path className="blip-cien" d={`M60 ${{ kula: 34, balon: 34, domek: 34, kapsula: 46 }[glowa] ?? 40}V16`} strokeWidth="6" />
    <circle className="blip-fala" cx="60" cy="12" r="7.5" /><circle cx="60" cy="12" r="7.5" fill="var(--a)" />
    <g className="blip-cien" transform="translate(0 6)" strokeWidth="0">{GLOWY[glowa]}</g><g fill="var(--a)">{GLOWY[glowa]}</g>
    <rect x="28" y="50" width="64" height="38" rx="17" fill="#1b1a1f" /><g className="blip-oczy">{OCZY[mina] ?? ZWYKLE[glowa]}</g></g>
</svg>;
