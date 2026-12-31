// Czytelność i dostępność okna aplikacji (axe-core) w obu motywach. Rozmowy: test/pokaz-dane.mjs. Bez Claude.
import { nativeTheme } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ w, js, spij, klik, menu, czekaj }) => {
  // Badacz używa eval, na co okno słusznie nie pozwala. Wyłączamy tę ochronę tylko w teście.
  const d = w.webContents.debugger; d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setBypassCSP', { enabled: true }); await js('location.reload()'); await spij(800); await czekaj(`document.querySelector('.wiersz-p')`, 20000);
  const Z = path.join(import.meta.dirname, '../src/zasoby'); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  const badaj = async co => { const r = await js(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + n.html.slice(0, 130)).join('\\n      ')))`); console.log(nativeTheme.themeSource, co, r.length ? `\n   ${r.join('\n   ')}` : 'czysto'); };
  for (const m of ['dark', 'light']) {
    nativeTheme.themeSource = m; await spij(400); await klik('.wiersz-p', 0); await spij(400); await badaj('rozmowa');
    await klik('.stacja .agent', 1); await spij(300); await badaj('wątek'); await klik('#wrocZespol'); await spij(200);
    await menu(0); await spij(200); await badaj('menu'); await js(`document.getElementById('menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await spij(200);
    await klik('#nowy'); await spij(300); await badaj('nowy projekt');
  }
};
