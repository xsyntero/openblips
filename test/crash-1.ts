// Two teams at once, switching, and then a sudden exit without goodbye (like a computer crash).
import { app } from 'electron';
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, sleep }: Driver) => {
  await sendMessage('Bardzo prosta wizytówka szewca Jana: nazwa i godziny otwarcia. Nic więcej.');
  await waitFor(`document.querySelector('.project-row')`, 5000); await click('#newProject'); await sleep(300);
  await sendMessage('Bardzo prosta strona: odliczanie dni do wakacji. Nic więcej.'); await sleep(800);
  console.log('PROJECTS', await js(`document.querySelectorAll('.project-row').length`));
  await waitFor(`[...document.querySelectorAll('.project-row small')].filter(x => /odpowiedź/.test(x.textContent)).length === 2`, 60000); await screenshot('both-ask');
  const open = (text: string) => js(`[...document.querySelectorAll('.project-row')].find(b => /${text}/i.test(b.dataset.id)).click()`), start = `[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy')`;
  await open('wizyt'); await sleep(400);
  if (await js(`!!document.querySelector('.card form')`)) await click('.card form button[type=submit]');
  await waitFor(start, 60000); await js(`${start}.click()`); await waitFor(`document.querySelector('.handover')`, 60000); await waitFor(`document.querySelector('.steps .current')`, 60000);
  await screenshot('before-crash'); await sleep(700);
  console.log('CRASH'); app.exit(1); await sleep(5000);
};
