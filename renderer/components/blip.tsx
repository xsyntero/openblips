// Blips: the head shape and the eyes say who it is, the sign above the head says what it is doing. Resting, the sign is a plain ball. The motion is in styles.css (.blip).
// The user picks the shape and the color. Head keys are in src/appearance.ts. The heads are flat outlines on a 120 grid.
import { isValidElement, type CSSProperties, type ReactNode } from 'react';
import type { Head } from '../../src/appearance.ts';

export type Mood = 'waiting' | 'working' | 'writes' | 'looks' | 'thinking' | 'asks' | 'sleeps' | 'done' | 'party';
const HEADS: Record<Head, string> = {
  soft: 'M60 32C94.78 32 107 41.62 107 69S94.78 106 60 106S13 96.38 13 69S25.22 32 60 32z',
  box: 'M15 58.6C15 40.42 22.42 33 40.6 33L79.4 33C97.58 33 105 40.42 105 58.6L105 80.4C105 98.58 97.58 106 79.4 106L40.6 106C22.42 106 15 98.58 15 80.4z',
  ball: 'M60 30C83.2 30 100 46.17 100 68.5S83.2 107 60 107S20 90.83 20 68.5S36.8 30 60 30z',
  balloon: 'M60 30C86 30 105 50 105 76C105 97 94 106 77 106H43C26 106 15 97 15 76C15 50 34 30 60 30z',
  crystal: 'M21.53 48.97C29.67 36.92 38.94 32 53.48 32L66.52 32C81.06 32 90.33 36.92 98.47 48.97L100.53 52.03C108.67 64.08 108.67 73.92 100.53 85.97L98.47 89.03C90.33 101.08 81.06 106 66.52 106L53.48 106C38.94 106 29.67 101.08 21.53 89.03L19.47 85.97C11.33 73.92 11.33 64.08 19.47 52.03z',
  capsule: 'M7 73.38C7 50.39 16.39 41 39.38 41L80.62 41C103.61 41 113 50.39 113 73.38L113 73.62C113 96.61 103.61 106 80.62 106L39.38 106C16.39 106 7 96.61 7 73.62z',
  house: 'M43.19 34.7C55.12 26.39 64.88 26.39 76.81 34.7L90.24 44.04C101.43 51.82 106 60.57 106 74.2L106 80.4C106 98.58 98.58 106 80.4 106L39.6 106C21.42 106 14 98.58 14 80.4L14 74.2C14 60.57 18.57 51.82 29.76 44.04z',
  bucket: 'M13.34 55.63C10.26 39.56 15.68 33 32.04 33L87.96 33C104.32 33 109.74 39.56 106.66 55.63L102.3 78.34C98.54 97.98 88.83 106 68.84 106L51.16 106C31.17 106 21.46 97.98 17.7 78.34z',
  cone: 'M20.83 60.87C25.92 39.66 36.91 31 58.72 31L61.28 31C83.09 31 94.08 39.66 99.17 60.87L104.32 82.35C108.35 99.14 102.95 106 85.68 106L34.32 106C17.05 106 11.65 99.14 15.68 82.35z',
  ears: 'M19 62.72C19 40.91 27.91 32 49.72 32L70.28 32C92.09 32 101 40.91 101 62.72L101 75.28C101 97.09 92.09 106 70.28 106L49.72 106C27.91 106 19 97.09 19 75.28zM6 68.08C6 58.08 10.08 54 20.08 54L25.92 54C35.92 54 40 58.08 40 68.08L40 71.92C40 81.92 35.92 86 25.92 86L20.08 86C10.08 86 6 81.92 6 71.92zM80 68.08C80 58.08 84.08 54 94.08 54L99.92 54C109.92 54 114 58.08 114 68.08L114 71.92C114 81.92 109.92 86 99.92 86L94.08 86C84.08 86 80 81.92 80 71.92z',
  cloud: 'M33 106C18 106 8 96.5 8 83C8 70.5 14 61 23.5 57.5C26 42 41 32 60 32C79 32 94 42 96.5 57.5C106 61 112 70.5 112 83C112 96.5 102 106 87 106z',
};
const INK = '#12211f';
/** Where the head starts. The sign floats at the same distance above every head. */
const TOP: Record<Head, number> = { soft: 32, box: 33, ball: 30, balloon: 30, crystal: 32, capsule: 41, house: 28, bucket: 33, cone: 31, ears: 32, cloud: 32 };
/** How much lower the eyes sit in heads that start lower. */
const LOWER: Partial<Record<Head, number>> = { capsule: 4, house: 2, cloud: 4 };
const Stroke = ({ d }: { d: string }) => <path d={d} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />;
/** Both eyes, each in its own group, because in some heads they move separately. */
const both = (eye: (x: number, i: number) => ReactNode) => [41, 79].map((x, i) => <g key={x} className="blip-eye">{eye(x, i)}</g>);
const Bar = ({ x, y = 70, w, h, r = w / 2 }: { x: number; y?: number; w: number; h: number; r?: number }) => <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={INK} />;
const Shape = ({ d }: { d: string }) => <path d={d} fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" />;
const PLAIN: Record<Head, ReactNode> = {
  soft: both(x => <Bar x={x} w={13} h={25} />), box: both(x => <Bar x={x} w={20} h={20} r={6} />), capsule: both(x => <Bar x={x} w={24} h={13} r={6.5} />),
  ball: both((_x, i) => <Stroke d={i ? 'M84 60l-11 10 11 10' : 'M36 60l11 10-11 10'} />), balloon: both(x => <Stroke d={`M${x - 9} 67q9 11 18 0`} />),
  crystal: both(x => <><circle cx={x} cy="70" r="13" fill={INK} /><circle cx={x + 4} cy="65" r="4.6" fill="#fff" /></>),
  house: both(x => <Shape d={`M${x} 58l10 12-10 12-10-12z`} />), bucket: both(x => <Shape d={`M${x - 10.5} 75a10.5 10.5 0 0 1 21 0z`} />),
  cone: both((x, i) => <Bar x={x} y={i ? 70.5 : 75.5} w={14} h={i ? 29 : 19} r={5.5} />), ears: both(x => <Stroke d={`M${x} 60v20M${x - 10} 70h20`} />),
  cloud: both(x => <circle cx={x} cy="70" r="10" fill="none" stroke={INK} strokeWidth="6.5" />),
};
const HAPPY = both(x => <Stroke d={`M${x - 10} 75q10-17 20 0`} />), ASLEEP = both(x => <Stroke d={`M${x - 10} 69q10 9 20 0`} />);
const EYES: Partial<Record<Mood, ReactNode>> = { sleeps: ASLEEP, done: HAPPY, party: HAPPY };

