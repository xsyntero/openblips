import { useEffect, useState } from 'react';

const STILL = '(prefers-reduced-motion: reduce)';

/** `wanted` is false without JavaScript and when the visitor asked for less motion. `seen` is false off the screen and in a hidden tab. */
export const useMotion = ref => {
  const [motion, setMotion] = useState({ wanted: false, seen: false });
  useEffect(() => {
    const still = matchMedia(STILL);
    let onScreen = false;
    const update = () => setMotion({ wanted: !still.matches, seen: onScreen && !document.hidden });
    const observer = new IntersectionObserver(entries => { onScreen = entries.at(-1).isIntersecting; update(); });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); still.removeEventListener('change', update); };
  }, [ref]);
  return motion;
};

/** One light follows the visitor down the page. Every section names its color, place and strength in data-light="color x y strength"
 *  (x and y from 0 to 1 on the screen), and may change them at any time. The color fades in CSS, the place follows here. */
export const useLight = ref => {
  useEffect(() => {
    const light = ref.current, still = matchMedia(STILL), sections = [...document.querySelectorAll('[data-light]')];
    let now = null, want = null, frame = 0;
    const aim = () => {
      const line = innerHeight * .55, section = sections.findLast(s => s.getBoundingClientRect().top <= line) ?? sections[0];
      const [color, x, y, power] = section.dataset.light.split(' ');
      const { top, height } = section.getBoundingClientRect(), passed = Math.min(1, Math.max(0, (line - top) / height));
      light.style.setProperty('--light', color);
      want = [x * innerWidth, (Number(y) + (.5 - passed) * .16) * innerHeight, Number(power)];
      now ??= [want[0], want[1], 0];
    };
    const draw = () => {
      frame = 0;
      now = now.map((v, i) => still.matches ? want[i] : v + (want[i] - v) * .07);
      light.style.transform = `translate3d(${now[0].toFixed(1)}px,${now[1].toFixed(1)}px,0)`;
      light.style.opacity = now[2].toFixed(3);
      if (Math.abs(now[0] - want[0]) + Math.abs(now[1] - want[1]) > .6 || Math.abs(now[2] - want[2]) > .004) frame = requestAnimationFrame(draw);
    };
    const update = () => { aim(); frame ||= requestAnimationFrame(draw); };
    const changes = new MutationObserver(update);
    sections.forEach(s => changes.observe(s, { attributeFilter: ['data-light'] }));
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
    return () => { cancelAnimationFrame(frame); changes.disconnect(); removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, [ref]);
};

/** How far the eyes may move, in the units of the drawing, and how close the pointer must be for a full look to the side. */
const REACH = 7, NEAR = 280;

/** Blips with the class `gaze` look at the pointer, or at the element reached with the keyboard. */
export const useGaze = () => {
  useEffect(() => {
    const shown = new Set(), still = matchMedia(STILL);
    let point = null, frame = 0;
    const look = () => {
      frame = 0;
      const spots = [...shown].map(blip => [blip, blip.getBoundingClientRect()]);
      for (const [blip, b] of spots) {
        const dx = point ? point[0] - b.left - b.width / 2 : 0, dy = point ? point[1] - b.top - b.height * .6 : 0, far = Math.hypot(dx, dy) || 1, reach = Math.min(1, far / NEAR) * REACH;
        blip.style.setProperty('--gx', (dx / far * reach).toFixed(2));
        blip.style.setProperty('--gy', (dy / far * reach).toFixed(2));
      }
    };
    const later = () => { if (!still.matches) frame ||= requestAnimationFrame(look); };
    const pointer = event => { point = [event.clientX, event.clientY]; later(); };
    const away = () => { point = null; later(); };
    const focus = event => { if (!event.target.matches(':focus-visible')) return; const b = event.target.getBoundingClientRect(); point = [b.left + b.width / 2, b.top + b.height / 2]; later(); };
    const observer = new IntersectionObserver(entries => { for (const { target, isIntersecting } of entries) shown[isIntersecting ? 'add' : 'delete'](target); later(); });
    document.querySelectorAll('.gaze').forEach(blip => observer.observe(blip));
    addEventListener('pointermove', pointer, { passive: true });
    addEventListener('pointerdown', pointer, { passive: true });
    addEventListener('scroll', later, { passive: true });
    document.documentElement.addEventListener('pointerleave', away);
    document.addEventListener('focusin', focus);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); removeEventListener('pointermove', pointer); removeEventListener('pointerdown', pointer); removeEventListener('scroll', later); document.documentElement.removeEventListener('pointerleave', away); document.removeEventListener('focusin', focus); };
  }, []);
};
