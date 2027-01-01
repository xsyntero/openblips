// A readability check of the page from test/toolbox.ts: electron test/readability.ts <page folder> <screenshots folder>
import { app, protocol } from 'electron';
import fs from 'node:fs'; import path from 'node:path';
import { Browser } from '../src/browser.ts'; import type { TestTool, BrowserTools } from './types.ts';
const [page, where] = process.argv.slice(-2) as [string, string]; fs.mkdirSync(where, { recursive: true });
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  const type: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
  const p = new Browser({ address: 'projekt://p-proba/', serve: s => s.protocol.handle('projekt', z => { const f = path.join(page, decodeURIComponent(new URL(z.url).pathname)); return fs.existsSync(f) ? new Response(fs.readFileSync(f), { headers: { 'content-type': type[path.extname(f)] ?? 'image/svg+xml' } }) : new Response('', { status: 404 }); }) });
  try { const t = Object.fromEntries((p.tools({}) as TestTool[]).map(x => [x.name, x.handler])) as BrowserTools;
    for (const width of [1280, 390]) { const o = await t.open({ width }, {}); fs.writeFileSync(path.join(where, `${width}.jpg`), Buffer.from(o.content[1]!.data!, 'base64')); const s = Date.now(), c = await t.readability({}, {}); console.log(width, Date.now() - s, 'ms', c.isError ? 'ERROR' : '', c.content[0]!.text); }
    for (const width of [390, 1280]) { await t.open({ width }, {}); await p.js(`window.sl = []; for (const n of ['pointerdown', 'pointerup']) addEventListener(n, e => sl.push([n, e.pointerType, Math.round(e.clientX), performance.now()])); 1`); await t.click_element({ element: 'canvas', point: { x: 200, y: 60 }, hold: 800 }, {}); console.log('hold', width, await p.js(`sl.map(x => x.slice(0, 3).join(' ')).join(', ') + ', ' + Math.round(sl.at(-1)[3] - sl[0][3]) + ' ms'`)); }
    console.log('fonts not loaded:', await p.js(`[...document.fonts].filter(f => f.status === 'error').map(f => f.family).join()`) || 'missing');
  } catch (e) { console.log('ERROR', (e as Error).stack); } app.exit(0);
});
