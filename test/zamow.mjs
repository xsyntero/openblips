// Niezależna próba zamówienia na zbudowanej stronie: pusty formularz, potem dwie pizze z dostawą.
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Przegladarka } from '../src/przegladarka.mjs';
const [proj, gdzie] = process.argv.slice(-2), f = path.join(import.meta.dirname, '../projekty', proj); app.setPath('userData', path.join(gdzie, 'dane2'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true } }]);
app.whenReady().then(async () => {
  const p = new Przegladarka({ adres: 'projekt://x/', obsluz: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return new Response(fs.readFileSync(c), { headers: { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[path.extname(c)] ?? '' } }); }) });
  const t = Object.fromEntries(p.narzedzia({}).map(x => [x.name, x.handler])); const zapis = (n, o) => o.content[1] && fs.writeFileSync(path.join(gdzie, n), Buffer.from(o.content[1].data, 'base64'));
  try {
    await t.otworz({ szerokosc: 1280 }); zapis('pusty.jpg', await t.kliknij({ element: 'Zamawiam' }));
    for (const e of ['Więcej: Margherita', 'Więcej: Margherita']) await t.kliknij({ element: e });
    for (const [e, x] of [['Imię', 'Żaneta'], ['Telefon', '600700800'], ['Adres dostawy', 'Łąkowa 5']]) console.log((await t.wpisz({ element: e, tekst: x })).content[0].text.split('\n')[0]);
    const o = await t.kliknij({ element: 'Zamawiam' }); console.log(o.content[0].text); zapis('zlozone.jpg', o);
  } catch (e) { console.log(e); } app.exit(0);
});
