// What every effect needs. A page marks an element with data-fx="name" and adds one script. Without the script, without WebGL or with an error, the page keeps its ordinary content.
/** An element marked on the page. */
export type Marked = HTMLElement & { fxStarted?: boolean };
declare global {
  /** Copies of the page's own photos, added by the scripts effects/photo-….js. */
  interface Window { fxPhotos?: Record<string, string> }
}
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => quiet.matches || document.documentElement.hasAttribute('data-fx-still');
/** Calls back when the visitor turns motion on or off (in the system, or with the attribute data-fx-still on <html>). */
export function onStill(call: () => void) { quiet.addEventListener('change', call); new MutationObserver(call).observe(document.documentElement, { attributes: true, attributeFilter: ['data-fx-still'] }); }
/** A word for the visitor, in the page's language, unless the page gives its own: data-close="Zamknij". */
export const word = (el: HTMLElement, name: string, pl: string, en: string) => el.dataset[name] ?? (document.documentElement.lang.startsWith('pl') ? pl : en);
/** Starts the effect on every marked element, once. */
export function each(name: string, start: (el: HTMLElement) => unknown) {
  const all = () => { for (const el of document.querySelectorAll<Marked>(`[data-fx="${name}"]`)) if (!el.fxStarted) { el.fxStarted = true; Promise.resolve().then(() => start(el)).catch(e => console.error(`Effect "${name}": ${e?.message ?? e}`)); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
}
export const style = (text: string) => { const s = document.createElement('style'); s.textContent = text; document.head.prepend(s); };

let pen: CanvasRenderingContext2D | null | undefined; const probe = () => (pen ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
/** A color from a CSS variable, in any notation the browser knows, as [r, g, b, a] from 0 to 1. */
export function color(el: HTMLElement, name: string, fallback: string) {
  const p = probe()!, ask = document.createElement('span'); ask.style.cssText = `display:none;color:var(${name},${fallback})`; el.append(ask); const c = getComputedStyle(ask).color; ask.remove();
  p.clearRect(0, 0, 1, 1); p.fillStyle = c; p.fillRect(0, 0, 1, 1); return [...p.getImageData(0, 0, 1, 1).data].map(x => x / 255);
}
export const number = (el: HTMLElement, name: string, fallback: number) => { const v = parseFloat(el.dataset[name] ?? getComputedStyle(el).getPropertyValue(`--fx-${name}`)); return Number.isFinite(v) ? v : fallback; };

const load = (src: string) => new Promise<HTMLImageElement>((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error('the picture did not load')); i.src = src; });
export const toImage = (blob: Blob) => load(URL.createObjectURL(blob));
/** The browser writes a number down by itself, so numbers may be given as they are. */
interface Copy extends SVGSVGElement { setAttribute(name: string, value: string | number): void }
const LOOK = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-opacity', 'opacity', 'stop-color', 'stop-opacity', 'visibility', 'display'];
/** A drawing from the page as a picture, with the colors it has from the page's CSS. `shape`: everything in black, only the outline counts. */
export function drawing(svg: SVGSVGElement, shape = false) {
  const copy = svg.cloneNode(true) as Copy, from: Element[] = [svg, ...svg.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll<SVGElement>('*')];
  from.forEach((e, i) => { const s = getComputedStyle(e); for (const k of LOOK) { let v = s.getPropertyValue(k); if (k === 'visibility' && i === 0) continue; if (shape && (k === 'fill' || k === 'stroke') && v !== 'none') v = '#000'; if (v) to[i]!.style.setProperty(k, v); } });
  const box = svg.viewBox.baseVal, b = svg.getBoundingClientRect(), w = box?.width || b.width || 1, h = box?.height || b.height || 1, k = (shape ? 1000 : 1800) / Math.max(w, h);
  if (!box?.width) copy.setAttribute('viewBox', `0 0 ${w} ${h}`); copy.setAttribute('width', Math.round(w * k)); copy.setAttribute('height', Math.round(h * k)); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); (copy.style as { opacity: string | number }).opacity = 1;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}
/** The picture inside the element: a drawing, or a photo. A page opened from the disk may not read its own photos, so the "effect" tool keeps a copy in effects/photo-….js. */
export async function picture(el: HTMLElement) {
  const svg = el.querySelector<SVGSVGElement>(':scope > svg'); if (svg) return load(drawing(svg));
  const img = el.querySelector('img'); if (!img) throw new Error('put an <img> or an <svg> inside the element');
  const src = img.getAttribute('src')!.replace(/^(\.{0,2}\/)+/, ''), copy = window.fxPhotos?.[src];
  if (!copy && !src.startsWith('data:')) console.error(`The photo ${src} stands still when the page is opened from the disk. Call the "effect" tool with photo: "${src}" and add the script it names.`);
  const ready = await load(copy ?? img.src); if (!copy && location.protocol === 'file:' && !src.startsWith('data:')) throw new Error('the photo has no copy for pages opened from the disk'); return ready;
}
