// A turning globe with marked places. Drawn by cobe; the settings and the way it turns are adapted from "Globe" by Magic UI.
import createGlobe from 'cobe';
import { color, each, number, still, style } from './shared.ts';
style('[data-fx="globe"]{aspect-ratio:1}:where([data-fx="globe"]){position:relative}[data-fx="globe"]>canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y;contain:layout paint size}[data-fx="globe"]>canvas:active{cursor:grabbing}');
each('globe', el => {
  const canvas = document.createElement('canvas'); { const test = document.createElement('canvas'); if (!(test.getContext('webgl2') || test.getContext('webgl'))) return; }
  const places = (el.dataset.places ?? '').split(';').map(p => p.split(',').map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite)) as [number, number][]; if (!places.length) throw new Error('give the places in data-places="52.2,21; 51.5,-0.1" (latitude, longitude)');
  const markers = places.map(location => ({ location, size: number(el, 'dot', .07) })); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', el.dataset.label ?? (el.textContent.trim() || 'Globe')); el.append(canvas);
  const rgb = (n: string, f: string) => color(el, n, f).slice(0, 3) as [number, number, number], colors = () => { const back = rgb('--fx-back', '#08211c'), dark = .2126 * back[0] + .7152 * back[1] + .0722 * back[2] < .5 ? 1 : 0; return { dark, mapBrightness: dark ? 9 : 5, baseColor: rgb('--fx-land', dark ? '#4d9e85' : '#ffffff'), markerColor: rgb('--fx-place', dark ? '#ffd133' : '#d6381f'), glowColor: back }; };
  // The first place on the list starts in front.
  let look = colors(), size = Math.max(1, el.clientWidth) * 2, turn = Math.PI * 1.5 - places[0]![1] * Math.PI / 180, aim = turn, hold: number | null = null;
  const globe = createGlobe(canvas, { devicePixelRatio: 2, width: size, height: size, phi: turn, theta: .5, diffuse: 1.6, mapSamples: 24000, markers, ...look, onRender: () => { if (hold === null && !still()) aim += .003 * number(el, 'speed', 1); turn += (aim - turn) * .12; return { ...look, phi: turn, width: size, height: size }; } });
  new ResizeObserver(() => { size = Math.max(1, el.clientWidth) * 2; }).observe(el); new IntersectionObserver(([e]) => globe.toggle(e!.isIntersecting)).observe(el);
  const watch = new MutationObserver(() => { look = colors(); }); for (const x of [document.documentElement, document.body]) watch.observe(x, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  canvas.addEventListener('pointerdown', e => { hold = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (hold !== null) { aim += (e.clientX - hold) / 160; hold = e.clientX; } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { hold = null; });
});
