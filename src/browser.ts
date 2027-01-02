// The Tester's browser: a hidden window in which the agent really opens the project, clicks and types.
import { BrowserWindow, session, type Session } from 'electron';
import { tool } from '@anthropic-ai/claude-agent-sdk';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const asset = (n: string) => fs.readFileSync(path.join(import.meta.dirname, 'assets', n), 'utf8');
let researcher: string | undefined;
/** Name → [key, code, number in Windows, the text it types]. */
const KEYS: Record<string, [key: string, code: string, vk: number, text?: string]> = {
  left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39], up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40],
  space: [' ', 'Space', 32, ' '], enter: ['Enter', 'Enter', 13, '\r'], escape: ['Escape', 'Escape', 27], tab: ['Tab', 'Tab', 9],
  w: ['w', 'KeyW', 87, 'w'], a: ['a', 'KeyA', 65, 'a'], s: ['s', 'KeyS', 83, 's'], d: ['d', 'KeyD', 68, 'd'], p: ['p', 'KeyP', 80, 'p'], r: ['r', 'KeyR', 82, 'r'],
};

// Runs inside the page: all elements that match, also inside open shadow roots, where the ready-made elements from the "effect" tool live.
const DEEP = `((s, from = document) => { const all = r => [...r.querySelectorAll('*')].flatMap(e => [...(e.matches(s) ? [e] : []), ...(e.shadowRoot ? all(e.shadowRoot) : [])]); return all(from); })`;
// Runs inside the page: finds an element by visible text, label or CSS selector.
const FIND = `(what) => {
  const n = s => (s ?? '').replace(/\\s+/g, ' ').trim().toLowerCase(), c = n(what);
  const visible = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const name = e => n(e.getAttribute('aria-label') || (e.labels?.[0]?.innerText) || (/^(submit|button)$/.test(e.type) && e.value) || e.innerText || e.placeholder || e.name || e.title);
  const click = ${DEEP}('a,button,input,select,textarea,summary,label,canvas,[role],[onclick],[tabindex]').filter(visible);
  const part = click.filter(x => c && name(x).includes(c));     // of a group and a button inside it, the button
  let e = click.find(x => name(x) === c) ?? part.find(x => !part.some(y => y !== x && x.contains(y)));
  if (!e) { try { e = document.querySelector(what) ?? ${DEEP}(what)[0]; } catch {} }
  if (!e) e = ${DEEP}('*', document.body).filter(x => visible(x) && n(x.innerText).includes(c)).at(-1);
  if (e?.tagName === 'LABEL' && e.control && visible(e.control)) e = e.control;
  return e;
}`;
const LIST = `(() => {
  const w = ${DEEP}('a,button,input,select,textarea,summary,canvas').filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const what = e => ({ A: 'link', BUTTON: 'button', SELECT: 'list', TEXTAREA: 'field', SUMMARY: 'expandable', CANVAS: 'canvas' })[e.tagName] ?? (/^(submit|button)$/.test(e.type) ? 'button' : 'field ' + e.type);
  return w.slice(0, 60).map(e => what(e) + ': ' + (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.placeholder || e.value || e.name || e.id || '(no name)').replace(/\\s+/g, ' ').trim().slice(0, 70)).join('\\n');
})()`;

// Before a picture of the whole page. What appears or is drawn only in view gets its chance, and every WebGL canvas gets a copy of its drawing as a background, because the browser leaves canvases out of sight blank.
const KEEP_DRAWINGS = `{ const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, options) { const gl = /webgl/.test(type), c = get.call(this, type, gl ? { ...options, preserveDrawingBuffer: true } : options); if (gl && c) this.testerWebgl = true; return c; }; }`;
const SCROLL_THROUGH = `(async () => {
  const was = scrollY, end = Math.min(document.documentElement.scrollHeight, 5000), wait = ms => new Promise(r => setTimeout(r, ms));
  for (let y = 0; y < end; y += innerHeight * .8) { scrollTo({ top: y, behavior: 'instant' }); await wait(90); }
  scrollTo({ top: was, behavior: 'instant' }); await wait(60); window.testerPictures = [];
  for (const c of ${DEEP}('canvas').slice(0, 12)) { try { if (!c.testerWebgl || c.style.backgroundImage) continue; const i = new Image(); i.src = c.toDataURL('image/webp', .8); await i.decode(); c.style.backgroundSize = '100% 100%'; c.style.backgroundImage = 'url(' + i.src + ')'; testerPictures.push(c); } catch {} }
})()`;

