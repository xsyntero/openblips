// Motion of the window: short moves on transform and opacity, run by the compositor. At rest nothing moves. The store adds .still to <html> when the user turned the animations off.
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)');
/** A hidden test window: nothing fades in or out either. */
export const INSTANT = new URLSearchParams(location.search).has('still');
/** Everything changes at once: in tests, with the animations turned off and when Windows asks for less motion. */
export const still = () => INSTANT || REDUCED.matches || document.documentElement.classList.contains('still');
export const EASE = 'cubic-bezier(.2,.8,.3,1)';
/** Plays once and leaves the element as the styles say. A new move does not wait for the old one. */
export const play = (e: Element | null | undefined, frames: Keyframe[], o: KeyframeAnimationOptions) => (e && !still() ? e.animate(frames, { easing: EASE, fill: 'backwards', ...o }) : null);

/** A working agent is drawn 24 times a second, like a film, whatever the screen can do. On a 180 Hz screen this costs less than half and looks the same. */
const FILM = 24;
export function film(e: Element) {
  for (const a of e.getAnimations({ subtree: true })) { const t = a.effect?.getTiming(); if (t?.iterations === Infinity && typeof t.duration === 'number') a.effect!.updateTiming({ easing: `steps(${Math.max(2, Math.round(t.duration * FILM / 1000))})` }); }
}
