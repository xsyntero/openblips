// First replace the session numbers in the save with ones that don't exist.
// A loaded project without agent sessions: does the team remember the conversation and can it change the finished page.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, phase, sleep }: Driver) => {
  await js(`[...document.querySelectorAll('.project-row')].find(b => /pizz/i.test(b.textContent)).click()`); await sleep(400);
  await sendMessage('Bez zmian w projekcie, tylko odpowiedz: o co mnie pytałeś na początku i co wybrałem w sprawie nastroju?'); await sleep(1000); await phase('idle');
  console.log('MEMORY:', await js(`[...document.querySelectorAll('li[data-t=message] .selectable')].at(-1).innerText`));
  const n = await js(`document.querySelectorAll('.final').length`);
  await sendMessage('Zmień opłatę za dostawę na 12 zł'); await waitFor(`document.querySelectorAll('.final').length > ${n}`, 300000); await phase('idle'); await sleep(500); await screenshot('after-change');
};
