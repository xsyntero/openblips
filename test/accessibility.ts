// Readability and accessibility of the app window (axe-core) in both themes. Conversations: test/showcase-data.ts. Without Claude.
import { ipcMain, nativeTheme } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import type { Driver } from './driver.ts';
export default async ({ w, js, sleep, click, menu, waitFor }: Driver) => {
  // The checker uses eval, which the window rightly does not allow. We turn this protection off only in the test.
  const d = w.webContents.debugger; d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setBypassCSP', { enabled: true }); await js('location.reload()'); await sleep(800); await waitFor(`document.querySelector('.project-row')`, 20000);
  const Z = path.join(import.meta.dirname, '../src/assets'); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  const examine = async (what: string) => { const r = await js<string[]>(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + n.html.slice(0, 130)).join('\\n      ')))`); console.log(nativeTheme.themeSource, what, r.length ? `\n   ${r.join('\n   ')}` : 'clean'); };
  for (const m of ['dark', 'light'] as const) {
    nativeTheme.themeSource = m; await sleep(400); await click('.project-row', 0); await sleep(400); await examine('conversation');
    await click('.chat-row', 1); await sleep(300); await examine('chat with an agent'); await click('#team-chat'); await sleep(200);
    for (const k of ['progress', 'files', 'preview']) { await click(k === 'progress' ? '#rail-progress' : `#tab-${k}`); await sleep(700); await examine(`panel: ${k}`); } await click('#collapsePanel'); await sleep(300);
    await menu(0); await sleep(200); await examine('menu'); await js(`document.getElementById('menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await sleep(200);
    await click('#newProject'); await sleep(300); await examine('new project');
    // Entrance animations make texts lighter, so the check waits until they end.
    await click('#showSettings'); await sleep(600); w.webContents.send('event', 'limit', { when: Date.now(), fiveHours: { count: .42, resetsAt: Date.now() / 1000 + 7200 }, week: { count: .93, resetsAt: Date.now() / 1000 + 3e5 } }, null);
    for (const d of ['general', 'look', 'claude', 'o', 'team']) { await click(`#settings [data-section=${d}]`); await sleep(700); await examine(`settings: ${d}`); }
    await click('#agents [data-k=builder]'); await sleep(700); await examine('editing an agent'); await click('#backToAgents'); await sleep(400); await click('#addAgent'); await sleep(700); await examine('new agent'); await click('#backToAgents'); await sleep(300);
    await click('#settings [data-section=o]'); await sleep(400); await click('#showIntroduction'); await sleep(2500); await examine('introduction: team'); await click('#next'); await sleep(900); await examine('introduction: Claude'); await click('#getStarted'); await waitFor(`!document.getElementById('intro')`, 3000); await sleep(300);
    w.webContents.send('event', 'update', m === 'dark' ? '9.9.8' : '9.9.9', null); await sleep(700); await examine('new version card');
  }
  ipcMain.removeHandler('installUpdate'); ipcMain.handle('installUpdate', () => new Promise(() => {})); await click('#startUpdate'); await sleep(900); for (const m of ['light', 'dark'] as const) { nativeTheme.themeSource = m; await sleep(400); await examine('update overlay'); }
};
