// The ready-made elements on one page, used through the Tester's browser the way an agent does it. Needs npm run build: electron test/effects.mjs <page folder> <screenshots folder>
import { app, nativeImage, protocol } from 'electron';
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { Browser } from '../src/browser.mjs'; import { addEffect, EFFECTS } from '../src/toolbox.mjs'; import { fileResponse } from '../src/file-response.mjs';
const [page, where] = process.argv.slice(-2); for (const d of [where, path.join(page, 'photos')]) fs.mkdirSync(d, { recursive: true });
protocol.registerSchemesAsPrivileged([{ scheme: 'projekt', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
// The same protection as in the app, taken from there.
const CSP = fs.readFileSync(path.join(import.meta.dirname, '../src/main.mjs'), 'utf8').match(/const CSP = "([^"]+)"/)[1], KINDS = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
for (let i = 1; i <= 8; i++) fs.writeFileSync(path.join(page, 'photos', `${i}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="hsl(${i * 45} 60% 55%)"/><circle cx="400" cy="400" r="${120 + i * 20}" fill="hsl(${i * 45 + 150} 70% 35%)"/></svg>`);
const rate = 8000, sound = Buffer.alloc(44 + rate * 2 * 30); sound.write('RIFF', 0); sound.writeUInt32LE(sound.length - 8, 4); sound.write('WAVEfmt ', 8); sound.writeUInt32LE(16, 16); sound.writeUInt16LE(1, 20); sound.writeUInt16LE(1, 22); sound.writeUInt32LE(rate, 24); sound.writeUInt32LE(rate * 2, 28); sound.writeUInt16LE(2, 32); sound.writeUInt16LE(16, 34); sound.write('data', 36); sound.writeUInt32LE(sound.length - 44, 40); fs.writeFileSync(path.join(page, 'sound.wav'), sound);
for (const n of Object.keys(EFFECTS)) addEffect(page, n, ['water', 'glass'].includes(n) ? 'photos/2.svg' : undefined);
const html = scripts => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Effects</title>${scripts.map(s => `<script src="effects/${s}.js" defer></script>`).join('')}<style>body{margin:0;font:18px sans-serif}button{background:red}section{padding:24px;position:relative}.frame{height:420px}</style></head><body><main><h1>Effects</h1>
<section><div class="frame" data-fx="metal"><svg viewBox="0 0 100 100"><path d="M50 2 98 50 50 98 2 50Z"/></svg></div></section><section><div class="frame" data-fx="water" data-from="50%"><img src="photos/2.svg" alt="Water"></div></section><section><div class="frame" data-fx="glass"><img src="./photos/2.svg" alt="Glass"></div></section>
<section><div class="frame" data-fx="print"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#39c"/><circle cx="50" cy="50" r="30" fill="#fc3"/></svg></div></section><section><div class="frame" data-fx="smoke"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg></div></section>
<section><div data-fx="globe" data-places="52.2,21; 51.5,-0.1" data-label="Warsaw and London" style="width:300px"></div></section><section><div data-fx="gallery" aria-label="Photos">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<img src="photos/${i}.svg" alt="Photo number ${i}">`).join('')}</div></section>
<section><div data-fx="pricing" data-title="Choose a pass" data-per="a month"><article><h3>Mornings</h3><strong data-year="$19">$29</strong><ul><li>Until two</li></ul><a href="#one">Buy</a></article><article data-open><h3>Unlimited</h3><strong data-year="$39">$49</strong><ul><li>Day and night</li></ul><a href="#two">Buy</a></article></div></section>
<section><div data-fx="player" data-title="Episode"><audio src="sound.wav" controls></audio></div></section><section><div data-fx="faq"><details><summary>How to pay?</summary><p>By card.</p></details><details><summary>What to bring?</summary><p>A towel.</p></details></div></section>
<section><p data-fx="words">A few words that light up one after another.</p></section></main></body></html>`;
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  for (const [range, want] of [[null, '200 0123456789 '], ['bytes=0-', '206 0123456789 bytes 0-9/10'], ['bytes=2-4', '206 234 bytes 2-4/10'], ['bytes=-3', '206 789 bytes 7-9/10'], ['bytes=5-99', '206 56789 bytes 5-9/10'], ['bytes=10-', '416  bytes */10']]) { const r = fileResponse(Buffer.from('0123456789'), {}, range); assert.equal(`${r.status} ${await r.text()} ${r.headers.get('content-range') ?? ''}`, want); }
  const b = new Browser({ address: 'projekt://p-effects/', serve: s => s.protocol.handle('projekt', z => { const f = path.join(page, decodeURIComponent(new URL(z.url).pathname)); return fs.existsSync(f) ? fileResponse(fs.readFileSync(f), { 'content-type': KINDS[path.extname(f)], 'content-security-policy': CSP }, z.headers.get('range')) : new Response('', { status: 404 }); }) });
  const t = Object.fromEntries(b.tools({}).map(x => [x.name, x.handler])), in_ = (fx, s) => `document.querySelector('[data-fx=${fx}]').shadowRoot.querySelector('${s}')`, use = async (n, a) => { const o = await t[n](a, {}), said = o.content[0].text; assert(!o.isError, said); assert(!/Note:|Browser reports/.test(said), said); return [said, o.content[1]?.data]; };
  try {
    const names = ['photo-2', ...Object.keys(EFFECTS)]; fs.writeFileSync(path.join(page, 'index.html'), html(names));
    for (const width of [1280, 390]) {
      const [said] = await use('open', { width }); for (const x of ['button: Photo number 3', 'field radio: ', 'link: Buy', 'button: Play', 'button: How to pay?', 'field range: Position']) assert(said.includes(x), `${x}\n${said}`);
      assert.equal(await b.js(`document.querySelectorAll('.fx-paint canvas').length`), 5); assert.equal(await b.js(`!!document.querySelector('[data-fx=globe] canvas')`), true);
      await use('click_element', { element: 'What to bring?' }); assert.equal(await b.js(`${in_('faq', '[aria-expanded=true]')}.innerText`), 'What to bring?');
      await use('click_element', { element: 'Mornings' }); await use('click_element', { element: 'Yearly' }); assert.match(await b.js(`${in_('pricing', '.plan.on')}.innerText`), /Mornings[^]*\$19/); assert.equal(await b.js(`${in_('pricing', 'a')}.getAttribute('href')`), '#one');
      await use('click_element', { element: 'Photo number 3' }); assert.equal(await b.js(`${in_('gallery', '.large img')}.alt`), 'Photo number 3'); await use('click_element', { element: 'Close photo' }); assert.equal(await b.js(`${in_('gallery', '.large')}`), null);
      await use('click_element', { element: 'Play' }); await use('press', { steps: [{ press: 'wait', ms: 400 }] }); await use('type_text', { element: 'Position in the recording', text: '20' }); await new Promise(r => setTimeout(r, 300)); const at = await b.js(`document.querySelector('audio').currentTime`); assert(at >= 20 && at < 24, `the recording is at ${at} s`); await use('click_element', { element: 'Pause' }); assert.equal(await b.js(`document.querySelector('audio').paused`), true);
      const [clear] = await use('readability', {}); assert(clear.includes('No readability problems'), clear);
      fs.writeFileSync(path.join(where, `${width}.jpg`), Buffer.from((await use('open', { width }))[1], 'base64')); console.log('OK', width);
      // No drawn element is a blank place on the picture of the whole page.
      const shot = nativeImage.createFromPath(path.join(where, `${width}.jpg`)), all = shot.toBitmap(), { width: w } = shot.getSize(), k = w / width; for (const [n, x, y, ww, h] of await b.js(`[...document.querySelectorAll('[data-fx]')].slice(0, 6).map(e => { const r = e.getBoundingClientRect(); return [e.dataset.fx, r.x, r.y + scrollY, r.width, r.height]; })`)) { const shades = new Set(); for (let j = .1; j < 1; j += .1) for (let i = .1; i < 1; i += .1) { const o = (Math.round((y + h * j) * k) * w + Math.round((x + ww * i) * k)) * 4; shades.add([all[o] >> 4, all[o + 1] >> 4, all[o + 2] >> 4].join()); } assert(shades.size > 2, `${n} is blank at ${width}`); }
    }
    // A problem inside an element is described with its words, and a forgotten copy of a photo is reported.
    await b.js(`${in_('faq', 'button .title')}.style.color = '#ddd'`); assert.match(await b.readability(), /How to pay\?/);
    fs.writeFileSync(path.join(page, 'index.html'), html(names.slice(1))); assert.match((await t.open({ width: 1280 }, {})).content[0].text, /Call the "effect" tool with photo: "photos\/2\.svg"/);
    console.log('OK effects');
  } catch (e) { console.log('ERROR', e.stack); process.exitCode = 1; }
  app.exit(process.exitCode ?? 0);
});
