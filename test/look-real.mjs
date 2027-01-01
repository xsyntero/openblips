// A real run with Claude that builds one page and photographs it, to compare the look before and after a change of the design skills. Run on an empty root with --case=bakery|invoices|trainer. On a root that already has the page it only takes the pictures.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { BrowserWindow, nativeTheme } from 'electron'; import { pathToFileURL } from 'node:url';
const CASES = {
  bakery: 'Strona małej piekarni na zakwasie „Ziarno” w Gdyni. Ma zachęcić, żeby przyjść rano po chleb. Bez pytań.',
  invoices: 'Strona aplikacji do faktur „Rachmistrz” dla jednoosobowych firm. Ma zachęcić do wypróbowania. Bez pytań.',
  trainer: 'Strona trenerki Magdy, która uczy dorosłych pływać od zera na basenie w Lublinie. Ma zachęcić do umówienia pierwszej lekcji. Bez pytań.',
};
export default async ({ w, js, screenshot, waitFor, sendMessage, sleep }) => {
  nativeTheme.themeSource = 'light'; const arg = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), root = arg('root'), where = process.argv[process.argv.indexOf('--hidden') + 2], t0 = Date.now(); assert(CASES[arg('case')], 'Pass --case=');
  const ready = () => fs.existsSync(path.join(root, 'projekty')) && fs.readdirSync(path.join(root, 'projekty')).length > 0;
  if (!ready()) {
  await js(`window.team.set('welcomed', true)`); await js('location.reload()'); await sleep(900); await waitFor(`document.querySelector('.blank')`, 20000); await sendMessage(CASES[arg('case')]);
  const start = `document.querySelector('.card .lineup') && [...document.querySelectorAll('.card .btn.primary')].at(-1)`; await waitFor(start, 240000); await js(`${start}.click()`);
  await waitFor(`(document.querySelector('.final') && document.getElementById('stop').hidden) || document.querySelector('.entries > li .error')`, 1500000); await sleep(1000); await screenshot('app');
  }
  const id = fs.readdirSync(path.join(root, 'projekty'))[0], page = path.join(root, 'projekty', id, 'index.html'); assert(fs.existsSync(page));
  for (const [name, width, height] of [['computer', 1280, 800], ['phone', 390, 844]]) {
    const b = new BrowserWindow({ show: false, width, height, useContentSize: true, webPreferences: { offscreen: true, sandbox: true } }); await b.loadURL(pathToFileURL(page).href); await sleep(2500);
    const shot = async n => fs.writeFileSync(path.join(where, `${n}.png`), (await b.webContents.capturePage()).toPNG()); await shot(`${name}-first`);
    const long = Math.min(await b.webContents.executeJavaScript('document.documentElement.scrollHeight'), 7000); await b.webContents.executeJavaScript(`(async () => { for (let y = 0; y < ${long}; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); })()`); b.setContentSize(width, long); await sleep(1200); await shot(`${name}-whole`); b.destroy();
  }
  const talk = JSON.parse(fs.readFileSync(path.join(root, 'rozmowy', `${id}.json`), 'utf8')); console.log('route:', talk.entries.filter(x => x.t === 'handover').map(x => `${x.from}→${x.to}${x.isFix ? '(fix)' : ''}`).join(' ')); console.log('fixes:', JSON.stringify(talk.entries.filter(x => x.t === 'handover' && x.isFix).map(x => x.points)));
  console.log('skills read:', JSON.stringify(talk.entries.filter(x => x.t === 'steps').flatMap(x => x.list.filter(s => s[0] === 'skill').map(s => `${x.who}:${s[1]}`)))); const inside = d => { const f = path.join(path.dirname(page), d); return fs.existsSync(f) ? fs.readdirSync(f).filter(x => /\.(css|js)$/.test(x)).join(' ') : 'none'; }; console.log('fonts:', inside('fonts'), '| effects:', inside('effects'));
  console.log(Math.round((Date.now() - t0) / 1000), 's');
};
