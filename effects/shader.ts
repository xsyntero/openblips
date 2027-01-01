// Puts one of the Paper Shaders over the picture of an element and keeps it in step with the page's CSS.
import { ShaderMount, ShaderFitOptions, type ShaderMountUniforms } from '@paper-design/shaders';
import { each, number, onStill, still, style } from './shared.ts';
/** Where the mouse is over the element: 0 at the left edge, 1 at the right one. */
interface Pointer { x: number | null }
interface Options {
  code: string; prepare: (el: HTMLElement) => Promise<ShaderMountUniforms>; live: (el: HTMLElement, pointer: Pointer) => ShaderMountUniforms;
  fit?: keyof typeof ShaderFitOptions; speed?: number; mipmaps?: string[]; zoom?: number; mouse?: boolean;
}
/** `fixed`: uniforms that never change. `live(el, pointer)`: those read again after a change of size, theme or the mouse. */
export function shader(name: string, { code, prepare, live, fit = 'contain', speed = 0, mipmaps = ['u_image'], zoom = 1, mouse = false }: Options) {
  const at = `[data-fx="${name}"]`;
  style(`:where(${at}){position:relative;overflow:hidden;overflow:clip;margin:0}${at}>:is(img,svg,picture){display:block;width:100%;height:100%}${at} img{width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 50%;scale:${zoom}}${at}>.fx-paint{position:absolute;inset:0;pointer-events:none}${at}.fx-on.fx-whole>svg{opacity:0}`);
  each(name, async el => {
    const fixed = await prepare(el), paint = document.createElement('div'); paint.className = 'fx-paint'; paint.setAttribute('aria-hidden', 'true'); paint.style.maskImage = el.dataset.from ? `linear-gradient(transparent ${el.dataset.from}, #000 calc(${el.dataset.from} + 7%))` : '';
    const pointer: Pointer = { x: null }, pace = () => (still() ? 0 : speed * number(el, 'speed', 1)), now = () => ({ u_scale: zoom * number(el, 'scale', 1), u_offsetX: number(el, 'x', 0), u_offsetY: number(el, 'y', 0), ...live(el, pointer) });
    el.append(paint); let mount: ShaderMount; try { mount = new ShaderMount(paint, code, { u_fit: ShaderFitOptions[fit], u_rotation: 0, u_originX: .5, u_originY: .5, u_worldWidth: 0, u_worldHeight: 0, ...fixed, ...now() }, undefined, pace(), 0, 1, 2.4e6, mipmaps); } catch (e) { paint.remove(); throw e; }
    el.classList.add('fx-on'); if (!el.dataset.from) el.classList.add('fx-whole');
    let waiting = 0; const again = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; mount.setUniforms(now()); }); };
    new ResizeObserver(again).observe(el); onStill(() => mount.setSpeed(pace()));
    const watch = new MutationObserver(again); for (const x of new Set([el, document.documentElement, document.body])) watch.observe(x, { attributes: true, attributeFilter: ['style', 'data-theme', ...(x === el ? [] : ['class'])] });
    // The mouse counts over the whole area, also over text lying on the picture.
    if (mouse && el.dataset.mouse !== 'off') addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = el.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return; pointer.x = (e.clientX - b.left) / b.width; again(); }, { passive: true });
  });
}
