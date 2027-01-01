// Blips: bots with an antenna. The head shape says who it is, the eyes on the screen say what it is doing. The motion is in styles.css (.blip).
// The user picks the shape and the color. Head keys are in src/appearance.mjs. The head and antenna are one flat outline on a 120 grid.
const HEADS = {
  soft: 'M16.5 69C16.5 46.28 25.78 37 48.5 37L71.5 37C94.22 37 103.5 46.28 103.5 69L103.5 72C103.5 94.72 94.22 104 71.5 104L48.5 104C25.78 104 16.5 94.72 16.5 72zM48.6 37A7 7 0 0 0 55.6 30V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V30A7 7 0 0 0 71.4 37V45H48.6z',
  box: 'M16 54.36C16 43.45 20.45 39 31.36 39L88.64 39C99.55 39 104 43.45 104 54.36L104 88.64C104 99.55 99.55 104 88.64 104L31.36 104C20.45 104 16 99.55 16 88.64zM48.6 39A7 7 0 0 0 55.6 32V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V32A7 7 0 0 0 71.4 39V47H48.6z',
  ball: 'M60 31C83 31 100 46.73 100 68S83 105 60 105S20 89.28 20 68S37 31 60 31zM50.96 32.04A6 6 0 0 0 55.6 26.19V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V26.19A6 6 0 0 0 69.04 32.04V40.04H50.96z',
  balloon: 'M60 32C85 32 103 51 103 76C103 95 93.5 104 77 104H43C26.5 104 17 95 17 76C17 51 35 32 60 32zM50.9 33A6 6 0 0 0 55.6 27.14V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V27.14A6 6 0 0 0 69.1 33V41H50.9z',
  crystal: 'M28.55 45.54C33.13 38.77 38.34 36 46.52 36L73.48 36C81.66 36 86.87 38.77 91.45 45.54L101.55 60.46C106.13 67.23 106.13 72.77 101.55 79.54L91.45 94.46C86.87 101.23 81.66 104 73.48 104L46.52 104C38.34 104 33.13 101.23 28.55 94.46L18.45 79.54C13.87 72.77 13.87 67.23 18.45 60.46zM48.6 36A7 7 0 0 0 55.6 29V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V29A7 7 0 0 0 71.4 36V44H48.6z',
  capsule: 'M11 74.44C11 53.54 19.54 45 40.44 45L79.56 45C100.46 45 109 53.54 109 74.44L109 74.56C109 95.46 100.46 104 79.56 104L40.44 104C19.54 104 11 95.46 11 74.56zM48.6 45A7 7 0 0 0 55.6 38V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V38A7 7 0 0 0 71.4 45V53H48.6z',
  house: 'M50.45 33.44C57.23 28.87 62.77 28.87 69.55 33.44L93.45 49.56C100.23 54.13 103 59.34 103 67.52L103 87.36C103 99.17 98.17 104 86.36 104L33.64 104C21.83 104 17 99.17 17 87.36L17 67.52C17 59.34 19.77 54.13 26.55 49.56zM53.4 31.45A5 5 0 0 0 55.6 27.31V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V27.31A5 5 0 0 0 66.6 31.45V39.45H53.4z',
  bucket: 'M14.48 50.86C12.72 41.02 16.08 37 26.08 37L93.92 37C103.92 37 107.28 41.02 105.52 50.86L99.16 86.36C96.92 98.88 90.8 104 78.08 104L41.92 104C29.2 104 23.08 98.88 20.84 86.36zM48.6 37A7 7 0 0 0 55.6 30V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V30A7 7 0 0 0 71.4 37V45H48.6z',
  cone: 'M24.53 53.67C27.71 40.42 34.57 35 48.2 35L71.8 35C85.43 35 92.29 40.42 95.47 53.67L103.93 89.06C106.46 99.67 103.05 104 92.14 104L27.86 104C16.95 104 13.54 99.67 16.07 89.06zM48.6 35A7 7 0 0 0 55.6 28V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V28A7 7 0 0 0 71.4 35V43H48.6z',
  ears: 'M21 57.2C21 43.57 26.57 38 40.2 38L79.8 38C93.43 38 99 43.57 99 57.2L99 84.8C99 98.43 93.43 104 79.8 104L40.2 104C26.57 104 21 98.43 21 84.8zM11 64.68C11 59.23 13.23 57 18.68 57L32.32 57C37.77 57 40 59.23 40 64.68L40 77.32C40 82.77 37.77 85 32.32 85L18.68 85C13.23 85 11 82.77 11 77.32zM80 64.68C80 59.23 82.23 57 87.68 57L101.32 57C106.77 57 109 59.23 109 64.68L109 77.32C109 82.77 106.77 85 101.32 85L87.68 85C82.23 85 80 82.77 80 77.32zM48.6 38A7 7 0 0 0 55.6 31V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V31A7 7 0 0 0 71.4 38V46H48.6z',
  cloud: 'M33 104C18.5 104 9 95 9 82C9 70 14.5 61 23.5 57.5C26 42 41 32 60 32C79 32 94 42 96.5 57.5C105.5 61 111 70 111 82C111 95 101.5 104 87 104zM51.02 33.08A6 6 0 0 0 55.6 27.25V23.54A5 5 0 0 0 53.84 19.73A9.5 9.5 0 1 1 66.16 19.73A5 5 0 0 0 64.4 23.54V27.25A6 6 0 0 0 68.98 33.08V41.08H51.02z',
};
const SCREEN = 'M27 69.99C27 55.09 33.09 49 47.99 49L72.01 49C86.91 49 93 55.09 93 69.99L93 70.01C93 84.91 86.91 91 72.01 91L47.99 91C33.09 91 27 84.91 27 70.01z';
/** How much lower the screen sits in heads that start lower. */
const LOWER = { capsule: 5, house: 1, cloud: 3 };
const BOTH = [46, 74];
const Stroke = ({ d }) => <path d={d} fill="none" stroke="#fff" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />;
const Bars = ({ w, h, r = w / 2 }) => BOTH.map(x => <rect key={x} x={x - w / 2} y={70 - h / 2} width={w} height={h} rx={r} fill="#fff" />);
const Shape = ({ d }) => <path d={d} fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />;
const PLAIN = {
  soft: <Bars w={10.5} h={20} />, box: <Bars w={15} h={15} r={4} />, capsule: <Bars w={20} h={11} r={5.5} />, house: BOTH.map(x => <Shape key={x} d={`M${x} 60.5l8 9.5-8 9.5-8-9.5z`} />), bucket: BOTH.map(x => <Shape key={x} d={`M${x - 8.5} 75a8.5 8.5 0 0 1 17 0z`} />),
  ball: <><Stroke d="M41 62l9 8-9 8" /><Stroke d="M79 62l-9 8 9 8" /></>, balloon: <><Stroke d="M39 68q7 9 14 0" /><Stroke d="M67 68q7 9 14 0" /></>,
  crystal: BOTH.map(x => <g key={x}><circle cx={x} cy="70" r="10" fill="#fff" /><circle cx={x + 3} cy="70" r="4.7" fill="#1b1a1f" /></g>),
  cone: <><rect x="40.5" y="68.5" width="11" height="12" rx="4" fill="#fff" /><rect x="68.5" y="58.5" width="11" height="22" rx="4" fill="#fff" /></>,
  ears: BOTH.map(x => <Stroke key={x} d={`M${x} 62v16M${x - 8} 70h16`} />), cloud: BOTH.map(x => <circle key={x} cx={x} cy="70" r="7.8" fill="none" stroke="#fff" strokeWidth="5" />),
};
const HAPPY = <><Stroke d="M38.5 74q7.5-13 15 0" /><Stroke d="M66.5 74q7.5-13 15 0" /></>;
const EYES = { asks: <Bars w={14.5} h={26} />, sleeps: <><Stroke d="M39 71h14" /><Stroke d="M67 71h14" /></>, done: HAPPY, party: HAPPY };

/** mood: waiting, working, writes, looks, thinking, asks, sleeps, done, party. It moves only with `alive`. At small sizes the eyes are bigger so they don't disappear. */
export const Blip = ({ head, mood = 'waiting', alive = false, size = 36 }) => <svg className="blip" data-mood={mood} data-alive={alive || undefined} width={size} height={size} viewBox="5 0 110 110" aria-hidden="true">
  <g className="blip-body"><circle className="blip-wave" cx="60" cy="12.5" r="9.5" /><path d={HEADS[head]} fill="var(--a)" />
    <g transform={`translate(0 ${LOWER[head] ?? 0})`}><path d={SCREEN} fill="#1b1a1f" /><g transform={size < 24 ? 'translate(-9 -10.5) scale(1.15)' : undefined}><g className="blip-eyes">{EYES[mood] ?? PLAIN[head]}</g></g></g></g>
</svg>;
