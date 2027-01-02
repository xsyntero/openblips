// The sidebar with 400 projects, without Claude: only the rows in view exist, and everything a row can do still works. Data: node test/project-list-data.ts <root> 400
import assert from 'node:assert/strict'; import type { Driver } from './driver.ts';
export default async ({ w, js, screenshot, sleep, click, menu, projectNames }: Driver) => {
  w.setContentSize(1360, 860); await sleep(400);
  const drawn = () => js<number>(`document.querySelectorAll('#projects > li').length`), scrollTo = async (y: number) => { await js(`(e => { e.scrollTop = ${y}; e.dispatchEvent(new Event('scroll')); })(document.getElementById('projects').parentElement)`); await sleep(150); };
  const places = () => js<number[]>(`[...document.querySelectorAll('#projects > li')].map(e => +e.ariaPosInSet)`), write = async (t: string) => { await js(`(() => { const p = document.getElementById('search'); p.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(p, ${JSON.stringify(t)}); p.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(500); };
  const fewRows = async (where: string) => { const n = await drawn(); assert(n > 5 && n < 32, `${n} rows drawn, ${where}`); };
  /** No gap in view: the rows from the top of the box to its bottom touch each other. */
  const covered = async (where: string) => assert(await js(`(() => { const b = document.getElementById('projects').parentElement.getBoundingClientRect(), r = [...document.querySelectorAll('#projects > li')].map(e => [e.getBoundingClientRect().top, e.offsetHeight]).filter(([y, h]) => y + h > b.top && y < b.bottom); return r.length > 3 && r.every(([y], i) => !i || Math.abs(y - r[i - 1][0] - r[i - 1][1]) < 1); })()`), `a hole in the list, ${where}`);
  await fewRows('at the top'); await covered('at the top'); assert.equal(await js(`document.querySelector('#projects > li').ariaSetSize`), '400');
  const all = await projectNames(); assert.equal(all.length, 400); assert.equal(new Set(all).size, 400); await scrollTo(0);
  // Every row keeps its height, also the open card: the list counts with these heights and does not measure.
  const exact = async (where: string) => assert.deepEqual(await js(`[...document.querySelectorAll('#projects > li')].map(e => [e.innerText, [...e.children].find(c => !c.matches('.tongue')).getBoundingClientRect().height, e.clientHeight]).filter(([, h, place]) => h > place)`), [], `a row taller than its place, ${where}`);
  await exact('at the top'); await scrollTo(9000); await fewRows('in the middle'); await covered('in the middle'); await exact('in the middle'); assert((await places()).includes(1), 'the open project should stay drawn'); await screenshot('middle');
  // The menu, the new name and the pin far down the list.
  const i = Math.floor(await drawn() / 2), name = await js<string>(`document.querySelectorAll('.project-row')[${i}].title`); await menu(i, 'menuRename');
  await js(`document.querySelector('.name-field').value = 'Nazwa w połowie'`); await scrollTo(0); assert.equal(await js(`document.querySelector('.name-field')?.value`), 'Nazwa w połowie', 'scrolling away lost the typed name');
  await js(`document.querySelector('.name-field').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))`); await sleep(200); const renamed = all.map(n => (n === name ? 'Nazwa w połowie' : n)); assert.deepEqual(await projectNames(), renamed);
  await scrollTo(9000); await menu(i, 'menuPin'); await sleep(400); await scrollTo(0); assert.equal(await js(`document.querySelector('.project-row').title`), 'Nazwa w połowie'); assert(await js(`!!document.querySelector('.project-row .pinned')`)); await menu(0, 'menuPin'); await sleep(300);
  // Searching finds projects that are not drawn, also by a word from the conversation, and opens the first with Enter.
  await write('projekt 399'); assert.deepEqual(await projectNames(), ['Projekt 399']); await write('odpowiedz 3'); await fewRows('found'); await covered('found'); await exact('found'); assert(await js(`document.querySelectorAll('.found').length > 3`)); await screenshot('found');
  await write('projekt 350'); await js(`document.getElementById('search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))`); await sleep(700);
  assert.equal(await js(`document.getElementById('name').textContent`), 'Projekt 350'); assert(await js(`(() => { const b = document.getElementById('projects').parentElement.getBoundingClientRect(), r = document.querySelector('.project-row[aria-current]').closest('li').getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1; })()`), 'the opened project is out of view'); await covered('after opening'); await exact('after opening'); await screenshot('opened');
  // Tab walks out of the drawn part by itself, because the next rows appear in time.
  await js(`[...document.querySelectorAll('.project-row')].at(-1).focus()`); await sleep(1300); assert(await js(`[...document.querySelectorAll('.project-row')].at(-1) !== document.activeElement`), 'nothing is drawn after the focused row');
  await click('#newProject'); await sleep(300); await fewRows('new project'); await covered('new project');
};
