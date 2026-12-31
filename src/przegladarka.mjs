// Przeglądarka Testera: ukryte okno, w którym agent naprawdę otwiera projekt, klika i pisze.
import { BrowserWindow, session } from 'electron';
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const spij = ms => new Promise(r => setTimeout(r, ms));
const zasob = n => fs.readFileSync(path.join(import.meta.dirname, 'zasoby', n), 'utf8');
let badacz;
const KLAWISZE = {
  left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39], up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40],
  space: [' ', 'Space', 32, ' '], enter: ['Enter', 'Enter', 13, '\r'], escape: ['Escape', 'Escape', 27], tab: ['Tab', 'Tab', 9],
  w: ['w', 'KeyW', 87, 'w'], a: ['a', 'KeyA', 65, 'a'], s: ['s', 'KeyS', 83, 's'], d: ['d', 'KeyD', 68, 'd'], p: ['p', 'KeyP', 80, 'p'], r: ['r', 'KeyR', 82, 'r'],
};

// Działa wewnątrz strony: szuka elementu po widocznym tekście, etykiecie albo selektorze CSS.
const ZNAJDZ = `(co) => {
  const n = s => (s ?? '').replace(/\\s+/g, ' ').trim().toLowerCase(), c = n(co);
  const widac = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const nazwa = e => n(e.getAttribute('aria-label') || (e.labels?.[0]?.innerText) || (/^(submit|button)$/.test(e.type) && e.value) || e.innerText || e.placeholder || e.name || e.title);
  const klik = [...document.querySelectorAll('a,button,input,select,textarea,summary,label,canvas,[role],[onclick],[tabindex]')].filter(widac);
  let e = klik.find(x => nazwa(x) === c) ?? klik.find(x => c && nazwa(x).includes(c));
  if (!e) { try { e = document.querySelector(co); } catch {} }
  if (!e) e = [...document.querySelectorAll('body *')].filter(x => widac(x) && n(x.innerText).includes(c)).at(-1);
  if (e?.tagName === 'LABEL' && e.control && widac(e.control)) e = e.control;
  return e;
}`;
const LISTA = `(() => {
  const w = [...document.querySelectorAll('a,button,input,select,textarea,summary,canvas')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const co = e => ({ A: 'link', BUTTON: 'button', SELECT: 'list', TEXTAREA: 'field', SUMMARY: 'expandable', CANVAS: 'canvas' })[e.tagName] ?? (/^(submit|button)$/.test(e.type) ? 'button' : 'field ' + e.type);
  return w.slice(0, 60).map(e => co(e) + ': ' + (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.placeholder || e.value || e.name || e.id || '(no name)').replace(/\\s+/g, ' ').trim().slice(0, 70)).join('\\n');
})()`;

export class Przegladarka {
  constructor({ adres, obsluz }) {
    this.adres = adres; this.obsluz = obsluz; this.bledy = [];
  }
  przygotuj() {
    const { adres, obsluz } = this, s = session.fromPartition(`tester-${new URL(adres).host}`);
    obsluz(s);
    s.setPermissionRequestHandler((_w, _p, ok) => ok(false));
    s.on('will-download', e => { e.preventDefault(); this.bledy.push('The page tried to download a file.'); });
    return s;
  }

