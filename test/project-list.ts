// The project list in the window, without Claude. test/project-list-data.ts prepares the conversations.
import type { Driver } from './driver.ts'; import type { WindowEvents } from '../src/shared/ipc.ts';
export default async ({ w, js, screenshot, sleep, click }: Driver) => {
  const t = <R>(k: string) => js<R>(k), rowList = () => js<string[]>(`[...document.querySelectorAll('.project-row')].map(b => b.innerText.replace(/\\n/g, ' | ') + (b.getAttribute('aria-current') ? ' <-' : '') + (b.querySelector('i') ? ' *' : ''))`);
  console.log('start', await rowList()); await screenshot('list');
  await t(`document.getElementById('field').value = 'szkic pierwszego'`);
  await click('.project-row', 1); await sleep(300); console.log('after a click', (await rowList()).slice(0, 3), await t(`document.getElementById('name').textContent + ' / entries ' + document.querySelectorAll('.entries > li').length + ' / field "' + document.getElementById('field').value + '"'`));
  const id = await t<string>(`document.querySelectorAll('.project-row')[0].dataset.id`), s = <K extends keyof WindowEvents>(type: K, d: Partial<WindowEvents[K]>) => w.webContents.send('event', type, d, id);
  s('entry', { id: 'stranger', t: 'info', time: 1, text: 'Z INNEGO PROJEKTU' }); s('project', { id, name: 'Pierwszy', phase: 'work', who: 'planner', asks: true, changedAt: Date.now() }); await sleep(200);
  console.log('in the background', (await rowList())[0], 'leak:', await t(`document.body.innerText.includes('Z INNEGO PROJEKTU')`)); await screenshot('in-background');
  await click('.project-row', 0); await sleep(300); console.log('back', (await rowList())[0], await t(`document.getElementById('field').value`));
  await click('#newProject'); await sleep(300); console.log('created', await t(`document.getElementById('name').textContent + ' / ' + !!document.querySelector('.blank') + ' / selected '  + document.querySelectorAll('[aria-current=true]').length`)); await screenshot('created');
  await t(`(() => { const b = [...document.querySelectorAll('.project-row')]; b[2].click(); b[3].click(); b[4].click(); })()`); await sleep(400); console.log('fast clicking', await t(`document.querySelector('[aria-current=true]').dataset.id === document.querySelectorAll('.project-row')[4].dataset.id`), await t(`document.querySelectorAll('.entries > li').length`));
};
