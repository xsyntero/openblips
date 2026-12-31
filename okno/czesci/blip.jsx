// Blipy: boty z antenką. Kształt głowy mówi, kto to jest, a oczy na ekranie, co robi. Ruch jest w styl.css (.blip).
const GLOWY = {
  planista: <rect x="18" y="34" width="84" height="66" rx="24" />,
  budowniczy: <rect x="16" y="38" width="88" height="62" rx="12" />,
  programista: <circle cx="60" cy="66" r="38" />,
  grafik: <path d="M60 28c26 0 42 20 42 44 0 18-10 28-24 28H42c-14 0-24-10-24-28 0-24 16-44 42-44z" />,
  tester: <path d="M38 32h44a10 10 0 0 1 9 5l13 24a11 11 0 0 1 0 10L92 95a10 10 0 0 1-9 5H37a10 10 0 0 1-9-5L16 71a11 11 0 0 1 0-10l13-24a10 10 0 0 1 9-5z" />,
};
const Kreska = ({ d }) => <path d={d} fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />;
const Slupki = ({ w, h, r = w / 2 }) => [46, 74].map(x => <rect key={x} x={x - w / 2} y={69 - h / 2} width={w} height={h} rx={r} fill="#fff" />);
const ZWYKLE = {
  planista: <Slupki w={8} h={17} />, budowniczy: <Slupki w={12} h={13} r={3} />,
  programista: <><Kreska d="M42 62l8 7-8 7" /><Kreska d="M78 62l-8 7 8 7" /></>, grafik: <><Kreska d="M40 71q6 8 12 0" /><Kreska d="M68 71q6 8 12 0" /></>,
  tester: [46, 74].map(x => <g key={x}><circle cx={x} cy="69" r="8.5" fill="#fff" /><circle cx={x + 2.5} cy="69" r="4" fill="#1b1a1f" /></g>),
};
const WESOLE = <><Kreska d="M40 72q6-11 12 0" /><Kreska d="M68 72q6-11 12 0" /></>;
const OCZY = { pyta: <Slupki w={12} h={22} />, spi: <><Kreska d="M40 70h12" /><Kreska d="M68 70h12" /></>, gotowe: WESOLE, swieto: WESOLE };

/** mina: czeka, pracuje, pisze, oglada, mysli, pyta, spi, gotowe, swieto. Rusza się tylko z `zyje`. */
export const Blip = ({ k, mina = 'czeka', zyje = false, size = 36 }) => <svg className="blip" data-mina={mina} data-zyje={zyje || undefined} width={size} height={size} viewBox="5 0 110 110" aria-hidden="true">
  <g className="blip-cialo"><path className="blip-cien" d={`M60 ${['programista', 'grafik'].includes(k) ? 34 : 40}V16`} strokeWidth="6" />
    <circle className="blip-fala" cx="60" cy="12" r="7.5" /><circle cx="60" cy="12" r="7.5" fill="var(--a)" />
    <g className="blip-cien" transform="translate(0 6)" strokeWidth="0">{GLOWY[k]}</g><g fill="var(--a)">{GLOWY[k]}</g>
    <rect x="28" y="50" width="64" height="38" rx="17" fill="#1b1a1f" /><g className="blip-oczy">{OCZY[mina] ?? ZWYKLE[k]}</g></g>
</svg>;