/* ── Signs on a 256 grid, centered at 128 × 34, in the color of the agent ── */
const Line = ({ d, w }: { d: string; w: number }) => <path d={d} fill="none" stroke="var(--a)" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Dot = ({ x, y, r }: { x: number; y: number; r: number }) => <circle cx={x} cy={y} r={r} fill="var(--a)" />;
const TEETH = Array.from({ length: 8 }, (_, i) => { const at = (r: number) => `${(128 + r * Math.cos(i * Math.PI / 4)).toFixed(1)} ${(30 + r * Math.sin(i * Math.PI / 4)).toFixed(1)}`; return `M${at(22)}L${at(31)}`; }).join('');
const TICK = <Line d="M98 30l21 22 40-44" w={16} />;
const SIGNS: Partial<Record<Mood, ReactNode>> = {
  looks: <g className="blip-moves"><Line d="M141 44l17 17" w={14} /><circle cx="122" cy="25" r="21" fill="none" stroke="var(--a)" strokeWidth="12" /></g>,
  thinking: <><g className="blip-moves"><Dot x={112} y={18} r={21} /><Dot x={140} y={8} r={27} /><Dot x={168} y={20} r={19} /><path d="M112 16h56v23h-56z" fill="var(--a)" /></g><g className="blip-moves second"><Dot x={110} y={55} r={9} /></g></>,
  working: <g className="blip-moves"><Line d={TEETH} w={13} /><circle cx="128" cy="30" r="17" fill="none" stroke="var(--a)" strokeWidth="13" /></g>,
  asks: <><Line d="M108 3a20 20 0 1 1 29 18q-9 5-9 14" w={14} /><Dot x={128} y={56} r={9} /></>,
  sleeps: <><g className="blip-moves"><Line d="M104 34h22l-22 24h22" w={10} /></g><g className="blip-moves second"><Line d="M146-6h30l-30 32h30" w={12} /></g></>,
  done: TICK, party: TICK,
};
const BUSY: Mood[] = ['working', 'writes', 'looks', 'thinking'];

