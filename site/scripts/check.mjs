// Checks the built pages in a real browser. Serve them first with `npm run preview`, then run with Electron from outside this folder:
//   "$ELECTRON" scripts/check.mjs --url=http://localhost:4173
// Prints a table and ends with an error code when anything fails.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { COPY } from '../src/copy.js';
import { RELEASES } from '../src/download.js';

const base = (process.argv.find(a => a.startsWith('--url='))?.slice(6) ?? 'http://localhost:4173').replace(/\/+$/, '');
const axe = fs.readFileSync(path.join(import.meta.dirname, '../../src/assets/axe.min.js'), 'utf8');
const PAGES = { en: '/', pl: '/pl/' };
/** The last two are low laptop screens. */
const SIZES = [[320, 700], [375, 812], [768, 1024], [1440, 900], [1920, 1080], [1366, 768], [1280, 720]];
const AT_ONCE = 4;
const SECTIONS = ['relay', 'films', 'team', 'privacy', 'install', 'faq', 'finale'];

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'site-check-'));
app.setPath('userData', profile);
app.on('quit', () => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* still locked, the system cleans its temporary folder */ } });

const open = async (url, [width, height], { noJs = false } = {}) => {
  const win = new BrowserWindow({ show: false, width, height, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const page = win.webContents, send = (method, params) => page.debugger.sendCommand(method, params), errors = [];
  page.on('console-message', e => { if (e.level === 'error') errors.push(e.message); });
  // The emulation commands wait forever in a window without a document.
  await win.loadURL('about:blank');
  page.debugger.attach('1.3');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setScrollbarsHidden', { hidden: true });
  if (noJs) await send('Emulation.setScriptExecutionDisabled', { value: true });
  await win.loadURL(base + url);
  // The window fades from the finished picture to its first step. Half-faded text would count as weak contrast.
  await sleep(1300);
  const run = async expression => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return { run, errors, close: () => win.destroy() };
};

/** What one page looks like from inside. */
const FACTS = `(() => {
  const button = document.querySelector('.hero-buttons a').getBoundingClientRect();
  const ids = new Set([...document.querySelectorAll('[id]')].map(e => e.id));
  return {
    sideways: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
    lang: document.documentElement.lang,
    downloads: [...document.querySelectorAll('.hero-buttons a:first-child, .films-button a, .finale-button a')].map(a => a.href),
    buttonBottom: Math.round(button.bottom), height: innerHeight,
    films: document.querySelectorAll('video').length,
    deadLinks: [...document.querySelectorAll('a[href^="#"]')].map(a => a.hash.slice(1)).filter(id => !ids.has(id)),
  };
})()`;
const AXE = `axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(v => v.id + ' × ' + v.nodes.length + ' (' + v.nodes[0].target + ')'))`;

const normal = async (lang, size) => {
  const page = await open(PAGES[lang], size), facts = await page.run(FACTS), problems = [];
  const expect = (ok, text) => { if (!ok) problems.push(text); };
  expect(facts.sideways <= 0, `${facts.sideways} px too wide`);
  expect(facts.h1 === 1, `${facts.h1} h1`);
  expect(facts.lang === lang, `lang=${facts.lang}`);
  expect(facts.downloads.length === 3 && facts.downloads.every(href => href === RELEASES), `download links: ${facts.downloads}`);
  expect(facts.buttonBottom < facts.height, `the download button ends at ${facts.buttonBottom} of ${facts.height} px`);
  expect(facts.films === 0, 'a film loads before its turn');
  expect(!facts.deadLinks.length, `links to nowhere: ${facts.deadLinks}`);
  await page.run(`${axe};0`);
  problems.push(...await page.run(AXE), ...page.errors);
  page.close();
  return problems;
};
const bigText = async lang => {
  const page = await open(PAGES[lang], [375, 812]);
  const sideways = await page.run(`document.documentElement.style.fontSize='200%',new Promise(r=>setTimeout(()=>r(document.documentElement.scrollWidth-innerWidth),300))`);
  page.close();
  return sideways > 0 ? [`${sideways} px too wide`] : [];
};
const noScript = async lang => {
  const page = await open(PAGES[lang], [1440, 900], { noJs: true });
  const seen = await page.run(`[...document.querySelectorAll('h1,h2')].filter(h => h.offsetHeight > 0 && getComputedStyle(h).visibility === 'visible').map(h => h.textContent)`);
  const href = await page.run(`document.querySelector('.hero-buttons a').href`);
  page.close();
  const missing = [COPY[lang].hero.title, ...SECTIONS.map(key => COPY[lang][key].title)].filter(title => !seen.some(s => s.replaceAll('\u00a0', ' ') === title.replaceAll('\u00a0', ' ')));
  return [...missing.map(title => `no heading “${title}”`), ...(href === RELEASES ? [] : [`download link: ${href}`])];
};

const main = async () => {
  const jobs = Object.keys(PAGES).flatMap(lang => [
    ...SIZES.map(size => ({ page: PAGES[lang], check: size.join(' × '), run: () => normal(lang, size) })),
    { page: PAGES[lang], check: '375 px, text 200%', run: () => bigText(lang) },
    { page: PAGES[lang], check: 'without JavaScript', run: () => noScript(lang) },
  ]);
  const results = [], waiting = [...jobs.entries()];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let next; (next = waiting.shift());) {
      const [i, { page, check, run }] = next;
      const problems = await run().catch(error => [error.message]);
      results[i] = { page, check, result: problems.length ? problems.join('; ') : 'ok' };
    }
  }));
  console.table(results);
  const failed = results.filter(r => r.result !== 'ok').length;
  console.log(failed ? `${failed} of ${results.length} checks failed.` : `All ${results.length} checks passed.`);
  return failed ? 1 : 0;
};
setTimeout(() => { console.error('Not finished after 90 seconds.'); app.exit(1); }, 90000);
// Windows close between the checks, and the app must outlive them.
app.on('window-all-closed', () => {});
app.whenReady().then(main).then(code => app.exit(code), error => { console.error(error); app.exit(1); });
