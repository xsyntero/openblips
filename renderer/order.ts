/** From the most recently used. */
export const inOrder = p => Object.values(p).sort((a, b) => b.changedAt - a.changedAt);
/** Pinned projects are always at the top of the list. */
export const forSidebar = p => inOrder(p).sort((a, b) => +!!b.pinned - +!!a.pinned);
