// Renaming and deleting from the list, without Claude. Data: test/project-list-data.ts.
import assert from 'node:assert/strict';
import type { Driver } from './driver.ts';
export default async ({ w, js, screenshot, sleep, click, menu }: Driver) => {
  const rowList = () => js<string[]>(`[...document.querySelectorAll('.project-row b')].slice(0, 4).map(b => b.textContent)`);
  const typeText = (t: string, k: string) => js(`(() => { const p = document.querySelector('.name-field'); p.value = ${JSON.stringify(t)}; p.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true, cancelable: true })); })()`), heading = () => js(`document.getElementById('name').textContent`);
  await menu(1); await sleep(200); await screenshot('menu'); await js(`document.getElementById('menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await sleep(300); console.log('Escape closes the menu:', await js(`!document.getElementById('menu')`));
  await menu(0, 'menuRename'); await sleep(100); await screenshot('editing');
  w.webContents.send('event', 'project', { id: 'p1', name: 'Drugi projekt', phase: 'idle', who: null, asks: false, changedAt: Date.now() - 5e6 }, 'p1'); await sleep(100);
  console.log('the field survived a refresh:', await js(`!!document.querySelector('.name-field')`));
  await typeText('  Moja   nowa nazwa ', 'Enter'); await sleep(300); console.log('Enter', await rowList(), await heading());
  await menu(0, 'menuRename'); await typeText('Nie zapisuj', 'Escape'); await sleep(200); await menu(0, 'menuRename'); await typeText('   ', 'Enter'); await sleep(200); console.log('Escape i puste', (await rowList())[0]);
  await menu(0, 'menuRename'); await typeText('<img src=x onerror=alert(1)>', 'Enter'); await sleep(300); console.log('HTML characters', (await rowList())[0], await js(`document.querySelectorAll('#projects img').length`)); await menu(0, 'menuRename'); await typeText('Moja nowa nazwa', 'Enter'); await sleep(200);
  const n = await js(`document.querySelectorAll('.project-row').length`); await menu(0, 'menuDelete'); await sleep(900); console.log('removed', n, '→', await js(`document.querySelectorAll('.project-row').length`), await rowList(), 'opened:', await heading()); await screenshot('deleted');
  await click('#undo'); await sleep(900); console.log('brought back', await rowList(), 'opened:', await heading(), await js(`document.querySelectorAll('.entries > li').length`));
  for (let i = 0; i < 40 && await js(`!!document.querySelector('.project-row')`); i++) { await menu(0, 'menuDelete'); await sleep(350); }
  await sleep(500); assert.equal(await js(`document.querySelectorAll('.project-row').length + ' ' + !!document.querySelector('.blank')`), '0 true', 'all projects removed'); await screenshot('isEmpty');
  await click('#section-all'); await sleep(200); await click('#filter-deleted'); await sleep(400); console.log('in the archive:', await js(`document.querySelectorAll('#archiveList li').length`)); await screenshot('archive');
  const first = await js(`document.querySelector('#archiveList b').textContent`); await click('#archiveList button'); await sleep(900); console.log('restored from the archive:', first, '→', await rowList(), 'opened:', await heading(), 'left:', await js(`document.querySelectorAll('#archiveList li').length`));
};
