// A project outside the ready-made teams: an honest warning on the card, a general team and a working result.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, sleep }: Driver) => {
  const start = `[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy')`;
  await sendMessage('Potrzebuję kalkulatora, który liczy, ile farby kupić na pokój. Prosto, bez pytań.');
  await waitFor(`${start} || document.querySelector('.card form')`, 120000); if (await js(`!!document.querySelector('.card form')`)) await click('.card form button[type=submit]');
  await waitFor(start, 120000); await sleep(500); await screenshot('tab'); console.log('WARNING ON THE CARD:', await js(`document.querySelector('.card .notice')?.textContent ?? 'missing'`));
  await js(`${start}.click()`); await waitFor(`document.querySelector('.final') || document.querySelector('.entries > li.error')`, 600000); await sleep(800); await screenshot('end');
  console.log('HANDOVERS:', await js(`[...document.querySelectorAll('.handover .who')].map(x => x.textContent).join(' / ')`)); console.log('RESULT:', await js(`document.querySelector('.final')?.innerText`));
  await click('.final .btn'); await sleep(1500); await screenshot('preview');
};
