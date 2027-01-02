// A real project with Claude in any language: --request="…" before --hidden (without it an interrupted one is resumed). Prints everything the agents said and takes screenshots for the description of the app.
import { nativeTheme } from 'electron';
import type { Driver } from './driver.ts';
export default async ({ w, js, screenshot, waitFor, sendMessage, click, sleep }: Driver) => {
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); await sleep(300);
  const request = process.argv.find(a => a.startsWith('--request='))?.slice(10), start = `document.querySelector('.card .lineup') && [...document.querySelectorAll('.card .btn.primary')].at(-1)`;
  // Without --request it resumes the interrupted project from the given root.
  if (request) {
    await sendMessage(request); await waitFor(`${start} || document.querySelector('.card form')`, 120000);
    if (await js(`!!document.querySelector('.card form')`)) { await sleep(400); await screenshot('questions'); await click('.card fieldset:first-of-type input', 0); await click('.card form button[type=submit]'); }
    await waitFor(start, 120000); await sleep(500); await screenshot('team'); await js(`${start}.click()`);
    await waitFor(`document.querySelector('.steps .current')`, 420000); await sleep(25000); await screenshot('work');
  } else { await click('.project-row'); await sleep(800); await screenshot('interrupted'); console.log('resumes:', await js(`document.querySelector('#stop').innerText`)); await click('#stop'); }
  await waitFor(`document.querySelector('.final') || document.querySelector('.entries > li .error')`, 900000); await sleep(1500); await screenshot('result');
  console.log(await js(`[...document.querySelectorAll('.entries > li')].map(l => l.dataset.t + ': ' + l.innerText.replace(/\\s*\\n\\s*/g, ' | ')).join('\\n')`));
  await js(`[...document.querySelectorAll('.final .btn.primary')].at(-1).click()`); await sleep(2500); await screenshot('preview'); await click('#phone'); await sleep(900); await screenshot('phone'); await click('#back');
};
