import { useEffect, useState } from 'react';

/** `wanted` is false without JavaScript and when the visitor asked for less motion. `seen` is false off the screen and in a hidden tab. */
export const useMotion = ref => {
  const [motion, setMotion] = useState({ wanted: false, seen: false });
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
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
