// A game: an answer in the user's own words, Stop during building, Resume, then to the end.
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, phase, sleep }: Driver) => {
  await sendMessage('Chcę małą grę o kocie, który zbiera ryby w porcie');
  await waitFor(`document.querySelector('.card form')`, 120000);
  await sendMessage('Wybierz wszystko za mnie, ma być prosto i szybko');
  await waitFor(`[...document.querySelectorAll('.card .btn')].some(b => b.textContent === 'Zaczynamy')`, 120000); await sleep(500); await screenshot('team-game');
  await click('.card .link'); await sleep(300); await screenshot('change');
  await js(`[...document.querySelectorAll('.card .btn')].find(b => b.textContent === 'Zaczynamy').click()`);
  await waitFor(`document.querySelector('#conversations li:nth-of-type(3) .dots') && document.querySelector('.handover')`, 180000);
  await sleep(6000); await click('#stop'); await phase('stop'); await sleep(400); await screenshot('stop');
  const before = await js(`document.querySelectorAll('.entries > li').length`); await sleep(4000);
  console.log('NOTHING NEW AFTER STOP:', before === await js(`document.querySelectorAll('.entries > li').length`));
  await click('#stop'); await sleep(1500); await screenshot('resumed');
  let was = '';
  for (;;) {
    const now = await js<string>(`document.querySelectorAll('.handover').length + '|' + document.getElementById('stop').hidden + '|' + document.getElementById('stopText').textContent`);
    if (now !== was) { was = now; await sleep(1200); await screenshot('stage'); if (now.includes('|true|') || now.endsWith('Wznów')) break; }
    await sleep(1000);
  }
  if (await js(`!!document.querySelector('.final .btn')`)) { await click('.final .btn'); await sleep(2500); await screenshot('preview'); }
};
