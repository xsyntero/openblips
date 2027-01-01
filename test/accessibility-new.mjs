// Dostępność ekranów z 0.7.0 (axe-core) w obu motywach, na korzeniu z rutyny-dane. Bez Claude.
import { nativeTheme } from 'electron'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ w, js, spij, klik, menu, czekaj }) => {
  // Badacz używa eval, na co okno słusznie nie pozwala. Wyłączamy tę ochronę tylko w teście.
  const d = w.webContents.debugger; d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setBypassCSP', { enabled: true }); await js('location.reload()'); await spij(800); await czekaj(`document.querySelector('.wiersz-p')`, 20000);
  const Z = path.join(import.meta.dirname, '../src/assets'); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  let zle = 0; const badaj = async co => { const r = await js(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + n.html.slice(0, 130)).join('\\n      ')))`); zle += r.length; console.log(nativeTheme.themeSource, co, r.length ? `\n   ${r.join('\n   ')}` : 'czysto'); };
  const esc = async () => { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); await spij(400); }, otworz = async sel => { await js(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }))`); await spij(400); };
  await js(`window.zespol.ustaw('powitane', true).then(() => 1)`); await js(`window.zespol.zapamietaj?.('planista', 'Przyciski na stronach mają być zielone.')`).catch(() => {}); await czekaj(`document.getElementById('spozniona')`, 8000); await js(`window.zespol.przypnij('p3', true)`);
  for (const m of ['dark', 'light']) {
    nativeTheme.themeSource = m; await spij(400); await klik('.wiersz-p', 0); await spij(500); await badaj('spóźniona rutyna i przypięty projekt');
    await otworz('#model'); await badaj('wybór modelu'); await esc();
    await js(`(() => { const p = document.getElementById('szukaj'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(p, 'odpowiedz 3'); p.dispatchEvent(new Event('input', { bubbles: true })); })()`); await spij(500); await badaj('szukanie'); await klik('#szukajCzysc'); await spij(300);
    await menu(1, 'mRutyny'); await spij(600); await badaj('rutyny: lista'); await klik('#nowaRutyna'); await spij(300); await badaj('rutyny: formularz'); await esc();
    await klik('#pokazUstawienia'); await spij(600); for (const d of ['praca', 'dane', 'zespol']) { await klik(`#ustawienia [data-dzial=${d}]`); await spij(700); await badaj(`ustawienia: ${d}`); }
    await klik('#agenci [data-k=planista]'); await spij(700); for (let i = 0, n = await js(`document.querySelectorAll('#ustawienia [role=tab]').length`); i < n; i++) { await klik('#ustawienia [role=tab]', i); await spij(600); assert.equal(await js(`document.querySelectorAll('#ustawienia [role=tab]')[${i}].getAttribute('aria-selected')`), 'true'); await badaj(`agent: ${await js(`document.querySelectorAll('#ustawienia [role=tab]')[${i}].innerText`)}`); }
    await js('location.reload()'); await spij(900); await czekaj(`document.querySelector('.wiersz-p')`, 4000); await js(`${fs.readFileSync(path.join(Z, 'axe.min.js'), 'utf8')}\n; 1`);
  }
  assert.equal(zle, 0);
};
