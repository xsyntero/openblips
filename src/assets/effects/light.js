/* Cards lit by the cursor: <div data-fx="light"> with cards as its children. The light follows the mouse over the whole group and goes to the card reached with the keyboard. It answers the hand, so it also works with reduced motion. */
(() => {
  function start(group) {
    let point = null, frame = 0;
    const draw = () => { frame = 0; if (!point) return; const boxes = [...group.children].map(c => [c, c.getBoundingClientRect()]); for (const [c, b] of boxes) { c.style.setProperty('--x', `${Math.round(point.x - b.left)}px`); c.style.setProperty('--y', `${Math.round(point.y - b.top)}px`); } };
    const to = (x, y) => { point = { x, y }; group.classList.add('fx-lit'); if (!frame) frame = requestAnimationFrame(draw); };
    const rest = () => { point = null; group.classList.remove('fx-lit'); for (const c of group.children) { c.style.removeProperty('--x'); c.style.removeProperty('--y'); } };
    group.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') to(e.clientX, e.clientY); }, { passive: true }); group.addEventListener('pointerleave', rest);
    group.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; const c = [...group.children].find(x => x.contains(e.target)), b = c?.getBoundingClientRect(); if (b) to(b.left + b.width / 2, b.top + b.height * .2); }); group.addEventListener('focusout', e => { if (!group.contains(e.relatedTarget)) rest(); });
  }
  const all = () => document.querySelectorAll('[data-fx=light]').forEach(start); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
