// Niezależne obejrzenie gotowego projektu: electron test/inspect-project.mjs <projekt> <folder zrzutów>
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Przegladarka } from '../src/browser.mjs';
const [proj, gdzie] = process.argv.slice(-2), f = path.join(import.meta.dirname, '../projekty', proj); fs.mkdirSync(gdzie, { recursive: true }); app.setPath('userData', path.join(gdzie, 'dane'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
app.whenReady().then(async () => {
  const p = new Przegladarka({ adres: 'projekt://x/', obsluz: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return fs.existsSync(c) ? new Response(fs.readFileSync(c), { headers: { 'content-type': T[path.extname(c)] ?? '' } }) : new Response('', { status: 404 }); }) });
  try { for (const s of [1280, 390]) { await p.otworz(s); const r = await p.raport(`${s}`, { cala: true, lista: true }); console.log(r.content[0].text, '\n'); fs.writeFileSync(path.join(gdzie, `${s}.jpg`), Buffer.from(r.content[1].data, 'base64')); } } catch (e) { console.log(e); }
  app.exit(0);
});
