// The cover of the window while it opens and closes, and the question before closing when the team works. When to save and when to end is decided in src/closing.ts.
import { useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import { useStore, set, closingStep, painted } from '../store.ts';
import { play, still } from '../motion.ts';
import { T } from '../text.ts';
import { clsx, Face } from './primitives.tsx';
import { BRAND, MARK } from './logo.tsx';
import type { ProjectRow } from '../../src/shared/ipc.ts';

/** The middle of the cross. Windows draws it above the page and says only where its three buttons begin. */
function cross(): [x: number, y: number] {
  const bar = navigator.windowControlsOverlay?.getTitlebarAreaRect(), buttons = bar?.width ? innerWidth - bar.right : 138;
  return [innerWidth - buttons / 6, (bar?.height || 52) / 2];
}
/** Puts the disk around a point, big enough to reach the farthest corner. */
function around(disk: HTMLElement, [x, y]: [x: number, y: number]) {
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4; Object.assign(disk.style, { width: `${2 * r}px`, height: `${2 * r}px`, left: `${x - r}px`, top: `${y - r}px` });
}
const SHUT = 'scaleY(.1)';
interface Parts { disk: RefObject<HTMLSpanElement | null>; blip: RefObject<SVGSVGElement | null>; eyes: RefObject<SVGGElement | null> }
const Drawing = ({ disk, blip, eyes }: Parts) => { const z = MARK.regular; return <><span ref={disk} className="cover-disk" /><svg ref={blip} className="cover-blip" width="92" height="92" viewBox="0 0 256 256"><path d={z.head + z.ball} fill={BRAND.mint} /><g ref={eyes} className="mark-eyes" style={{ transform: SHUT }}><path d={z.eyes} fill={BRAND.ink} /><path d={z.glint} fill="#fff" /></g></svg></>; };
const useParts = (): Parts => ({ disk: useRef(null), blip: useRef(null), eyes: useRef(null) });

/** From the first frame the window is under a cover. Once the projects are there, the Blip opens its eyes and the cover shrinks into the logo. The window underneath already works. */
export function Opening() {
  const ready = useStore(s => s.done && !!s.state), opening = useStore(s => s.opening);
  return opening && <Uncover ready={ready} />;
}
function Uncover({ ready }: { ready: boolean }) {
  const box = useRef<HTMLDivElement>(null), parts = useParts();
  useLayoutEffect(() => {
    if (!ready) return; let live = true, running: (Animation | null)[] = []; const end = () => { if (live) { set({ opening: false }); painted(); } };
    // Two frames later the window underneath is drawn, so its first drawing takes nothing from the animation.
    const start = () => {
      if (!live) return;
      if (still()) running = [box.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })];
      else {
        const logo = document.querySelector('#sidebar header svg')?.getBoundingClientRect(); around(parts.disk.current!, logo ? [logo.x + logo.width / 2, logo.y + logo.height / 2] : [34, 32]); box.current!.classList.remove('waits');
        running = [play(parts.eyes.current, [{ transform: SHUT }, { transform: 'none' }], { duration: 120, delay: 60, fill: 'both' }), play(parts.blip.current, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }], { duration: 150, delay: 230, fill: 'both', easing: 'ease-in' }), play(parts.disk.current, [{ transform: 'none' }, { transform: 'scale(0)' }], { duration: 380, delay: 200, fill: 'both', easing: 'cubic-bezier(.5,0,.2,1)' })];
      }
      Promise.all(running.map(a => a?.finished)).then(end, () => {});
    };
    requestAnimationFrame(() => requestAnimationFrame(start)); return () => { live = false; running.forEach(a => a?.cancel()); };
  }, [ready]);
  return <div ref={box} id="opening" className="cover opens waits" aria-hidden="true"><Drawing {...parts} /></div>;
}

export function ClosingScreen() {
  const order = useStore(s => s.closing);
  return order === 'cover' ? <Cover /> : order && <Question projects={order} />;
}
/** The cover grows from the cross and the Blip shuts its eyes. Then the main process fades the whole window. */
function Cover() {
  const parts = useParts(), calm = still();
  useLayoutEffect(() => {
    if (calm) { closingStep('still'); return; }
    around(parts.disk.current!, cross()); play(parts.disk.current, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }); play(parts.blip.current, [{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 130, delay: 50 });
    play(parts.eyes.current, [{ transform: 'none' }, { transform: SHUT }], { duration: 90, delay: 140, fill: 'both' })!.finished.then(() => closingStep('covered'), () => {});
  }, []);
  return <div id="closing" className="cover" aria-hidden="true">{!calm && <Drawing {...parts} />}</div>;
}
/** The list is from the moment of closing, so that the question does not change while it is being read. The browser keeps the focus inside an open dialog and the rest of the window out of reach. */
function Question({ projects }: { projects: ProjectRow[] }) {
  const box = useRef<HTMLDialogElement>(null), stay = () => set({ closing: null }), [p] = projects, roles = useStore(s => s.roles), who = p!.who && roles[p!.who] ? p!.who : null, one = projects.length === 1 && who;
  useLayoutEffect(() => { const e = box.current!; if (!e.open) { e.showModal(); play(e, [{ transform: 'scale(.95)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170 }); } closingStep('asks'); }, [projects]);
  // Closing it, and not only removing it, gives the focus back to where it was.
  useLayoutEffect(() => { const e = box.current!; return () => e.close(); }, []);
  // Without this the shortcuts of the window and its own Escape would hear the keys too.
  const keys = (e: KeyboardEvent) => e.stopPropagation();
  return <dialog ref={box} id="closingAsks" role="alertdialog" aria-labelledby="closingTitle" aria-describedby="closingText" onKeyDown={keys} onCancel={e => { e.preventDefault(); stay(); }} className={clsx('no-drag pointer-events-auto m-auto w-[min(430px,calc(100%-40px))] rounded-[26px] border border-line-strong bg-elevated px-7 pt-7 pb-6 text-center text-ink', who && `ag-${who}`)}>
    {who && <div className="mx-auto mb-3 w-max"><Face k={who} size={76} state={p!.asks ? 'asks' : 'working'} /></div>}
    <h2 id="closingTitle" className="text-[21px] leading-tight font-semibold tracking-[-.02em] text-balance">{projects.length > 1 ? T.stillWorkingMany(projects.length) : T.closingTitle}</h2>
    <p id="closingText" className="mt-2 mb-5 break-words text-pretty text-quiet">{one ? T.closingText(roles[one]!.name, p!.name) : T.afterClosing}</p>
    <div className="flex flex-wrap justify-center gap-2"><button type="button" id="closingStay" className="btn primary" autoFocus onClick={stay}>{T.closingStay}</button><button type="button" id="closingStop" className="btn" onClick={() => closingStep('close')}>{T.closingStop}</button></div>
  </dialog>;
}
