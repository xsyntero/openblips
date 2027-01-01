// Real Claude in the light mode: work interrupted by closing the window or by a sudden end of the program, opening again and "Resume". Two runs on the same root:
// --stage=1 [--crash] (empty root, interrupts the building halfway), then --stage=2 (resumes and waits for the result).
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { app, nativeTheme } from 'electron';
import type { Driver } from './driver.ts'; import type { AgentState, SavedConversation } from '../src/shared/conversation.ts';
const option = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
export default async ({ w, js, screenshot, waitFor, sendMessage, click, sleep }: Driver) => {
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); const k = option('root')!, r = path.join(k, 'rozmowy'), snapshot = (): SavedConversation => JSON.parse(fs.readFileSync(path.join(r, fs.readdirSync(r).find(n => n.endsWith('.json'))!), 'utf8')), notes = path.join(k, 'before.json');
  const elapsed = (a: AgentState) => (a.time ?? 0) + (a.from ? Date.now() - a.from : 0);
  if (option('stage') === '1') {
    await js(`(async () => { await window.team.set('welcomed', true); await window.team.set('autoStart', true); await window.team.set('questions', 'noQuestions'); await window.team.mode('light'); })()`); await js('location.reload()'); await sleep(900); await waitFor(`document.querySelector('.blank')`, 20000);
    await sendMessage('Prosta strona wizytówka: Zakład szewski Jan Dratwa, godziny otwarcia od wtorku do piątku 9:00 - 16:30, krótki opis i trzy usługi z cenami. Jedna strona, nic więcej.');
    for (let i = 0; ; i++) { assert(i < 300, 'the building did not start'); await sleep(400); const d = fs.existsSync(r) && fs.readdirSync(r).some(n => n.endsWith('.json')) ? snapshot() : null, a = d?.state.agents.builder; if (a?.state === 'working' && a.from && elapsed(a) > 12000 && d!.sessions!.builder) break; }
    await screenshot('during-work'); const d = snapshot(), a = d.state.agents.builder!, now = elapsed(a); fs.writeFileSync(notes, JSON.stringify({ time: now, session: d.sessions!.builder, when: Date.now() })); console.log('interrupting after', sec(now), 'of the Builder\'s work, session', d.sessions!.builder!.slice(0, 8), process.argv.includes('--crash') ? 'SUDDEN END' : 'closing the window');
    if (process.argv.includes('--crash')) app.exit(1); else w.close(); await sleep(5000); return;
  }
  const p: { time: number; session: string; when: number } = JSON.parse(fs.readFileSync(notes, 'utf8')), d0 = snapshot(); console.log('closed for', sec(Date.now() - p.when), '| saved phase:', d0.state.phase, '| time until the interruption:', sec(p.time));
  await js(`document.querySelector('.project-row')?.click()`); await sleep(800); assert(await js(`['Wznów', 'Resume'].includes(document.getElementById('stopText').textContent) && !document.getElementById('stop').hidden`), 'there is no Resume button'); await screenshot('after-opening');
  const panel = () => js(`[...document.querySelectorAll('.tabular-nums')].map(x => x.innerText).join(' | ')`); console.log('in the window before Resume:', await panel());
  const t = Date.now(); await click('#stop'); await sleep(6000); const during = snapshot().state.agents.builder!, now = elapsed(during); console.log('6 s after Resume:', sec(now), during.state, '| in the window:', await panel()); await screenshot('after-resume');
  assert(now > p.time - 1500, `the time went back from ${sec(p.time)} to ${sec(now)}`); assert(now < p.time + (Date.now() - t) + 2000, `the time with the app closed was added: ${sec(now)}`);
  await waitFor(`(document.querySelector('.final') && document.getElementById('stop').hidden) || document.querySelector('.entries > li .error')`, 300000); await sleep(1000); await screenshot('end');
  const d = snapshot(), a = d.state.agents.builder!; console.log(`[${sec(Date.now() - t)}] path:`, d.entries.filter(x => x.t === 'handover').map(x => `${x.from}→${x.to}${x.isFix ? '(fix)' : ''} ${x.lasted ? sec(x.lasted) : ''}`).join(', ')); console.log('the Builder\'s time at the end:', sec(a.time!), '| the same Claude session:', d.sessions!.builder === p.session, '| entries:', d.entries.map(x => x.t).join(','));
  assert(!d.entries.some(x => x.t === 'error'), JSON.stringify(d.entries.find(x => x.t === 'error'))); assert(a.time! >= p.time - 1500); const html = fs.readFileSync(path.join(k, 'projekty', fs.readdirSync(path.join(k, 'projekty'))[0]!, 'index.html'), 'utf8'); for (const x of ['Dratwa', '9:00', '16:30']) assert(html.includes(x), `missing on the page: ${x}`);
};