  async okno() {
    if (this.w && !this.w.isDestroyed()) return this.w;
    this.sesja ??= this.przygotuj();
    const w = this.w = new BrowserWindow({ show: false, width: 1280, height: 800, webPreferences: { session: this.sesja, offscreen: true, sandbox: true, contextIsolation: true, disableDialogs: true, backgroundThrottling: false } });
    w.webContents.setAudioMuted(true);
    w.webContents.setWindowOpenHandler(({ url }) => { this.bledy.push(`The page opens a new tab: ${url}`); return { action: 'deny' }; });
    w.webContents.on('will-navigate', e => { if (new URL(e.url).origin !== new URL(this.adres).origin) { e.preventDefault(); this.bledy.push(`A link leads outside the project: ${e.url}`); } });
    await w.loadURL('about:blank');     // puste okno nie odpowiada na polecenia, dopóki czegoś nie wczyta
    const d = w.webContents.debugger; d.attach('1.3');
    d.on('message', (_e, m, p) => {
      if (m === 'Runtime.exceptionThrown') this.bledy.push(`Error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.slice(0, 300));
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') this.bledy.push(`Console error: ${p.args.map(a => a.value ?? a.description ?? '').join(' ')}`.slice(0, 300));
      if (m === 'Log.entryAdded' && p.entry.level === 'error' && !/favicon/.test(p.entry.url ?? '')) this.bledy.push(`${p.entry.text} ${p.entry.url ?? ''}`.slice(0, 300));
    });
    for (const x of ['Runtime.enable', 'Log.enable', 'Page.enable']) await this.cdp(x);
    await this.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    return w;
  }
  async cdp(m, p) {
    let zegar; const limit = new Promise((_, nie) => { zegar = setTimeout(() => nie(new Error('The page has not responded for 15 seconds. It may have frozen.')), 15000); });
    try { return await Promise.race([this.w.webContents.debugger.sendCommand(m, p), limit]); } catch (e) { throw new Error(`${e.message} (${m})`); } finally { clearTimeout(zegar); }
  }
  async js(kod) { const r = await this.cdp('Runtime.evaluate', { expression: kod, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; }

  async otworz(szer, plik = 'index.html') {
    const w = await this.okno(), tel = szer < 600;
    this.szer = szer; this.wys = tel ? 844 : 800; this.bledy = [];
    w.setContentSize(szer, this.wys);
    await this.cdp('Emulation.setDeviceMetricsOverride', { width: szer, height: this.wys, deviceScaleFactor: 1, mobile: tel });
    await this.cdp('Emulation.setTouchEmulationEnabled', { enabled: tel });
    await Promise.race([w.loadURL(new URL(plik, this.adres).href), spij(15000)]);
    await spij(900);
  }
  async zrzut(cala = false) {
    let clip;
    if (cala) { const h = await this.js('document.documentElement.scrollHeight'); clip = { x: 0, y: 0, width: this.szer, height: Math.min(h, 5000), scale: this.szer > 600 ? .6 : .8 }; }
    const r = await this.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 72, captureBeyondViewport: cala, ...(clip && { clip }) });
    return r.data;
  }
  /** Zrzut góry projektu na szerokości komputera. Mały (skala .34) trafia do dymków agentów, duży do karty wyniku. */
  async miniatura(skala = .75, jakosc = 82) { await this.otworz(1280); const r = await this.cdp('Page.captureScreenshot', { format: 'jpeg', quality: jakosc, clip: { x: 0, y: 0, width: 1280, height: 800, scale: skala } }); return `data:image/jpeg;base64,${r.data}`; }

  async punkt(co) {
    const p = await this.js(`(async () => { const e = (${ZNAJDZ})(${JSON.stringify(co)}); if (!e) return null;
      e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 150));
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, g = document.elementFromPoint(x, y);
      return { x, y, tag: e.tagName, typ: e.type, wylaczony: !!e.disabled, zasloniety: !!g && g !== e && !e.contains(g) && !g.contains(e) && ![...(e.labels ?? [])].some(l => l.contains(g)) ? (g.id || g.className || g.tagName).toString().slice(0, 60) : null }; })()`);
    if (!p) throw new Error(`I can't see an element "${co}" on the screen.`);
    return p;
  }
  async klik({ x, y }, ms = 50) {
    if (this.szer < 600) { await this.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await spij(ms); await this.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) { if (type === 'mouseReleased') await spij(ms); await this.cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); }
  }
  async wpisz(co, t) {
    const p = await this.punkt(co);
    if (p.tag === 'SELECT') return this.js(`(() => { const e = (${ZNAJDZ})(${JSON.stringify(co)}), o = [...e.options].find(o => o.text.toLowerCase().includes(${JSON.stringify(t.toLowerCase())}) || o.value === ${JSON.stringify(t)}); if (!o) throw new Error('There is no such item on the list. Available: ' + [...e.options].map(o => o.text).join(', ')); e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Selected: ' + o.text; })()`);
    // Pola daty i godziny nie przyjmują zwykłego pisania, więc wartość wchodzi przez zdarzenia.
    if (/^(date|time|datetime-local|month|week|color|range)$/.test(p.typ)) return this.js(`(() => { const e = (${ZNAJDZ})(${JSON.stringify(co)}); e.value = ${JSON.stringify(t)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Field value: ' + (e.value || '(empty, wrong format)'); })()`);
    await this.js(`(() => { const e = (${ZNAJDZ})(${JSON.stringify(co)}); e.focus(); e.select?.(); })()`);
    if (t) await this.cdp('Input.insertText', { text: t }); else await this.klawisz('delete');
    return this.js(`'Field value: ' + (document.activeElement?.value ?? '(this is not a field)')`);
  }
  async klawisz(k, ms = 40) {
    const [key, code, vk, text] = k === 'delete' ? ['Delete', 'Delete', 46] : KLAWISZE[k], b = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await this.cdp('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...b, ...(text && { text }) });
    await spij(ms);
    await this.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...b });
  }
  /** Badanie czytelności i dostępności (axe-core) na tym, co teraz widać. */
  async czytelnosc() {
    badacz ??= `if (!window.axe) { ${zasob('axe.min.js')} }`;
    await this.js(`(() => { ${badacz} })()`);
    const w = await this.js(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => ({ co: v.help, waga: v.impact, ile: v.nodes.length, gdzie: v.nodes.slice(0, 4).map(n => { const e = document.querySelector(n.target[0]), k = n.any.find(a => a.data?.contrastRatio)?.data; return (e?.innerText || e?.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 40) + ' [' + n.target[0] + ']' + (k ? ' contrast ' + k.contrastRatio + ', needs ' + parseFloat(k.expectedContrastRatio) : ''); }) })))`);
    return w.length ? `Problems found:\n${w.map(v => `- ${v.co} (${v.waga}, places: ${v.ile})\n  ${v.gdzie.join('\n  ')}`).join('\n')}` : 'No readability problems found.';
  }
  zamknij() { if (this.w && !this.w.isDestroyed()) this.w.destroy(); }

  async raport(wstep, { zrzut = true, cala = false, lista = false } = {}) {
    const poziomo = await this.js('document.documentElement.scrollWidth') - this.szer;
    const t = [wstep, poziomo > 1 && `Note: the page is ${poziomo} px wider than the screen.`, this.bledy.length ? `Browser reports:\n${[...new Set(this.bledy)].slice(0, 8).join('\n')}` : 'The browser reports no errors.',
      lista && `Elements that can be used:\n${await this.js(LISTA)}`].filter(Boolean).join('\n\n');
    this.bledy = [];
    return { content: [{ type: 'text', text: t }, ...(zrzut ? [{ type: 'image', data: await this.zrzut(cala), mimeType: 'image/jpeg' }] : [])] };
  }

  narzedzia(w) {
    const bezpiecznie = fn => async a => { try { if (!w.otwarto && fn !== otworz) throw new Error('Open the project first.'); return await fn(a); } catch (e) { return { content: [{ type: 'text', text: String(e.message ?? e).slice(0, 400) }], isError: true }; } };
    const otworz = async ({ szerokosc, plik }) => { await this.otworz(szerokosc, plik); w.otwarto = true; return this.raport(`Opened ${plik ?? 'index.html'} at ${szerokosc} px wide. The screenshot shows the whole page.`, { cala: true, lista: true }); };
    const el = z.string().describe('Visible text, field label or CSS selector');
    return [
      tool('otworz', 'Open the project afresh in the browser. Returns a screenshot of the whole page, a list of buttons and fields, and errors.', { szerokosc: z.number().int().min(320).max(1600).describe('1280 is a computer, 390 is a phone'), plik: z.string().regex(/^[\w./-]+\.html$/).optional() }, bezpiecznie(otworz)),
      tool('kliknij', 'Click an element like a user. Returns a screenshot after the click.', { element: el, punkt: z.object({ x: z.number(), y: z.number() }).optional().describe('Exact place on the screen, when you click in a canvas game'), trzymaj: z.number().int().min(50).max(4000).optional().describe('How many milliseconds to hold the finger or mouse button, for example to control a game by touch') }, bezpiecznie(async ({ element, punkt, trzymaj }) => {
        const p = punkt ?? await this.punkt(element); await this.klik(p, trzymaj); await spij(trzymaj ? 150 : 700);
        return this.raport([trzymaj ? `Held "${element}" for ${trzymaj} ms.` : `Clicked "${element}".`, p.wylaczony && 'This element is disabled.', p.zasloniety && `Note: another element (${p.zasloniety}) lies in this place, so the click may have hit it.`].filter(Boolean).join(' '));
      })),
      tool('wpisz', 'Type text into a field or pick an item from a list. Replaces what was in the field.', { element: el, tekst: z.string().describe('Date as YYYY-MM-DD, time as HH:MM') }, bezpiecznie(async ({ element, tekst }) => this.raport(await this.wpisz(element, tekst), { zrzut: false }))),
      tool('klawisz', 'Press keys in order, for example to play a game. The game keeps running while you think, so plan the whole series at once. Returns a screenshot after the series.', { kroki: z.array(z.object({ klawisz: z.enum([...Object.keys(KLAWISZE), 'wait']), ms: z.number().int().min(20).max(4000).default(80).describe('How long to hold') })).min(1).max(30) }, bezpiecznie(async ({ kroki }) => {
        for (const k of kroki) { if (k.klawisz === 'wait') await spij(k.ms); else await this.klawisz(k.klawisz, k.ms); await spij(30); }
        return this.raport('Keys pressed.');
      })),
      tool('czytelnosc', 'Examine the screen that is visible now: text contrast, labels of fields and buttons, page language. It cannot see text drawn on a canvas.', {}, bezpiecznie(async () => this.raport(await this.czytelnosc(), { zrzut: false }))),
      tool('zrzut', 'Look at the current screen, optionally after scrolling.', { przewin: z.number().int().optional().describe('How many pixels to scroll down (negative: up)') }, bezpiecznie(async ({ przewin }) => { if (przewin) { await this.js(`scrollBy({ top: ${przewin}, behavior: 'instant' })`); await spij(400); } return this.raport('Current screen.'); })),
    ];
  }
}
