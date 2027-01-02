// Code that runs in the project's page, not in the app. It is sent there as text, so it cannot use anything from outside itself.
/** Highlights the element under the cursor and describes the one the user clicks. */
declare global { interface Window { /** Ends the picking that is going on, or takes the outline away. */ __blipsDone?: () => void } }
export interface Picked { name: string; description: string }
export function picking() {
  window.__blipsDone?.();
  return new Promise<Picked | null>(ok => {
    const box = document.createElement('div'), style = document.createElement('style'), clean = (t: unknown, n: number) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    box.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;border:3px solid #98f5e1;border-radius:8px;background:rgb(152 245 225/.2);box-shadow:0 0 0 2px #12211f,inset 0 0 0 1.5px #12211f;display:none';
    style.textContent = '*{cursor:crosshair!important}'; document.documentElement.append(box, style);
    const under = (e: PointerEvent | MouseEvent) => { const x = document.elementFromPoint(e.clientX, e.clientY); return x && x !== document.documentElement ? x.closest('svg') ?? x : null; };
    const outline = (x: Element | null | undefined) => { if (!x) return void (box.style.display = 'none'); const b = x.getBoundingClientRect(); Object.assign(box.style, { display: 'block', left: `${b.left - 4}px`, top: `${b.top - 4}px`, width: `${b.width + 8}px`, height: `${b.height + 8}px` }); }, motion = (e: Event) => outline(under(e as PointerEvent));
    const halt = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const path = (x: Element) => { const c: string[] = []; for (let e: Element | null = x; e && e !== document.body && c.length < 5; e = e.parentElement) { if (e.id) { c.unshift(`#${e.id}`); break; } const r = [...(e.parentElement?.children ?? [])].filter(y => y.tagName === e.tagName); c.unshift(e.tagName.toLowerCase() + (r.length > 1 ? `:nth-of-type(${r.indexOf(e) + 1})` : '')); } return c.join(' > ') || 'body'; };
    const choice = (e: MouseEvent) => {
      halt(e); const x = under(e); if (!x) return; const b = x.getBoundingClientRect(), tag = x.tagName.toLowerCase(), text = clean((x as HTMLElement).innerText ??  x.textContent, 120), name = clean(x.getAttribute('aria-label') || x.getAttribute('alt') || x.getAttribute('placeholder') || text, 40);
      const heading = clean([...document.querySelectorAll<HTMLElement>('h1,h2,h3')].filter(h => h !== x && (h.compareDocumentPosition(x) & 4)).at(-1)?.innerText, 60);
      finish(x, { name, description: [`<${tag}${x.getAttribute('class') ? ` class="${clean(x.getAttribute('class'), 80)}"` : ''}>`, `CSS path: ${path(x)}`, text && `text: "${text}"`, heading && `under the heading "${heading}"`, ['canvas', 'svg'].includes(tag) && `clicked ${Math.round((e.clientX - b.left) / b.width * 100)}% from its left edge and ${Math.round((e.clientY - b.top) / b.height * 100)}% from its top edge`, `page width ${innerWidth} px`].filter(Boolean).join(', ') });
    };
    const press = (e: KeyboardEvent) => { if (e.key === 'Escape') { halt(e); finish(); } }, events = ([['pointermove', motion], ['click', choice], ['pointerdown', halt], ['pointerup', halt], ['mousedown', halt], ['mouseup', halt], ['touchstart', halt], ['keydown', press]] as [string, EventListener][]);
    // The outline of the chosen place stays while the user writes what to change in it.
    function finish(x?: Element, result: Picked | null = null) {
      for (const [n, f] of events) removeEventListener(n, f, true); style.remove(); const reposition = () => outline(x), cleanUp = () => { box.remove(); removeEventListener('scroll', reposition, true); removeEventListener('resize', reposition); delete window.__blipsDone; };
      if (x) { reposition(); addEventListener('scroll', reposition, true); addEventListener('resize', reposition); window.__blipsDone = cleanUp; } else cleanUp();
      ok(result);
    }
    window.__blipsDone = () => finish(); for (const [n, f] of events) addEventListener(n, f, { capture: true, passive: false });
  });
}
