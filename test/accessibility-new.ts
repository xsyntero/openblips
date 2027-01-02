// Accessibility of the screens from 0.7.0 (axe-core) in both themes, on a root from routines-data. Without Claude.
import { nativeTheme } from 'electron'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import type { Driver } from './driver.ts';
export default async ({ w, js, sleep, click, menu, waitFor }: Driver) => {
  // The checker uses eval, which the window rightly does not allow. We turn this protection off only in the test.
  const d = w.webContents.debugger; d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setBypassCSP', { enabled: true }); await js('location.reload()'); await sleep(800); await waitFor(`document.querySelector('.project-row')`, 20000);
  const Z = path.join(import.meta.dirname, '../src/assets'); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  let bad = 0; const examine = async (what: string) => { const r = await js<string[]>(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + n.html.slice(0, 130)).join('\\n      ')))`); bad += r.length; console.log(nativeTheme.themeSource, what, r.length ? `\n   ${r.join('\n   ')}` : 'clean'); };
  const esc = async () => { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); await sleep(400); }, open = async (sel: string) => { await js(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }))`); await sleep(400); };
  await js(`window.team.set('welcomed', true).then(() => 1)`); await js(`window.team.memorize?.('planner', 'Przyciski na stronach mają być zielone.')`).catch(() => {}); await waitFor(`document.getElementById('late')`, 8000); await js(`window.team.pin('p3', true)`);
  for (const m of ['dark', 'light'] as const) {
    nativeTheme.themeSource = m; await sleep(400); await click('.project-row', 0); await sleep(500); await examine('late routine and pinned project');
    w.webContents.send('event', 'closing', [{ id: 'x', name: 'Kot w porcie', phase: 'work', who: 'coder', asks: false }], null); await waitFor(`document.querySelector('#closingAsks[open]')`, 4000); await sleep(300); await examine('question before closing'); await click('#closingStay'); await sleep(200);
    await open('#model'); await examine('model picker'); await esc();
    await js(`(() => { const p = document.getElementById('search'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(p, 'odpowiedz 3'); p.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(500); await examine('search'); await click('#searchClear'); await sleep(300);
    await menu(1, 'menuRoutines'); await sleep(600); await examine('routines: list'); await click('#newRoutine'); await sleep(300); await examine('routines: form'); await esc();
    await click('#showSettings'); await sleep(600); for (const d of ['work', 'data', 'team']) { await click(`#settingsNav [data-section=${d}]`); await sleep(700); await examine(`settings: ${d}`); }
    await click('#agents [data-k=planner]'); await sleep(700); for (let i = 0, n = await js<number>(`document.querySelectorAll('#settings [role=tab]').length`); i < n; i++) { await click('#settings [role=tab]', i); await sleep(600); assert.equal(await js(`document.querySelectorAll('#settings [role=tab]')[${i}].getAttribute('aria-selected')`), 'true'); await examine(`agent: ${await js(`document.querySelectorAll('#settings [role=tab]')[${i}].innerText`)}`); }
    await js('location.reload()'); await sleep(900); await waitFor(`document.querySelector('.project-row')`, 4000); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  }
  assert.equal(bad, 0);
};
