// Czytelność i dostępność okna aplikacji (axe-core) w obu motywach. Rozmowy: test/showcase-data.mjs. Bez Claude.
import { ipcMain, nativeTheme } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ w, js, spij, klik, menu, czekaj }) => {
  // Badacz używa eval, na co okno słusznie nie pozwala. Wyłączamy tę ochronę tylko w teście.
  const d = w.webContents.debugger; d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setBypassCSP', { enabled: true }); await js('location.reload()'); await spij(800); await czekaj(`document.querySelector('.wiersz-p')`, 20000);
  const Z = path.join(import.meta.dirname, '../src/assets'); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  const badaj = async co => { const r = await js(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + n.html.slice(0, 130)).join('\\n      ')))`); console.log(nativeTheme.themeSource, co, r.length ? `\n   ${r.join('\n   ')}` : 'czysto'); };
  for (const m of ['dark', 'light']) {
    nativeTheme.themeSource = m; await spij(400); await klik('.wiersz-p', 0); await spij(400); await badaj('rozmowa');
    await klik('.czat-a', 1); await spij(300); await badaj('rozmowa z agentem'); await klik('#czat-zespol'); await spij(200);
    for (const k of ['postep', 'pliki', 'podglad']) { await klik(k === 'postep' ? '#listwa-postep' : `#karta-${k}`); await spij(700); await badaj(`panel: ${k}`); } await klik('#zwinPanel'); await spij(300);
    await menu(0); await spij(200); await badaj('menu'); await js(`document.getElementById('menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await spij(200);
    await klik('#nowy'); await spij(300); await badaj('nowy projekt');
    // Animacje wejścia rozjaśniają napisy, więc badanie czeka, aż się skończą.
    await klik('#pokazUstawienia'); await spij(600); w.webContents.send('zdarzenie', 'limit', { kiedy: Date.now(), godziny: { ile: .42, odnowa: Date.now() / 1000 + 7200 }, tydzien: { ile: .93, odnowa: Date.now() / 1000 + 3e5 } }, null);
    for (const d of ['ogolne', 'wyglad', 'claude', 'o', 'zespol']) { await klik(`#ustawienia [data-dzial=${d}]`); await spij(700); await badaj(`ustawienia: ${d}`); }
    await klik('#agenci [data-k=budowniczy]'); await spij(700); await badaj('edycja agenta'); await klik('#wrocAgenci'); await spij(400); await klik('#dodajAgenta'); await spij(700); await badaj('nowy agent'); await klik('#wrocAgenci'); await spij(300);
    await klik('#ustawienia [data-dzial=o]'); await spij(400); await klik('#pokazWstep'); await spij(2500); await badaj('wstęp: zespół'); await klik('#dalej'); await spij(900); await badaj('wstęp: Claude'); await klik('#zaczynajmy'); await czekaj(`!document.getElementById('wstep')`, 3000); await spij(300);
    w.webContents.send('zdarzenie', 'aktualizacja', m === 'dark' ? '9.9.8' : '9.9.9', null); await spij(700); await badaj('karta z nową wersją');
  }
  ipcMain.removeHandler('aktualizuj'); ipcMain.handle('aktualizuj', () => new Promise(() => {})); await klik('#zaktualizuj'); await spij(900); for (const m of ['light', 'dark']) { nativeTheme.themeSource = m; await spij(400); await badaj('zasłona aktualizacji'); }
};
