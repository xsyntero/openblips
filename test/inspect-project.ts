// An independent look at a finished project: electron test/inspect-project.ts <project> <screenshots folder>
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Browser } from '../src/browser.ts'; import type { Reply } from './types.ts';
const [project, where] = process.argv.slice(-2) as [string, string], f = path.join(import.meta.dirname, '../projekty', project); fs.mkdirSync(where, { recursive: true }); app.setPath('userData', path.join(where, 'data'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const T: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
app.whenReady().then(async () => {
  const p = new Browser({ address: 'projekt://x/', serve: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return fs.existsSync(c) ? new Response(fs.readFileSync(c), { headers: { 'content-type': T[path.extname(c)] ?? '' } }) : new Response('', { status: 404 }); }) });
  try { for (const s of [1280, 390]) { await p.open(s); const r = await p.report(`${s}`, { wholePage: true, list: true }) as Reply; console.log(r.content[0]!.text, '\n'); fs.writeFileSync(path.join(where, `${s}.jpg`), Buffer.from(r.content[1]!.data!, 'base64')); } } catch (e) { console.log(e); }
  app.exit(0);
});
