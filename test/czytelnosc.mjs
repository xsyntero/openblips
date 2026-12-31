// Badanie czytelności na stronie z test/pomoce.mjs: electron test/czytelnosc.mjs <folder strony> <folder zrzutów>
import { app, protocol } from 'electron';
import fs from 'node:fs'; import path from 'node:path';
import { Przegladarka } from '../src/przegladarka.mjs';
const [strona, gdzie] = process.argv.slice(-2); fs.mkdirSync(gdzie, { recursive: true });
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  const typ = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
  const p = new Przegladarka({ adres: 'projekt://p-proba/', obsluz: s => s.protocol.handle('projekt', z => { const f = path.join(strona, decodeURIComponent(new URL(z.url).pathname)); return fs.existsSync(f) ? new Response(fs.readFileSync(f), { headers: { 'content-type': typ[path.extname(f)] ?? 'image/svg+xml' } }) : new Response('', { status: 404 }); }) });
  try { const t = Object.fromEntries(p.narzedzia({}).map(x => [x.name, x.handler]));
    for (const szerokosc of [1280, 390]) { const o = await t.otworz({ szerokosc }, {}); fs.writeFileSync(path.join(gdzie, `${szerokosc}.jpg`), Buffer.from(o.content[1].data, 'base64')); const s = Date.now(), c = await t.czytelnosc({}, {}); console.log(szerokosc, Date.now() - s, 'ms', c.isError ? 'BŁĄD' : '', c.content[0].text); }
    for (const szerokosc of [390, 1280]) { await t.otworz({ szerokosc }, {}); await p.js(`window.sl = []; for (const n of ['pointerdown', 'pointerup']) addEventListener(n, e => sl.push([n, e.pointerType, Math.round(e.clientX), performance.now()])); 1`); await t.kliknij({ element: 'canvas', punkt: { x: 200, y: 60 }, trzymaj: 800 }, {}); console.log('przytrzymanie', szerokosc, await p.js(`sl.map(x => x.slice(0, 3).join(' ')).join(', ') + ', ' + Math.round(sl.at(-1)[3] - sl[0][3]) + ' ms'`)); }
    console.log('niezaładowane czcionki:', await p.js(`[...document.fonts].filter(f => f.status === 'error').map(f => f.family).join()`) || 'brak');
  } catch (e) { console.log('BŁĄD', e.stack); } app.exit(0);
});
