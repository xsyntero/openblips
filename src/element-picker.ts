// Picking in the preview: a script injected into the project's frame (src/page/picking.ts), and its answer.
import { picking } from './page/picking.ts';

const box = (win, address) => win.webContents.mainFrame.framesInSubtree.find(f => f.url.startsWith(address));
/** Waits for the user to click an element. Returns { name, description } or null when they changed their mind. */
export async function pick(win, address) {
  const r = await box(win, address)?.executeJavaScript(`(${picking})()`, true).catch(() => null);
  // The project's page can return anything, so only short texts are taken.
  return typeof r?.description === 'string' ? { name: String(r.name ?? '').slice(0, 40), description: r.description.slice(0, 500) } : null;
}
export const cancelPicking = (win, address) => box(win, address)?.executeJavaScript('window.__blipsDone?.()').catch(() => {});
