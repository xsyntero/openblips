// Deleting a project while the team is building, then Undo and Resume.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, phase, sleep, menu }: Driver) => {
  await sendMessage('Bardzo prosta wizytówka kwiaciarni Mak: nazwa i godziny otwarcia. Nic więcej, bez pytań.');
  const start = `[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy')`;
  await waitFor(`${start} || document.querySelector('.card form')`, 60000); if (await js(`!!document.querySelector('.card form')`)) await click('.card form button[type=submit]');
  await waitFor(start, 60000); await menu(0, 'menuRename'); await js(`(() => { const p = document.querySelector('.name-field'); p.value = 'Moje kwiaty'; p.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); })()`);
  await js(`${start}.click()`); await waitFor(`document.querySelector('.steps .current')`, 90000); await sleep(1500);
  const t = Date.now(); await menu(0, 'menuDelete'); await waitFor(`document.getElementById('notify')`, 20000);
  console.log('REMOVED WHILE WORKING', Date.now() - t, 'ms:', await js(`document.getElementById('notify').textContent`)); await sleep(1500);
  await click('#undo'); await waitFor(`document.querySelector('.project-row')`, 5000); await sleep(300); console.log('BROUGHT BACK', await js(`document.querySelector('.project-row').innerText.replace(/\\n/g, ' | ')`));
  await click('#stop'); await waitFor(`document.querySelector('.final')`, 300000); await phase('idle'); await sleep(500); await screenshot('end'); console.log('NAME', await js(`document.getElementById('name').textContent`));
};
