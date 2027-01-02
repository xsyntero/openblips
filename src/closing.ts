// Closing the window: a question while the team works, the save, a short animation and the end. The limits of time are here, in the main process, so a window that hangs closes too.
import type { ClosingOrder, ClosingStep, ProjectRow } from './shared/ipc.ts';

/** How long the page may be silent before the system window asks instead of it, and before the window goes without its animation. */
export const ANSWER = 1000, LIMIT = 400;
/** How long the whole window fades: behind the cover, and when the animations are off. */
export const FADE = 24, STILL_FADE = 120;

export interface ClosingHost {
  working: () => ProjectRow[]; tell: (order: ClosingOrder) => void;
  /** Goes at once and asks nothing: the installer waits, or a test runs. */
  quiet: () => boolean;
  /** Whether the user sees the page. A minimized window can't ask or draw, so the system window asks there. */
  seen: () => boolean;
  /** The question in the system window. True: close. */
  askSystem: (list: ProjectRow[]) => boolean;
  /** Saves everything and stops the agents. */
  save: () => void; fade: (ms: number) => Promise<void>; end: () => void; log: (text: string) => void;
}
export class Closing {
  private saved = false; private leaving = false; private ended = false; private timer: NodeJS.Timeout | undefined; private host: ClosingHost;
  constructor(host: ClosingHost) { this.host = host; }
  /** Somebody wants to close the window. True: it may go right now. */
  request(): boolean {
    if (this.saved) return !this.leaving;
    const list = this.host.quiet() ? [] : this.host.working();
    if (this.host.quiet() || !this.host.seen()) { if (list.length && !this.host.askSystem(list)) return false; this.save(); return true; }
    if (!list.length) { this.leave(); return false; }
    this.host.tell(list); clearTimeout(this.timer); this.timer = setTimeout(() => { if (this.host.askSystem(this.host.working())) this.leave(); else this.host.tell(null); }, ANSWER);
    return false;
  }
  heard(step: ClosingStep) {
    if (step === 'asks' && !this.leaving) clearTimeout(this.timer);
    else if (step === 'close') this.leave();
    else if (step === 'covered' || step === 'still') this.finish(step === 'still' ? STILL_FADE : FADE);
  }
  /** Windows is shutting down: there is time only for this. A failed save must not leave a window that can't be closed. */
  save() { if (this.saved) return; this.saved = true; try { this.host.save(); } catch (e) { this.host.log(`not everything was saved while closing: ${(e as Error).message}`); } }
  /** First the save, then the animation: whatever happens to the window later, the work is on the disk. */
  private leave() { if (this.leaving) return; clearTimeout(this.timer); this.leaving = true; this.save(); this.host.tell('cover'); this.timer = setTimeout(() => this.finish(FADE), LIMIT); }
  private finish(ms: number) { if (!this.leaving || this.ended) return; this.ended = true; clearTimeout(this.timer); this.host.fade(ms).then(() => this.host.end()); }
}
