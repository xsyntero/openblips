// The sidebar in the window, without Claude: sections and their screens, the card of a new project, and motion: nothing moves at rest and nothing at all with reduced motion. Data: node test/routines-data.ts <root>
import assert from 'node:assert/strict'; import type { Driver } from './driver.ts';
const SECTIONS = ['all', 'routines', 'skills'];
export default async ({ w, js, sleep, click, screenshot, waitFor }: Driver) => {
  w.setContentSize(1360, 860); await js(`window.team.set('welcomed', true).then(() => 1)`);
  const chosen = () => js<string[]>(`[...document.querySelectorAll('#sidebar [aria-current=page], #projects .project-row[aria-current], #draft')].map(e => e.id || 'project ' + e.title)`), key = (k: string) => js(`dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, ctrlKey: true, bubbles: true, cancelable: true }))`), text = (sel: string) => js<string>(`document.querySelector(${JSON.stringify(sel)}).textContent`);
  const project = (await chosen())[0]!; assert.match(project, /^project /); await js(`(f => { f.value = 'half a sentence'; })(document.getElementById('field'))`);

  // Each section has its own screen. The conversation waits underneath, so the unsent text stays, and the column of icons belongs only to a project.
  for (const k of SECTIONS) {
    await click(`#section-${k}`); await sleep(200); assert.deepEqual(await chosen(), [`section-${k}`], 'exactly one thing is chosen'); assert(await js(`!!document.querySelector('.section-screen h2') && !document.getElementById('rail') && !!document.getElementById('field').closest('[inert]')`), `screen ${k}`); await screenshot(k);
    assert.deepEqual(await js(`(s => [...s.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.className))(document.querySelector('.section-screen'))`), [], `overflow on ${k}`);
  }
  assert.equal(await text('#section-all small'), '14'); assert.equal(await text('#section-routines small'), '1'); assert.equal(await js(`document.querySelectorAll('#section-skills small').length`), 0, 'a zero is not shown');

  // The search field of the sidebar filters the screen "Projects" too.
  await click('#section-all'); await js(`(i => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'drugi'); i.dispatchEvent(new Event('input', { bubbles: true })); })(document.getElementById('search'))`); await waitFor(`document.querySelectorAll('#allProjects > li').length === 1`, 3000); await click('#searchClear'); await sleep(200);
  // A routine can be switched off here, and its row opens the routines of its project.
  await click('#section-routines'); await sleep(200); await click('#allRoutines [role=switch]'); await waitFor(`document.querySelector('#allRoutines [role=switch]').getAttribute('aria-checked') === 'false'`, 3000); await click('#allRoutines [role=switch]'); await waitFor(`document.querySelector('#allRoutines [role=switch]').getAttribute('aria-checked') === 'true'`, 3000);
  await click('#allRoutines li > button'); await waitFor(`document.getElementById('routines')`, 3000); w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); await waitFor(`!document.getElementById('routines')`, 3000);

  // Back in the same project the text is where it was. A new project has a card of its own.
  await js(`[...document.querySelectorAll('.project-row')].find(e => 'project ' + e.title === ${JSON.stringify(project)}).click()`); await waitFor(`!document.querySelector('.section-screen')`, 3000); assert.deepEqual(await chosen(), [project]); assert.equal(await js(`document.getElementById('field').value`), 'half a sentence'); assert(await js(`!!document.getElementById('rail') && !document.getElementById('field').closest('[inert]')`));
  await click('#section-skills'); await sleep(200); await key('n'); await waitFor(`document.getElementById('draft')`, 3000); assert.deepEqual(await chosen(), ['draft']); assert.equal(await js(`document.getElementById('newProject').getAttribute('aria-pressed')`), 'true'); await screenshot('draft');
  await click('#section-all'); await sleep(200); await click('.wide-row'); await waitFor(`!document.querySelector('.section-screen') && document.querySelector('.project-row[aria-current]')`, 3000);

  // With motion: each step moves only what the compositor can move alone, and a moment later nothing moves.
  await w.loadURL(w.webContents.getURL().replace(/\?still=1/, '')); await waitFor(`document.querySelector('.project-row')`, 20000); await sleep(1500);
  const moving = () => js<string[]>(`document.getAnimations().filter(a => a.playState === 'running').map(a => (a.animationName || a.transitionProperty || 'move') + ' ' + (a.effect.target.id || a.effect.target.className.baseVal || a.effect.target.className))`);
  const properties = () => js<string[]>(`[...new Set(document.getAnimations().flatMap(a => (a.transitionProperty ? [a.transitionProperty] : a.effect.getKeyframes().flatMap(f => Object.keys(f).filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p))))))]`);
  const ALLOWED = ['transform', 'opacity', 'translate', 'scale', 'rotate', 'color', 'background-color', 'visibility'], seen = new Set<string>();
  for (const sel of [...SECTIONS.map(k => `#section-${k}`), '#newProject', '#projects .project-row', '#section-skills', '#projects > li:nth-child(2) .project-row']) {
    await js(`document.querySelector(${JSON.stringify(sel)}).click()`); await sleep(60); (await properties()).forEach(p => seen.add(p)); await waitFor(`!document.getAnimations().some(a => a.playState === 'running')`, 4000).catch(async () => assert.deepEqual(await moving(), [], `still moving after ${sel}`));
  }
  assert(seen.has('transform'), 'nothing moved at all'); assert.deepEqual([...seen].filter(p => !ALLOWED.includes(p)), [], 'an expensive property is animated'); console.log('animated:', [...seen].join(', '));
  // Windows asks for less motion: everything changes at once.
  w.webContents.debugger.attach('1.3'); await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await sleep(300);
  for (const sel of ['#section-all', '#section-skills', '#newProject', '#projects .project-row']) { await js(`document.querySelector(${JSON.stringify(sel)}).click()`); await sleep(60); assert.deepEqual(await moving(), [], `motion in spite of the Windows setting: ${sel}`); }
};
