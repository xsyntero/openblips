// Screenshots of the conversations from the list one by one, without sending anything to Claude.
export default async ({ js, screenshot, click, sleep }) => {
  const count = await js(`document.querySelectorAll('.project-row').length`);
  for (let i = 0; i < Math.min(count, 4); i++) { await click('.project-row', i); await sleep(400); await screenshot(`conversation-${i}`); console.log(await js(`document.getElementById('name').textContent + ' ' + document.querySelectorAll('.entries > li').length`)); }
};
