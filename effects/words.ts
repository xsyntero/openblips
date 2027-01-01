// A sentence that lights up word by word while scrolling. Adapted from "Text Reveal" by Magic UI, without React.
import { each, number, onStill, still, style } from './shared.ts';
style('[data-fx="words"].fx-on{display:block}[data-fx="words"].fx-on>.fx-screen{position:sticky;top:0;display:flex;align-items:center;min-height:100vh;min-height:100svh}[data-fx="words"] .fx-word{transition:color .25s}[data-fx="words"].fx-on .fx-word:not(.fx-lit){color:var(--fx-dim,color-mix(in srgb,currentColor 55%,transparent))}');
each('words', el => {
  const text = el.textContent.trim().replace(/\s+/g, ' '), screen = document.createElement('span'), line = document.createElement('span'), words = text.split(' ').map(t => { const s = document.createElement('span'); s.className = 'fx-word'; s.textContent = t; return s; });
  words.forEach((w, i) => line.append(i ? ' ' : '', w)); screen.className = 'fx-screen'; screen.append(line); el.replaceChildren(screen); let frame = 0;
  const draw = () => { frame = 0; const b = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - innerHeight))), lit = Math.ceil(p * words.length * 1.08); words.forEach((w, i) => w.classList.toggle('fx-lit', i < lit)); };
  const ask = () => { frame ||= requestAnimationFrame(draw); }, decide = () => { const on = !still(); el.classList.toggle('fx-on', on); el.style.height = on ? `${100 + 100 * number(el, 'length', 1.5)}vh` : ''; ask(); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onStill(decide); decide();
});
