// Niezależna rozgrywka: start, ruch w obie strony, dotrwanie do końca rundy.
import { app, protocol } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Przegladarka } from '../src/przegladarka.mjs';
const [proj, gdzie] = process.argv.slice(-2), f = path.join(import.meta.dirname, '../projekty', proj); fs.mkdirSync(gdzie, { recursive: true }); app.setPath('userData', path.join(gdzie, 'dane'));
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true } }]);
app.whenReady().then(async () => {
  const p = new Przegladarka({ adres: 'projekt://x/', obsluz: s => s.protocol.handle('projekt', z => { const c = path.join(f, new URL(z.url).pathname); return new Response(fs.readFileSync(c), { headers: { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[path.extname(c)] ?? '' } }); }) });
  const t = Object.fromEntries(p.narzedzia({}).map(x => [x.name, x.handler])); let n = 0; const zapis = o => { console.log(o.content[0].text.split('\n').slice(0, 12).join(' / ')); if (o.content[1]) fs.writeFileSync(path.join(gdzie, `${++n}.jpg`), Buffer.from(o.content[1].data, 'base64')); };
  try {
    zapis(await t.otworz({ szerokosc: 1280 })); zapis(await t.klawisz({ kroki: [{ klawisz: 'enter', ms: 60 }, { klawisz: 'wait', ms: 900 }] }));
    const seria = [600, 900, 500, 1000].flatMap((ms, i) => [{ klawisz: i % 2 ? 'left' : 'right', ms }, { klawisz: 'wait', ms: 250 }]);
    for (let i = 0; i < 2; i++) zapis(await t.klawisz({ kroki: seria }));
    await new Promise(r => setTimeout(r, 25000)); zapis(await t.zrzut({}));
  } catch (e) { console.log(e); } app.exit(0);
});
