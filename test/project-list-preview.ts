// Screenshots of the conversations from the list one by one, without sending anything to Claude.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, click, sleep }: Driver) => {
  const count = await js<number>(`document.querySelectorAll('.project-row').length`);
  for (let i = 0; i < Math.min(count, 4); i++) { await click('.project-row', i); await sleep(400); await screenshot(`conversation-${i}`); console.log(await js(`document.getElementById('name').textContent + ' ' + document.querySelectorAll('.entries > li').length`)); }
};
