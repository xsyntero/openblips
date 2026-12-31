// Test przeglądarki Testera bez Claude: strona „pulapka" ma celowe usterki.
import { app, protocol } from 'electron';
import fs from 'node:fs'; import path from 'node:path';
import { Przegladarka } from '../src/przegladarka.mjs';
const gdzie = process.argv.at(-1); fs.mkdirSync(gdzie, { recursive: true });
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.whenReady().then(async () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, '../projekty/pulapka/index.html'));
  const p = new Przegladarka({ adres: 'projekt://p-pulapka/', obsluz: s => s.protocol.handle('projekt', z => (new URL(z.url).pathname.length < 13 ? new Response(html, { headers: { 'content-type': 'text/html' } }) : new Response('', { status: 404 }))) });
  const w = {}, t = Object.fromEntries(p.narzedzia(w).map(x => [x.name, x.handler])); let n = 0;
  const r = async (co, a) => { const s = Date.now(), o = await t[co](a, {}); console.log(`\n■ ${co} ${JSON.stringify(a)} ${Date.now() - s} ms${o.isError ? ' BŁĄD' : ''}\n${o.content[0].text}`); const i = o.content[1]; if (i) fs.writeFileSync(path.join(gdzie, `${++n}-${co}.jpg`), Buffer.from(i.data, 'base64')); };
  try {
    await r('kliknij', { element: 'Zamów' });
    await r('otworz', { szerokosc: 390 });
    await r('wpisz', { element: 'Imię', tekst: 'Żaneta Łoś' }); await r('wpisz', { element: 'Data', tekst: '2027-01-05' }); await r('wpisz', { element: 'Smak', tekst: 'diavola' });
    await r('kliknij', { element: 'Zamów' }); console.log('→', await p.js('o.textContent'));
    await r('otworz', { szerokosc: 1280 });
    await r('kliknij', { element: 'Zasłonięty' }); await r('kliknij', { element: 'Psuje' }); await r('kliknij', { element: 'Na zewnątrz' });
    await r('kliknij', { element: 'Alert' }); console.log('→', await p.js('o.textContent'));
    await r('klawisz', { kroki: [{ klawisz: 'right', ms: 500 }, { klawisz: 'wait', ms: 100 }] }); console.log('→', await p.js("c.getAttribute('aria-label')"));
    await r('kliknij', { element: 'nie ma mnie' });
    console.log('miniatura', (await p.miniatura()).length);
  } catch (e) { console.log('BŁĄD', e.stack); }
  app.exit(0);
});