/** mood: waiting, working, writes, looks, thinking, asks, sleeps, done, party. It moves only with `alive`, and the tick above a finished agent also disappears with it. At small sizes the eyes and the sign are bigger so they don't disappear. */
export function Blip({ head, mood = 'waiting', alive = false, size = 36 }: { head: Head; mood?: Mood; alive?: boolean; size?: number }) {
  const small = size < 50, finished = mood === 'done' || mood === 'party', sign = finished && !alive ? null : SIGNS[mood], scale = small ? .58 : .469;
  return <svg className="blip" data-mood={mood} data-head={head} data-alive={alive || undefined} data-busy={(alive && BUSY.includes(mood)) || undefined} width={size} height={size} viewBox="5 0 110 110" aria-hidden="true">
    <g className="blip-body"><path d={HEADS[head]} fill="var(--a)" /><g transform={`translate(0 ${LOWER[head] ?? 0})${size < 24 ? ' translate(-9 -10.5) scale(1.15)' : ''}`}><g className="blip-eyes">{EYES[mood] ?? PLAIN[head]}</g></g></g>
    <g transform={`translate(60 ${TOP[head] - (small ? 20.5 : 18)}) scale(${scale}) translate(-128 -34)`}><g className="blip-sign">
      {sign ? <g key={mood} className="blip-pop">{sign}</g> : [-50, 0, 50].map(x => <g key={x} className="blip-dot" style={{ '--x': `${x}px` } as CSSProperties}><circle cx="128" cy="34" r="21" fill="var(--a)" /></g>)}
    </g></g>
  </svg>;
}

/** The same drawing as text, for a picture. It knows only what the resting Blip uses: plain elements and components without state. */
function markup(n: ReactNode): string {
  if (Array.isArray(n)) return n.map(markup).join('');
  if (!isValidElement<Record<string, unknown>>(n)) return '';
  const { children, ...rest } = n.props; if (typeof n.type === 'function') return markup((n.type as (p: object) => ReactNode)(n.props));
  if (typeof n.type !== 'string') return markup(children as ReactNode);
  return `<${n.type}${Object.entries(rest).filter(([k]) => k !== 'className' && k !== 'style').map(([k, v]) => ` ${k.replace(/^stroke[WL]\w+$/, x => x.replace(/[A-Z]/g, y => `-${y.toLowerCase()}`))}="${v}"`).join('')}>${markup(children as ReactNode)}</${n.type}>`;
}
const pictures = new Map<string, string>();
/** Resting Blips as one picture, made once for every set of heads and colors: a row of a long list then loads one image, not one for each agent. Each next one stands `step` of the width of a face further. Below 24 px the eyes are bigger, so it is meant for small faces. The box reaches 12 units higher than the drawing, because the ball can stick out. */
export function picture(faces: [head: Head, color: string][], step = 1) {
  const id = `${faces.join(' ')} ${step}`, ready = pictures.get(id); if (ready) return ready;
  const one = ([head, color]: [Head, string], i: number) => `<svg x="${i * step * 110}" width="110" height="122" viewBox="5 -12 110 122">${markup(Blip({ head, size: 18 }).props.children).replaceAll('var(--a)', color)}</svg>`;
  const address = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${110 + (faces.length - 1) * step * 110} 122">${faces.map(one).join('')}</svg>`)}`;
  pictures.set(id, address); return address;
}
