/* A pinned scene: <section data-fx="scene"><div class="fx-stage">a picture <ol class="fx-steps"><li>…</li></ol></div></section>.
   While scrolling it sets --p (0 to 1, the whole way) on the section, marks the current step with .fx-now and sends "fx:progress" with { p, step }, for drawings made in code. Optional: data-length="1", how many screens one step takes.
   Less motion or a very low window: nothing is pinned, all steps are visible and --p is 1. */
(() => {
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-fx-still') || innerHeight < 480;
  function start(el) {
    const steps = [...el.querySelectorAll('.fx-steps>li')], length = Number(el.dataset.length) || 1; if (!steps.length) return;
    let p = 0, frame = 0, on = null, last = 0;
    const tell = () => { const step = Math.min(steps.length - 1, Math.floor(p * steps.length)); el.style.setProperty('--p', p.toFixed(4)); if (on) steps.forEach((s, i) => { s.classList.toggle('fx-now', i === step); s.classList.toggle('fx-past', i < step); }); el.dispatchEvent(new CustomEvent('fx:progress', { detail: { p, step } })); };
    const goal = () => { const b = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - innerHeight))); };
    // The picture catches up softly, so a mouse wheel doesn't make it jump.
    const move = ms => { const d = Math.min(.05, (ms - last) / 1000), g = goal(); last = ms; p += (g - p) * (1 - Math.exp(-d * 12)); if (Math.abs(g - p) < .0005) p = g; tell(); frame = p === g ? 0 : requestAnimationFrame(move); };
    const scroll = () => { if (on && !frame) { last = performance.now(); frame = requestAnimationFrame(move); } };
    const decide = () => { const may = !still(); if (may !== on) { on = may; cancelAnimationFrame(frame); frame = 0; el.classList.toggle('fx-on', on); el.style.height = on ? `${(steps.length * length + 1) * 100}vh` : ''; if (!on) steps.forEach(s => s.classList.remove('fx-now', 'fx-past')); p = on ? goal() : 1; tell(); } else scroll(); };
    addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', decide); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', decide); new MutationObserver(decide).observe(document.documentElement, { attributes: true, attributeFilter: ['data-fx-still'] });
    // A link or a button reached with Tab brings its step into view.
    el.addEventListener('focusin', e => { const i = steps.findIndex(s => s.contains(e.target)); if (on && i >= 0 && !steps[i].classList.contains('fx-now')) scrollTo({ top: scrollY + el.getBoundingClientRect().top + (el.offsetHeight - innerHeight) * (i + .5) / steps.length, behavior: 'instant' }); });
    decide();
  }
  const all = () => document.querySelectorAll('[data-fx=scene]').forEach(start); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
