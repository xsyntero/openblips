// A test of the Tester's browser without Claude: the "trap" page has deliberate faults.
import { app, protocol } from 'electron';
import fs from 'node:fs'; import path from 'node:path';
import { Browser } from '../src/browser.ts'; import type { TestTool, BrowserTools } from './types.ts';
const where = process.argv.at(-1)!; fs.mkdirSync(where, { recursive: true });
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, '../projekty/pulapka/index.html'));
  const p = new Browser({ address: 'projekt://p-pulapka/', serve: s => s.protocol.handle('projekt', z => (new URL(z.url).pathname.length < 13 ? new Response(html, { headers: { 'content-type': 'text/html' } }) : new Response('', { status: 404 }))) });
  const w = {}, t = Object.fromEntries((p.tools(w) as TestTool[]).map(x => [x.name, x.handler])) as BrowserTools; let n = 0;
  const r = async (what: keyof BrowserTools, a: object) => { const s = Date.now(), o = await t[what](a, {}); console.log(`\n■ ${what} ${JSON.stringify(a)} ${Date.now() - s} ms${o.isError ? ' ERROR' : ''}\n${o.content[0]!.text}`); const i = o.content[1]; if (i) fs.writeFileSync(path.join(where, `${++n}-${what}.jpg`), Buffer.from(i.data!, 'base64')); };
  try {
    await r('click_element', { element: 'Zamów' });
    await r('open', { width: 390 });
    await r('type_text', { element: 'Imię', text: 'Żaneta Łoś' }); await r('type_text', { element: 'Data', text: '2027-01-05' }); await r('type_text', { element: 'Smak', text: 'diavola' });
    await r('click_element', { element: 'Zamów' }); console.log('→', await p.js('o.textContent'));
    await r('open', { width: 1280 });
    await r('click_element', { element: 'Zasłonięty' }); await r('click_element', { element: 'Psuje' }); await r('click_element', { element: 'Na zewnątrz' });
    await r('click_element', { element: 'Alert' }); console.log('→', await p.js('o.textContent'));
    await r('press', { steps: [{ press: 'right', ms: 500 }, { press: 'wait', ms: 100 }] }); console.log('→', await p.js("c.getAttribute('aria-label')"));
    await r('click_element', { element: 'nie ma mnie' });
    console.log('thumbnail', (await p.thumbnail()).length);
  } catch (e) { console.log('ERROR', (e as Error).stack); }
  app.exit(0);
});
