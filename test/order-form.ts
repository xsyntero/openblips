// An independent attempt to order on the built page: an empty form, then two pizzas with delivery.
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Browser } from '../src/browser.ts'; import type { TestTool, BrowserTools, Reply } from './types.ts';
const [project, where] = process.argv.slice(-2) as [string, string], f = path.join(import.meta.dirname, '../projekty', project); app.setPath('userData', path.join(where, 'data2'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true } }]);
app.whenReady().then(async () => {
  const p = new Browser({ address: 'projekt://x/', serve: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return new Response(fs.readFileSync(c), { headers: { 'content-type': ({ '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' } as Record<string, string>)[path.extname(c)] ?? '' } }); }) });
  const t = Object.fromEntries((p.tools({}) as TestTool[]).map(x => [x.name, x.handler])) as BrowserTools; const snapshot = (n: string, o: Reply) => o.content[1] && fs.writeFileSync(path.join(where, n), Buffer.from(o.content[1]!.data!, 'base64'));
  try {
    await t.open({ width: 1280 }); snapshot('empty.jpg', await t.click_element({ element: 'Zamawiam' }));
    for (const e of ['Więcej: Margherita', 'Więcej: Margherita']) await t.click_element({ element: e });
    for (const [e, x] of [['Imię', 'Żaneta'], ['Telefon', '600700800'], ['Adres dostawy', 'Łąkowa 5']]) console.log((await t.type_text({ element: e, text: x })).content[0]!.text.split('\n')[0]);
    const o = await t.click_element({ element: 'Zamawiam' }); console.log(o.content[0]!.text); snapshot('ordered.jpg', o);
  } catch (e) { console.log(e); } app.exit(0);
});
