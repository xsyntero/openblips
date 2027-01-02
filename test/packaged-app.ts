// Drives the packaged app from outside: node test/packaged-app.ts <OpenBlips.exe> <screenshots folder> [--build] [--dictate] [app arguments]
// --dictate needs a root with the speech model and the fake microphone arguments, see dictation-window.ts
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import type { Answer, Target } from './types.ts';
const [exe, where, ...rest] = process.argv.slice(2) as [string, string, ...string[]], buildProject = rest.includes('--build'), dictate = rest.includes('--dictate'), port = 9333; fs.mkdirSync(where, { recursive: true });
const p = spawn(exe, [`--remote-debugging-port=${port}`, '--hidden', ...rest.filter(x => !['--build', '--dictate'].includes(x))], { stdio: 'ignore' }), sleep = (ms: number) => new Promise(r => setTimeout(r, ms)), t0 = Date.now();
let target: Target | undefined; for (let i = 0; i < 60 && !target; i++) { await sleep(250); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json() as Target[]).find(x => x.url.endsWith('window/dist/index.html') || x.url.includes('window/dist/index.html?')); } catch {} }
if (!target) { console.log('The window did not open, code', p.exitCode); p.kill(); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const cz = new Map<number, (a: Answer) => void>(); ws.onmessage = e => { const m: Answer = JSON.parse(e.data); cz.get(m.id)?.(m); cz.delete(m.id); };
const cdp = (method: string, params = {}) => new Promise<Answer>(r => { cz.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), js = async (k: string) => { const r = (await cdp('Runtime.evaluate', { expression: k, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
// A hidden window sometimes draws nothing, and then there is no screenshot.
const screenshot = async (x: string) => { const o = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }), sleep(3000)]) as Answer | undefined; if (o?.result) fs.writeFileSync(path.join(where, `${x}.png`), Buffer.from(o.result.data, 'base64')); }, waitFor = async (w: string, ms = 90000) => { const k = Date.now() + ms; while (!(await js(`!!(${w})`))) { if (Date.now() > k) { await screenshot('timed-out'); throw new Error(`Timed out: ${w}`); } await sleep(300); } };
const start = `[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy')`;
try {
  await waitFor(`document.querySelector('.entries > li, .blank, #blocker')`, 30000); console.log('OPENED', Date.now() - t0, 'ms:', await js(`!document.getElementById('blocker') ? 'ready, projects: ' + document.querySelectorAll('.project-row').length : document.getElementById('blocker').innerText`)); await sleep(300); await screenshot('start');
  if (dictate) {
    await js(`document.getElementById('microphone').click()`); await waitFor(`document.getElementById('discardDictation')`, 10000); await sleep(6000); await js(`document.getElementById('microphone').click()`);
    await waitFor(`document.getElementById('field').value || document.getElementById('notify')`, 30000); console.log('DICTATED', await js(`document.getElementById('field').value || 'ERROR ' + document.getElementById('notify').innerText`));
  }
  if (buildProject) {
    await js(`document.getElementById('field').value = 'Bardzo prosta wizytówka piekarni Rogal: nazwa i godziny otwarcia. Nic więcej, bez pytań.'; document.getElementById('composer').requestSubmit()`);
    await waitFor(`${start} || document.querySelector('.card form')`); if (await js(`!!document.querySelector('.card form')`)) await js(`document.querySelector('.card form button[type=submit]').click()`); await waitFor(start); await js(`${start}.click()`);
    await waitFor(`document.querySelector('.final')`, 300000); await sleep(800); await screenshot('built'); console.log('BUILT', Math.round((Date.now() - t0) / 1000), 's', await js(`document.querySelector('.final p').textContent`));
    await js(`document.querySelector('.final .btn').click()`); await sleep(1500); await screenshot('preview'); const address = await js(`document.querySelector('iframe')?.src`), box = (await (await fetch(`http://127.0.0.1:${port}/json`)).json() as Target[]).find(x => x.url === address); console.log('PREVIEW', address, box ? `title: ${box.title}` : 'the frame is not visible from outside');
  }
} catch (e) { console.log('ERROR', (e as Error).message); }
js('window.close()').catch(() => {}); await sleep(4000); console.log('closed:', p.exitCode ?? 'no, killing it'); p.kill(); process.exit(0);