/** What an agent did in the browser during its turn. */
export interface Opened { openedPage?: boolean | undefined }
interface Point { x: number; y: number }
interface Found extends Point { tag: string; type: string; disabled: boolean; hiddenBehind: string | null }
/** What Chrome reports through its debugger, as far as it is read here. */
interface Thrown { exception?: { description?: string }; text: string }
interface Report { exceptionDetails: Thrown; type: string; args: { value?: unknown; description?: string }[]; entry: { level: string; text: string; url?: string } }

export class Browser {
  declare address: string; declare serve: (s: Session) => void; declare errors: string[]; declare w: BrowserWindow | undefined; declare session: Session | undefined; declare width: number; declare height: number;
  constructor({ address, serve }: { address: string; serve: (s: Session) => void }) {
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
    d.on('message', (_e, m, p: Report) => {
      if (m === 'Runtime.exceptionThrown') this.errors.push(`Error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.slice(0, 300));
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') this.errors.push(`Console error: ${p.args.map(a => a.value ?? a.description ?? '').join(' ')}`.slice(0, 300));
      if (m === 'Log.entryAdded' && p.entry.level === 'error' && !/favicon/.test(p.entry.url ?? '')) this.errors.push(`${p.entry.text} ${p.entry.url ?? ''}`.slice(0, 300));
    });
    for (const x of ['Runtime.enable', 'Log.enable', 'Page.enable']) await this.cdp(x);
    await this.cdp('Page.addScriptToEvaluateOnNewDocument', { source: KEEP_DRAWINGS });
    await this.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    return w;
  }
  /** A command of Chrome's debugger. `R` is what this command answers. */
  async cdp<R = unknown>(m: string, p?: object): Promise<R> {
    let clock: NodeJS.Timeout | undefined; const limit = new Promise((_, no) => { clock = setTimeout(() => no(new Error('The page has not responded for 15 seconds. It may have frozen.')), 15000); });
    try { return await Promise.race([this.w!.webContents.debugger.sendCommand(m, p), limit]) as R; } catch (e) { throw new Error(`${(e as Error).message} (${m})`); } finally { clearTimeout(clock); }
  }
  /** Runs code in the page. `R` is what that code returns. */
  async js<R = unknown>(code: string): Promise<R> { const r = await this.cdp<{ exceptionDetails?: Thrown; result: { value: R } }>('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; }

  async open(width: number, file = 'index.html') {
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
    if (wholePage) { await this.js(SCROLL_THROUGH); const h = await this.js<number>('document.documentElement.scrollHeight'); clip = { x: 0, y: 0, width: this.width, height: Math.min(h, 5000), scale: this.width > 600 ? .6 : .8 }; }
    const r = await this.cdp<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: 72, captureBeyondViewport: wholePage, ...(clip && { clip }) });
    if (wholePage) await this.js(`for (const c of window.testerPictures ?? []) c.style.backgroundImage = ''; 1`);
    return r.data;
  }
  /** A screenshot of the top of the project at desktop width. The small one (scale .34) goes to agents' bubbles, the big one to the result card. */
  async thumbnail(scale = .75, quality = 82) { await this.open(1280); const r = await this.cdp<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: scale } }); return `data:image/jpeg;base64,${r.data}`; }

  async point(what: string) {
    const p = await this.js<Found | null>(`(async () => { const e = (${FIND})(${JSON.stringify(what)}); if (!e) return null;
      e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 150));
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; let g = document.elementFromPoint(x, y); while (g?.shadowRoot) { const d = g.shadowRoot.elementFromPoint(x, y); if (!d || d === g) break; g = d; }
      return { x, y, tag: e.tagName, type: e.type, disabled: !!e.disabled, hiddenBehind: !!g && g !== e && !e.contains(g) && !g.contains(e) && ![...(e.labels ?? [])].some(l => l.contains(g)) ? (g.id || g.className || g.tagName).toString().slice(0, 60) : null }; })()`);
    if (!p) throw new Error(`I can't see an element "${what}" on the screen.`);
    return p;
  }
  async click({ x, y }: Point, ms = 50) {
    if (this.width < 600) { await this.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await this.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) { if (type === 'mouseReleased') await sleep(ms); await this.cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); }
  }
  async type_text(what: string, t: string): Promise<string> {
    const p = await this.point(what);
    if (p.tag === 'SELECT') return this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}), o = [...e.options].find(o => o.text.toLowerCase().includes(${JSON.stringify(t.toLowerCase())}) || o.value === ${JSON.stringify(t)}); if (!o) throw new Error('There is no such item on the list. Available: ' + [...e.options].map(o => o.text).join(', ')); e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Selected: ' + o.text; })()`);
    // Date and time fields do not accept normal typing, so the value goes in through events. The browser's own setter, because React watches the element's.
    if (/^(date|time|datetime-local|month|week|color|range)$/.test(p.type)) return this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(t)}); e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return 'Field value: ' + (e.value || '(empty, wrong format)'); })()`);
    await this.js(`(() => { const e = (${FIND})(${JSON.stringify(what)}); e.focus(); e.select?.(); })()`);
    if (t) await this.cdp('Input.insertText', { text: t }); else await this.press('delete');
    return this.js(`'Field value: ' + ((() => { let e = document.activeElement; while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; return e?.value; })() ?? '(this is not a field)')`);
  }
  async press(k: string, ms = 40) {
    const [key, code, vk, text] = k === 'delete' ? ['Delete', 'Delete', 46] : KEYS[k]!, b = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await this.cdp('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...b, ...(text && { text }) });
    await sleep(ms);
    await this.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...b });
  }
  /** A readability and accessibility check (axe-core) of what is visible now. */
  async readability() {
    researcher ??= `if (!window.axe) { ${asset('axe.min.js')} }`;
    await this.js(`(() => { ${researcher} })()`);
    const w = await this.js<{ what: string; impact: string; count: number; where: string[] }[]>(`axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then(r => r.violations.map(v => ({ what: v.help, impact: v.impact, count: v.nodes.length, where: v.nodes.slice(0, 4).map(n => { const way = [n.target[0]].flat(), e = way.reduce((r, s) => (r?.shadowRoot ?? r)?.querySelector(s), document), k = n.any.find(a => a.data?.contrastRatio)?.data; return (e?.innerText || e?.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 40) + ' [' + way.join(' ') + ']' + (k ? ' contrast ' + k.contrastRatio + ', needs ' + parseFloat(k.expectedContrastRatio) : ''); }) })))`);
    return w.length ? `Problems found:\n${w.map(v => `- ${v.what} (${v.impact}, places: ${v.count})\n  ${v.where.join('\n  ')}`).join('\n')}` : 'No readability problems found.';
  }
  close() { if (this.w && !this.w.isDestroyed()) this.w.destroy(); }

  async report(intro: string, { screenshot = true, wholePage = false, list = false } = {}): Promise<CallToolResult> {
    const horizontal = await this.js<number>('document.documentElement.scrollWidth') - this.width;
    const t = [intro, horizontal > 1 && `Note: the page is ${horizontal} px wider than the screen.`, this.errors.length ? `Browser reports:\n${[...new Set(this.errors)].slice(0, 8).join('\n')}` : 'The browser reports no errors.',
      list && `Elements that can be used:\n${await this.js(LIST)}`].filter(Boolean).join('\n\n');
    this.errors = [];
    return { content: [{ type: 'text', text: t }, ...(screenshot ? [{ type: 'image' as const, data: await this.screenshot(wholePage), mimeType: 'image/jpeg' }] : [])] };
  }

  tools(w: Opened) {
    const safely = <A>(fn: (a: A) => Promise<CallToolResult>) => async (a: A): Promise<CallToolResult> => { try { if (!w.openedPage && fn !== open) throw new Error('Open the project first.'); return await fn(a); } catch (e) { return { content: [{ type: 'text', text: String((e as Error).message ?? e).slice(0, 400) }], isError: true }; } };
    const open = async ({ width, file }: { width: number; file?: string | undefined }) => { await this.open(width, file); w.openedPage = true; return this.report(`Opened ${file ?? 'index.html'} at ${width} px wide. The screenshot shows the whole page.`, { wholePage: true, list: true }); };
    const el = z.string().describe('Visible text, field label or CSS selector');
    return [
      tool('open', 'Open the project afresh in the browser. Returns a screenshot of the whole page, a list of buttons and fields, and errors.', { width: z.number().int().min(320).max(1600).describe('1280 is a computer, 390 is a phone'), file: z.string().regex(/^[\w./-]+\.html$/).optional() }, safely(open)),
      tool('click_element', 'Click an element like a user. Returns a screenshot after the click.', { element: el, point: z.object({ x: z.number(), y: z.number() }).optional().describe('Exact place on the screen, when you click in a canvas game'), hold: z.number().int().min(50).max(4000).optional().describe('How many milliseconds to hold the finger or mouse button, for example to control a game by touch') }, safely(async ({ element, point, hold }) => {
        const p: Point & Partial<Found> = point ?? await this.point(element); await this.click(p, hold); await sleep(hold ? 150 : 700);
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
