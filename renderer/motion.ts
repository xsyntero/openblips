// Motion of the window: short moves on transform and opacity, run by the compositor. At rest nothing moves. The store adds .still to <html> when the user turned the animations off.
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)');
/** A hidden test window: nothing fades in or out either. */
export const INSTANT = new URLSearchParams(location.search).has('still');
/** Everything changes at once: in tests, with the animations turned off and when Windows asks for less motion. */
export const still = () => INSTANT || REDUCED.matches || document.documentElement.classList.contains('still');
export const EASE = 'cubic-bezier(.2,.8,.3,1)';
/** Plays once and leaves the element as the styles say. A new move does not wait for the old one. */
export const play = (e: Element | null | undefined, frames: Keyframe[], o: KeyframeAnimationOptions) => (e && !still() ? e.animate(frames, { easing: EASE, fill: 'backwards', ...o }) : null);

/** Everything that moves without end is drawn 24 times a second, like a film, whatever the screen can do. All of it takes the next step at the same moment: with a rhythm of its own each part would ask for a new picture of the window by itself, and with a dozen parts there were 80 of them a second. */
const FRAME = 1000 / 24, whole = (ms: number) => Math.round(ms / FRAME) * FRAME;
let started: Element[] = [];
/** One pass for all that started in this frame: first only reading, then only writing, so the styles are counted once and not for every agent again. */
function align() {
  const all = started.filter(e => e.isConnected && !e.closest('.update-scene')).flatMap(e => e.getAnimations()); started = [];
  for (const a of new Set(all)) {
    const t = a.effect?.getTiming(); if (t?.iterations !== Infinity || typeof t.duration !== 'number' || typeof a.startTime !== 'number') continue;
    const steps = Math.max(2, Math.round(t.duration / FRAME)); a.effect!.updateTiming({ duration: steps * FRAME, delay: whole(t.delay ?? 0), easing: `steps(${steps})` }); a.startTime = whole(a.startTime);
  }
}
// The update scene keeps its own clock, shared by three programs, so it stays as it is.
document.addEventListener('animationstart', e => { if (!started.length) requestAnimationFrame(align); started.push(e.target as Element); });
