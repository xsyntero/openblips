// Work on a finished project: a second message after the end should bring a change at once, without questions and without a new team.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, phase, sleep }: Driver) => {
  await sendMessage('Zrób bardzo prostą stronę: wizytówka fryzjerki Oli, tylko nazwa, godziny otwarcia i przycisk, który pokazuje numer telefonu. Bez dodatkowych sekcji.');
  await waitFor(`document.querySelector('.card form') || [...document.querySelectorAll('.card .btn')].some(b => b.textContent === 'Zaczynamy')`, 90000);
  if (await js(`!!document.querySelector('.card form')`)) { await screenshot('questions'); await click('.card form button[type=submit]'); }
  const start = `[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy')`;
  await waitFor(start, 90000); await click('.card .link'); await js(`${start}.closest('li').querySelector('input[type=checkbox][aria-label=Tester]').click()`); await sleep(200); await js(`${start}.click()`);
  await waitFor(`document.querySelector('.handover')`, 90000); await sendMessage('I jeszcze dopisz, że w niedzielę zamknięte');
  await sleep(1000); await screenshot('follow-up-during-work');
  await waitFor(`document.querySelector('.final')`, 600000); await sleep(1500); await screenshot('after-first');
  await phase('idle'); await sleep(800); await screenshot('after-follow-up');
  const count = await js(`document.querySelectorAll('.final').length`);
  await sendMessage('Zmień kolor przycisku na ciemnozielony i dopisz pod godzinami: Zapraszam bez zapisów');
  await waitFor(`document.querySelectorAll('.final').length > ${count}`, 300000); await phase('idle'); await sleep(800); await screenshot('after-change');
  console.log('HANDOVERS:', await js(`document.querySelectorAll('.handover').length`), 'LINEUP:', await js(`document.querySelectorAll('.chat-row').length`));
};
