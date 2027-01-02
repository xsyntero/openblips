import type { ProjectRow } from '../src/shared/ipc.ts';

/** From the most recently used. */
export const inOrder = (p: Record<string, ProjectRow>) => Object.values(p).sort((a, b) => b.changedAt - a.changedAt);
/** Pinned projects are always at the top of the list. */
export const forSidebar = (p: Record<string, ProjectRow>) => inOrder(p).sort((a, b) => +!!b.pinned - +!!a.pinned);
