import type { Team } from '../src/shared/ipc.ts';

declare global {
  /** The connection with the main process, put here by src/window/preload.ts. */
  interface Window { team: Team }
}
