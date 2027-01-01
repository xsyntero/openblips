// A full run: a page. Clicks like a user and takes a screenshot at every change of stage.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, phase: _phase, sleep }: Driver) => {
  await sendMessage('Zrób prostą stronę dla pizzerii z formularzem zamówień');
  await sleep(2500); await screenshot('planner-thinking');
  await waitFor(`document.querySelector('.card form')`, 120000); await sleep(400); await screenshot('questions');
  await click('.card fieldset:first-of-type input', 0);
  await click('.card form button[type=submit]');
  await waitFor(`[...document.querySelectorAll('.card .btn')].some(b => b.textContent === 'Zaczynamy')`, 120000); await sleep(400); await screenshot('team');
  await click('.card .link'); await sleep(200); await screenshot('team-change');
  await js(`[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy').click()`);
  let was = '';
  for (;;) {
    const now = await js<string>(`document.querySelectorAll('.handover').length + '|' + document.getElementById('stop').hidden + '|' + document.getElementById('stopText').textContent`);
    if (now !== was) { was = now; await sleep(700); await screenshot('stage'); if (now.includes('|true|') || now.endsWith('Wznów')) break; await sleep(20000); if (await js(`!!document.querySelector('.steps .current')`)) await screenshot('work'); }
    await sleep(1000);
  }
  if (await js(`!!document.querySelector('.final .btn')`)) {
    await click('.final .btn'); await sleep(2500); await screenshot('preview');
    await click('#phone'); await sleep(1000); await screenshot('preview-phone'); await click('#back');
  }
};
