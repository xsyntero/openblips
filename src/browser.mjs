// The Tester's browser: a hidden window in which the agent really opens the project, clicks and types.
import { BrowserWindow, session } from 'electron';
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const asset = n => fs.readFileSync(path.join(import.meta.dirname, 'assets', n), 'utf8');
let researcher;
const KEYS = {
  left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39], up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40],
  space: [' ', 'Space', 32, ' '], enter: ['Enter', 'Enter', 13, '\r'], escape: ['Escape', 'Escape', 27], tab: ['Tab', 'Tab', 9],
  w: ['w', 'KeyW', 87, 'w'], a: ['a', 'KeyA', 65, 'a'], s: ['s', 'KeyS', 83, 's'], d: ['d', 'KeyD', 68, 'd'], p: ['p', 'KeyP', 80, 'p'], r: ['r', 'KeyR', 82, 'r'],
};

// Runs inside the page: finds an element by visible text, label or CSS selector.
const FIND = `(what) => {
  const n = s => (s ?? '').replace(/\\s+/g, ' ').trim().toLowerCase(), c = n(what);
  const visible = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const name = e => n(e.getAttribute('aria-label') || (e.labels?.[0]?.innerText) || (/^(submit|button)$/.test(e.type) && e.value) || e.innerText || e.placeholder || e.name || e.title);
  const click = [...document.querySelectorAll('a,button,input,select,textarea,summary,label,canvas,[role],[onclick],[tabindex]')].filter(visible);
  let e = click.find(x => name(x) === c) ?? click.find(x => c && name(x).includes(c));
  if (!e) { try { e = document.querySelector(what); } catch {} }
  if (!e) e = [...document.querySelectorAll('body *')].filter(x => visible(x) && n(x.innerText).includes(c)).at(-1);
  if (e?.tagName === 'LABEL' && e.control && visible(e.control)) e = e.control;
  return e;
}`;
const LIST = `(() => {
  const w = [...document.querySelectorAll('a,button,input,select,textarea,summary,canvas')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const what = e => ({ A: 'link', BUTTON: 'button', SELECT: 'list', TEXTAREA: 'field', SUMMARY: 'expandable', CANVAS: 'canvas' })[e.tagName] ?? (/^(submit|button)$/.test(e.type) ? 'button' : 'field ' + e.type);
  return w.slice(0, 60).map(e => what(e) + ': ' + (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.placeholder || e.value || e.name || e.id || '(no name)').replace(/\\s+/g, ' ').trim().slice(0, 70)).join('\\n');
})()`;

export class Browser {
  constructor({ address, serve }) {
    this.address = address; this.serve = serve; this.errors = [];
  }
  prepare() {
    const { address, serve } = this, s = session.fromPartition(`tester-${new URL(address).host}`);
    serve(s);
    s.setPermissionRequestHandler((_w, _p, ok) => ok(false));
    s.on('will-download', e => { e.preventDefault(); this.errors.push('The page tried to download a file.'); });
    return s;
  }

