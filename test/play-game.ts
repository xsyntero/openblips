// An independent game: start, moving both ways, lasting to the end of the round.
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Browser } from '../src/browser.ts'; import type { TestTool, BrowserTools, Reply } from './types.ts';
const [project, where] = process.argv.slice(-2) as [string, string], f = path.join(import.meta.dirname, '../projekty', project); fs.mkdirSync(where, { recursive: true }); app.setPath('userData', path.join(where, 'data'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true } }]);
app.whenReady().then(async () => {
  const p = new Browser({ address: 'projekt://x/', serve: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return new Response(fs.readFileSync(c), { headers: { 'content-type': ({ '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' } as Record<string, string>)[path.extname(c)] ?? '' } }); }) });
  const t = Object.fromEntries((p.tools({}) as TestTool[]).map(x => [x.name, x.handler])) as BrowserTools; let n = 0; const snapshot = (o: Reply) => { console.log(o.content[0]!.text.split('\n').slice(0, 12).join(' / ')); if (o.content[1]) fs.writeFileSync(path.join(where, `${++n}.jpg`), Buffer.from(o.content[1]!.data!, 'base64')); };
  try {
    snapshot(await t.open({ width: 1280 })); snapshot(await t.press({ steps: [{ press: 'enter', ms: 60 }, { press: 'wait', ms: 900 }] }));
    const series = [600, 900, 500, 1000].flatMap((ms, i) => [{ press: i % 2 ? 'left' : 'right', ms }, { press: 'wait', ms: 250 }]);
    for (let i = 0; i < 2; i++) snapshot(await t.press({ steps: series }));
    await new Promise(r => setTimeout(r, 25000)); snapshot(await t.screenshot({}));
  } catch (e) { console.log(e); } app.exit(0);
});
