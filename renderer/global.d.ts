import type { Team } from '../src/shared/ipc.ts';

declare global {
  /** The connection with the main process, put here by src/window/preload.ts. */
  interface Window { team: Team }
  /** Where the buttons of Windows leave room for the page. Not in the types of TypeScript yet. */
  interface Navigator { windowControlsOverlay?: { getTitlebarAreaRect(): DOMRect } }
}
