// A real run with Claude that builds one page and photographs it, to compare the look before and after a change of the design skills. Run on an empty root with --case=bakery|invoices|trainer|boats. On a root that already has the page it only takes the pictures.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { BrowserWindow, nativeImage, nativeTheme, type Size } from 'electron'; import { pathToFileURL } from 'node:url';
import type { Driver } from './driver.ts'; import type { HandoverEntry, SavedConversation } from '../src/shared/conversation.ts';
const CASES: Record<string, string> = {
  bakery: 'Strona małej piekarni na zakwasie „Ziarno” w Gdyni. Ma zachęcić, żeby przyjść rano po chleb. Bez pytań.',
  invoices: 'Strona aplikacji do faktur „Rachmistrz” dla jednoosobowych firm. Ma zachęcić do wypróbowania. Bez pytań.',
  trainer: 'Strona trenerki Magdy, która uczy dorosłych pływać od zera na basenie w Lublinie. Ma zachęcić do umówienia pierwszej lekcji. Bez pytań.',
  boats: 'Strona wypożyczalni łódek wiosłowych „Wiosło” nad jeziorem w Ostródzie. Ma od pierwszej chwili robić wrażenie i zachęcić, żeby przyjechać i popłynąć. Bez pytań.',
};
export default async ({ w: _w, js, screenshot, waitFor, sendMessage, sleep }: Driver) => {
  nativeTheme.themeSource = 'light'; const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), root = arg('root')!, where = process.argv[process.argv.indexOf('--hidden') + 2]!, t0 = Date.now(); assert(CASES[arg('case')!], 'Pass --case=');
  const ready = () => fs.existsSync(path.join(root, 'projekty')) && fs.readdirSync(path.join(root, 'projekty')).length > 0;
  if (!ready()) {
  await js(`window.team.set('welcomed', true)`); await js('location.reload()'); await sleep(900); await waitFor(`document.querySelector('.blank')`, 20000); await sendMessage(CASES[arg('case')!]!);
  const start = `document.querySelector('.card .lineup') && [...document.querySelectorAll('.card .btn.primary')].at(-1)`; await waitFor(start, 240000); await js(`${start}.click()`);
  await waitFor(`(document.querySelector('.final') && document.getElementById('stop').hidden) || document.querySelector('.entries > li .error')`, 1500000); await sleep(1000); await screenshot('app');
  }
  const id = fs.readdirSync(path.join(root, 'projekty'))[0]!, page = path.join(root, 'projekty', id, 'index.html'); assert(fs.existsSync(page));
  for (const [name, width, height] of [['computer', 1280, 800], ['phone', 390, 844]] as const) {
    const b = new BrowserWindow({ show: false, width, height, useContentSize: true, webPreferences: { offscreen: true, sandbox: true } }); await b.loadURL(pathToFileURL(page).href); await sleep(2500);
    const shot = async (n: string) => fs.writeFileSync(path.join(where, `${n}.png`), (await b.webContents.capturePage()).toPNG()); await shot(`${name}-first`);
    // The whole page is put together from single screens: a stretched window would also stretch everything measured in vh.
    const all = Math.min(await b.webContents.executeJavaScript('document.documentElement.scrollHeight'), 9000), rows: Buffer[] = []; let size: Size | undefined;
    for (let y = 0; y < all; y += height) { const top: number = await b.webContents.executeJavaScript(`scrollTo({ top: ${y}, behavior: 'instant' }); scrollY`); await sleep(600); const i = await b.webContents.capturePage(); size = i.getSize(); const k = size.height / height, skip = Math.round((y - top) * k) * size.width * 4; rows.push(i.toBitmap().subarray(skip, Math.round(Math.min(height, all - top) * k) * size.width * 4)); }
    const map = Buffer.concat(rows); fs.writeFileSync(path.join(where, `${name}-whole.png`), nativeImage.createFromBitmap(map, { width: size!.width, height: map.length / size!.width / 4 }).toPNG()); b.destroy();
  }
  const talk: SavedConversation = JSON.parse(fs.readFileSync(path.join(root, 'rozmowy', `${id}.json`), 'utf8')); console.log('route:', talk.entries.filter(x => x.t === 'handover').map(x => `${x.from}→${x.to}${x.isFix ? '(fix)' : ''}`).join(' ')); console.log('fixes:', JSON.stringify(talk.entries.filter(x => x.t === 'handover' && x.isFix).map(x => (x as HandoverEntry).points)));
  console.log('skills read:', JSON.stringify(talk.entries.filter(x => x.t === 'steps').flatMap(x => x.list.filter(s => s[0] === 'skill').map(s => `${x.who}:${s[1]}`)))); const inside = (d: string) => { const f = path.join(path.dirname(page), d); return fs.existsSync(f) ? fs.readdirSync(f).filter(x => /\.(css|js)$/.test(x)).join(' ') : 'none'; }; console.log('fonts:', inside('fonts'), '| effects:', inside('effects'));
  console.log(Math.round((Date.now() - t0) / 1000), 's');
};
