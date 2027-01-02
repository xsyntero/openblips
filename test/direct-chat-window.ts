// A direct chat with an agent on real Claude: a question without changes in files, then a small change that the Tester checks.
// Run on a root with a finished page made by the Builder and the Tester: --project="part of the name" before --hidden.
import assert from 'node:assert/strict';
import type { Driver } from './driver.ts';
const option = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1];
export default async ({ js, screenshot, waitFor, sendMessage, click, phase, sleep }: Driver) => {
  const name = option('project'), row = `[...document.querySelectorAll('.project-row')].find(b => b.textContent.includes(${JSON.stringify(name)}))`; if (name) { await waitFor(row, 20000); await js(`${row}.click()`); }
  await waitFor(`document.querySelector('.chat-row[data-k=builder]')`, 20000); const onTeam = await js<number>(`document.querySelectorAll('.final').length`); await click('.chat-row[data-k=builder]'); await waitFor(`document.getElementById('profile')`, 5000); await sleep(400); await screenshot('profile');
  const last = () => js<string | undefined>(`[...document.querySelectorAll('.entries > li[data-t]')].at(-1)?.dataset.t`), count = (s: string) => js<number>(`document.querySelectorAll(${JSON.stringify(s)}).length`), finals = await count('.final');
  // A question: the agent answers by itself, without the Planner and without the Tester.
  await sendMessage('Jakiego koloru jest teraz tło nagłówka strony? Odpowiedz jednym zdaniem i niczego nie zmieniaj.');
  await waitFor(`(() => { const l = [...document.querySelectorAll('.entries > li[data-t]')]; return l.at(-1)?.dataset.t === 'message' && document.getElementById('stop').hidden; })()`, 240000); await sleep(600); await screenshot('answer');
  console.log('ANSWER:', await js(`[...document.querySelectorAll('li[data-t=message] .selectable')].at(-1).innerText`)); assert.equal(await count('.final'), finals, 'a question should not end with a result card');
  // A change: the Builder fixes, the Tester checks, the result goes to this chat.
  await sendMessage('Zmień kolor tła nagłówka strony na ciemnozielony, a napisy w nagłówku zostaw czytelne.');
  await waitFor(`document.querySelector('.steps .current')`, 120000); await sleep(4000); await screenshot('work');
  await waitFor(`document.querySelectorAll('.final').length > ${finals}`, 600000); await phase('idle'); await sleep(1500); await screenshot('result');
  console.log('RESULT:', await js(`[...document.querySelectorAll('.final')].at(-1).innerText`)); console.log('LAST ENTRY:', await last());
  console.log('HANDOVERS:', await js(`[...document.querySelectorAll('.handover .who')].slice(-2).map(x => x.innerText).join(' / ')`), '| FILES:', await js(`[...document.querySelectorAll('.handover .files li')].slice(-4).map(x => x.innerText.replace(/\\n/g, ' ')).join(', ')`));
  await click('#team-chat'); await sleep(600); await js(`document.getElementById('list').scrollTop = 1e6`); await sleep(300); await screenshot('team'); assert.equal(await count('.private-trace'), 2, 'two traces should stay in the team chat'); assert.equal(await count('.final'), onTeam + 1);
  await click('#rail-files'); await waitFor(`document.querySelector('#files li')`, 5000); await sleep(500); await screenshot('files'); console.log('OK direct chat in the window');
};
