// The only link between the window and the main process. The window runs in a sandbox, so Vite builds this file into one ordinary script: src/window/dist/preload.cjs.
import { contextBridge, ipcRenderer } from 'electron';
import { CHANNELS } from '../shared/ipc.ts';

const f = (n: string) => (...a: unknown[]) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('team', {
  ...Object.fromEntries(CHANNELS.map(n => [n, f(n)])),
  listen: (cb: (type: string, data: unknown, id: string | null) => void) => ipcRenderer.on('event', (_e, type, data, id) => cb(type, data, id)),
});