  async window() {
    if (this.w && !this.w.isDestroyed()) return this.w;
    this.session ??= this.prepare();
    const w = this.w = new BrowserWindow({ show: false, width: 1280, height: 800, webPreferences: { session: this.session, offscreen: true, sandbox: true, contextIsolation: true, disableDialogs: true, backgroundThrottling: false } });
    w.webContents.setAudioMuted(true);
    w.webContents.setWindowOpenHandler(({ url }) => { this.errors.push(`The page opens a new tab: ${url}`); return { action: 'deny' }; });
    w.webContents.on('will-navigate', e => { if (new URL(e.url).origin !== new URL(this.address).origin) { e.preventDefault(); this.errors.push(`A link leads outside the project: ${e.url}`); } });
    await w.loadURL('about:blank');     // an empty window does not answer commands until it has loaded something
    const d = w.webContents.debugger; d.attach('1.3');
    d.on('message', (_e, m, p) => {
      if (m === 'Runtime.exceptionThrown') this.errors.push(`Error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.slice(0, 300));
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') this.errors.push(`Console error: ${p.args.map(a => a.value ?? a.description ?? '').join(' ')}`.slice(0, 300));
      if (m === 'Log.entryAdded' && p.entry.level === 'error' && !/favicon/.test(p.entry.url ?? '')) this.errors.push(`${p.entry.text} ${p.entry.url ?? ''}`.slice(0, 300));
    });
    for (const x of ['Runtime.enable', 'Log.enable', 'Page.enable']) await this.cdp(x);
    await this.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    return w;
  }
  async cdp(m, p) {
    let clock; const limit = new Promise((_, no) => { clock = setTimeout(() => no(new Error('The page has not responded for 15 seconds. It may have frozen.')), 15000); });
    try { return await Promise.race([this.w.webContents.debugger.sendCommand(m, p), limit]); } catch (e) { throw new Error(`${e.message} (${m})`); } finally { clearTimeout(clock); }
  }
  async js(code) { const r = await this.cdp('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; }

  async open(width, file = 'index.html') {
    const w = await this.window(), phone = width < 600;
    this.width = width; this.height = phone ? 844 : 800; this.errors = [];
    w.setContentSize(width, this.height);
    await this.cdp('Emulation.setDeviceMetricsOverride', { width: width, height: this.height, deviceScaleFactor: 1, mobile: phone });
    await this.cdp('Emulation.setTouchEmulationEnabled', { enabled: phone });
    await Promise.race([w.loadURL(new URL(file, this.address).href), sleep(15000)]);
    await sleep(900);
  }
  async screenshot(wholePage = false) {
    let clip;
    if (wholePage) { const h = await this.js('document.documentElement.scrollHeight'); clip = { x: 0, y: 0, width: this.width, height: Math.min(h, 5000), scale: this.width > 600 ? .6 : .8 }; }
    const r = await this.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 72, captureBeyondViewport: wholePage, ...(clip && { clip }) });
    return r.data;
  }
  /** A screenshot of the top of the project at desktop width. The small one (scale .34) goes to agents' bubbles, the big one to the result card. */
  async thumbnail(scale = .75, quality = 82) { await this.open(1280); const r = await this.cdp('Page.captureScreenshot', { format: 'jpeg', quality: quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: scale } }); return `data:image/jpeg;base64,${r.data}`; }

  async point(what) {
    const p = await this.js(`(async () => { const e = (${FIND})(${JSON.stringify(what)}); if (!e) return null;
      e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 150));
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, g = document.elementFromPoint(x, y);
      return { x, y, tag: e.tagName, type: e.type, disabled: !!e.disabled, hiddenBehind: !!g && g !== e && !e.contains(g) && !g.contains(e) && ![...(e.labels ?? [])].some(l => l.contains(g)) ? (g.id || g.className || g.tagName).toString().slice(0, 60) : null }; })()`);
    if (!p) throw new Error(`I can't see an element "${what}" on the screen.`);
    return p;
  }
  async click({ x, y }, ms = 50) {
    if (this.width < 600) { await this.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await this.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) { if (type === 'mouseReleased') await sleep(ms); await this.cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); }
  }
  async type_text(what, t) {
    const p = await this.point(what);
    if (p.tag === 'SELECT') return this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}), o = [...e.options].find(o => o.text.toLowerCase().includes(${JSON.stringify(t.toLowerCase())}) || o.value === ${JSON.stringify(t)}); if (!o) throw new Error('There is no such item on the list. Available: ' + [...e.options].map(o => o.text).join(', ')); e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Selected: ' + o.text; })()`);
    // Date and time fields do not accept normal typing, so the value goes in through events.
    if (/^(date|time|datetime-local|month|week|color|range)$/.test(p.type)) return this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}); e.value = ${JSON.stringify(t)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Field value: ' + (e.value || '(empty, wrong format)'); })()`);
    await this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}); e.focus(); e.select?.(); })()`);
    if (t) await this.cdp('Input.insertText', { text: t }); else await this.press('delete');
    return this.js(`'Field value: ' + (document.activeElement?.value ?? '(this is not a field)')`);
  }
  async press(k, ms = 40) {
    const [key, code, vk, text] = k === 'delete' ? ['Delete', 'Delete', 46] : KEYS[k], b = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await this.cdp('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...b, ...(text && { text }) });
    await sleep(ms);
    await this.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...b });
  }
  /** A readability and accessibility check (axe-core) of what is visible now. */
  async readability() {
    researcher ??= `if (!window.axe) { ${asset('axe.min.js')} }`;
    await this.js(`(() => { ${researcher} })()`);
    const w = await this.js(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => ({ what: v.help, impact: v.impact, count: v.nodes.length, where: v.nodes.slice(0, 4).map(n => { const e = document.querySelector(n.target[0]), k = n.any.find(a => a.data?.contrastRatio)?.data; return (e?.innerText || e?.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 40) + ' [' + n.target[0] + ']' + (k ? ' contrast ' + k.contrastRatio + ', needs ' + parseFloat(k.expectedContrastRatio) : ''); }) })))`);
    return w.length ? `Problems found:\n${w.map(v => `- ${v.what} (${v.impact}, places: ${v.count})\n  ${v.where.join('\n  ')}`).join('\n')}` : 'No readability problems found.';
  }
  close() { if (this.w && !this.w.isDestroyed()) this.w.destroy(); }

  async report(intro, { screenshot = true, wholePage = false, list = false } = {}) {
    const horizontal = await this.js('document.documentElement.scrollWidth') - this.width;
    const t = [intro, horizontal > 1 && `Note: the page is ${horizontal} px wider than the screen.`, this.errors.length ? `Browser reports:\n${[...new Set(this.errors)].slice(0, 8).join('\n')}` : 'The browser reports no errors.',
      list && `Elements that can be used:\n${await this.js(LIST)}`].filter(Boolean).join('\n\n');
    this.errors = [];
    return { content: [{ type: 'text', text: t }, ...(screenshot ? [{ type: 'image', data: await this.screenshot(wholePage), mimeType: 'image/jpeg' }] : [])] };
  }

  tools(w) {
    const safely = fn => async a => { try { if (!w.openedPage && fn !== open) throw new Error('Open the project first.'); return await fn(a); } catch (e) { return { content: [{ type: 'text', text: String(e.message ?? e).slice(0, 400) }], isError: true }; } };
    const open = async ({ width, file }) => { await this.open(width, file); w.openedPage = true; return this.report(`Opened ${file ?? 'index.html'} at ${width} px wide. The screenshot shows the whole page.`, { wholePage: true, list: true }); };
    const el = z.string().describe('Visible text, field label or CSS selector');
    return [
      tool('open', 'Open the project afresh in the browser. Returns a screenshot of the whole page, a list of buttons and fields, and errors.', { width: z.number().int().min(320).max(1600).describe('1280 is a computer, 390 is a phone'), file: z.string().regex(/^[\w./-]+\.html$/).optional() }, safely(open)),
      tool('click_element', 'Click an element like a user. Returns a screenshot after the click.', { element: el, point: z.object({ x: z.number(), y: z.number() }).optional().describe('Exact place on the screen, when you click in a canvas game'), hold: z.number().int().min(50).max(4000).optional().describe('How many milliseconds to hold the finger or mouse button, for example to control a game by touch') }, safely(async ({ element, point, hold }) => {
        const p = point ?? await this.point(element); await this.click(p, hold); await sleep(hold ? 150 : 700);
        return this.report([hold ? `Held "${element}" for ${hold} ms.` : `Clicked "${element}".`, p.disabled && 'This element is disabled.', p.hiddenBehind && `Note: another element (${p.hiddenBehind}) lies in this place, so the click may have hit it.`].filter(Boolean).join(' '));
      })),
      tool('type_text', 'Type text into a field or pick an item from a list. Replaces what was in the field.', { element: el, text: z.string().describe('Date as YYYY-MM-DD, time as HH:MM') }, safely(async ({ element, text }) => this.report(await this.type_text(element, text), { screenshot: false }))),
      tool('press', 'Press keys in order, for example to play a game. The game keeps running while you think, so plan the whole series at once. Returns a screenshot after the series.', { steps: z.array(z.object({ press: z.enum([...Object.keys(KEYS), 'wait']), ms: z.number().int().min(20).max(4000).default(80).describe('How long to hold') })).min(1).max(30) }, safely(async ({ steps }) => {
        for (const k of steps) { if (k.press === 'wait') await sleep(k.ms); else await this.press(k.press, k.ms); await sleep(30); }
        return this.report('Keys pressed.');
      })),
      tool('readability', 'Examine the screen that is visible now: text contrast, labels of fields and buttons, page language. It cannot see text drawn on a canvas.', {}, safely(async () => this.report(await this.readability(), { screenshot: false }))),
      tool('screenshot', 'Look at the current screen, optionally after scrolling.', { scrollToEnd: z.number().int().optional().describe('How many pixels to scroll down (negative: up)') }, safely(async ({ scrollToEnd }) => { if (scrollToEnd) { await this.js(`scrollBy({ top: ${scrollToEnd}, behavior: 'instant' })`); await sleep(400); } return this.report('Current screen.'); })),
    ];
  }
}
