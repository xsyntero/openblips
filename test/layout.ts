// The look "Islands with a relay" in the window, without Claude: dimensions, hooks and tight sizes. Data: node test/project-list-data.ts <root>
// The whole thing in sequence takes about 3.5 minutes. Faster in five parts, four windows at most at a time, each on its own root (one part: the option --part=1 to 5):
//   for c in 1 2 3 4 5; do [ $c = 5 ] && wait -n; (K="$(cygpath -m "$(mktemp -d)")"; node test/project-list-data.ts "$K"; timeout 90 node_modules/electron/dist/electron.exe test/driver.ts --root="$K" --part=$c --hidden layout "$K/screenshots" > "$K/result.txt" 2>&1; echo "part $c: $(grep -E '^END' "$K/result.txt") $K") & done; wait
// A new block: a function that starts and ends in the initial state (team conversation, collapsed panel, 1360 × 860, dark theme), added to PARTS at the bottom of the file.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { ipcMain, nativeTheme, type KeyboardInputEvent, type MouseInputEvent, type TitleBarOverlayOptions } from 'electron';
import type { Driver } from './driver.ts'; import type { AgentKey } from '../src/shared/agents.ts'; import type { ActivityCode, AgentState, Entry, Phase, ProjectState } from '../src/shared/conversation.ts'; import type { WindowApi, WindowEvents } from '../src/shared/ipc.ts';
export default async ({ w, js, screenshot, sleep, click, waitFor, menu }: Driver) => {
  if (process.argv.includes('--visible')) { w.setAlwaysOnTop(true); w.moveTop(); await sleep(8000); return; }     // the window alone, for a picture of the Windows button bar. Without the electron option --disable-features=CalculateNativeWinOcclusion the picture is empty
  nativeTheme.themeSource = 'dark'; w.setContentSize(1360, 860); await sleep(400);
  const id = await js<string>(`document.querySelector('.project-row[aria-current]').dataset.id`), s = <K extends keyof WindowEvents>(type: K, d: Partial<WindowEvents[K]>) => w.webContents.send('event', type, d, id), t = Date.now();
  const rectOf = (sel: string) => js<[left: number, top: number, right: number, bottom: number]>(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); })()`);
  // The role badge deliberately sticks out 8 points beyond the face, so it disappears while measuring. The rest counts without exceptions.
  const overflowText = () => js<string[]>(`(() => { const zn = [...document.querySelectorAll('#window [class^="ag-"] > .absolute.-right-2, .tongue')]; zn.forEach(e => { e.style.display = 'none'; }); try { return [...document.querySelectorAll('#window *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.tagName + '.' + String(e.className).slice(0, 60)).slice(0, 5); } finally { zn.forEach(e => { e.style.display = ''; }); } })()`);
  const FOUR = ['planner', 'coder', 'artist', 'tester'], TEN = ['planner', 'builder', 'coder', 'artist', 'tester', 'w-a', 'w-b', 'w-c', 'w-d', 'w-e'];     // w-… are agents that no longer exist
  // The first two have finished, the third is working, the rest are waiting.
  const state = async (lineup: AgentKey[], o: Partial<ProjectState> = {}) => { s('state', { phase: 'work', name: 'Kot w porcie', lineup, holder: lineup[2] ?? null, finished: lineup.slice(0, 2), preview: 'game', agents: Object.fromEntries(lineup.map((k, i) => [k, i < 2 ? { state: 'finished', now: ['finishedWork'], time: 61000 } : i === 2 ? { state: 'working', now: ['fixes', 'gra.js'], from: t - 5000, time: 0 } : { state: 'waiting', now: ['awaitingTask'], time: 0 }])), ...o }); await sleep(150); };
  // The second round: agents still have the state, activity and time of the previous one, but only the second has started.
  const secondRound = () => state(FOUR, { holder: 'coder', finished: ['planner'], agents: Object.fromEntries(FOUR.map(k => [k, k === 'coder' ? { state: 'working', now: ['fixes', 'gra.js'], from: t - 5000, time: 0 } : { state: 'finished', now: ['finishedWork'], time: 61000 }])) });
  const cornerFree = () => js(`[10, 40, 74, 108, 138].every(x => !document.elementsFromPoint(innerWidth - x, 26).some(e => e.matches('button, a, input, textarea, [role=tab], [role=separator]')))`);
  // The panel handle with a real mouse.
  const widthOf = async (sel: string) => { const [l, , p] = await rectOf(sel); return p - l; }, mouse = (type: 'mouseDown' | 'mouseMove' | 'mouseUp', x: number) => w.webContents.sendInputEvent({ type, x, y: 300, button: 'left', clickCount: 1, modifiers: type === 'mouseUp' ? [] : ['leftButtonDown' as string as 'leftbuttondown'] });
  const shiftDays = async (o: number) => { const x = (await rectOf('#panel'))[0] + 5; mouse('mouseDown', x); await sleep(50); mouse('mouseMove', x + o); await sleep(100); mouse('mouseUp', x + o); await sleep(100); return widthOf('#panel'); };
  const frames = () => js(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  // The bar knows its width only after a frame, and a hidden window draws one per second: two frames and a moment to repaint.
  const size = async (width: number, height: number, zoom: number) => { w.setContentSize(width, height); w.webContents.setZoomFactor(zoom); await waitFor(`Math.abs(innerWidth - ${width / zoom}) < 4 && Math.abs(innerHeight - ${height / zoom}) < 4`, 5000); await frames(); await sleep(150); };
  const entry = (d: Partial<Entry>) => s('entry', { time: t, ...d }), background = (sel: string) => js<string>(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).backgroundColor`);
  // Helpers for the message field. ResizeObserver works only with a frame, so after a change of height we wait for the effect.
  const AT_BOTTOM = `(l => l.scrollHeight - l.scrollTop - l.clientHeight < 2)(document.getElementById('list'))`;
  const ABOVE = `[...document.querySelectorAll('.entries > li')].at(-1).getBoundingClientRect().bottom <= document.getElementById('composing').getBoundingClientRect().top + 1`;     // above the whole cover, so not behind the gradient's haze either
  const MEASURED = `Math.abs(parseFloat(document.querySelector('main').style.getPropertyValue('--field')) - document.getElementById('composing').getBoundingClientRect().height) <= 1`;
  const NINE = Array(9).fill('line of text').join('\n'), WHITE = 'rgb(244, 242, 246)';
  const inField = async (text: string) => { await js(`(() => { const p = document.getElementById('field'); p.value = ${JSON.stringify(text)}; p.dispatchEvent(new Event('input', { bubbles: true })); })()`); await waitFor(MEASURED, 5000); };
  const scrollUp = async (y = 0) => { await js(`(l => { l.scrollTop = ${y}; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })(document.getElementById('list'))`); await sleep(150); }, listPosition = () => js<number>(`Math.round(document.getElementById('list').scrollTop)`);
  const chip = () => js(`(z => [z.innerText.trim(), z.querySelectorAll('.blip').length, z.tagName, getComputedStyle(z).color].join('|'))(document.getElementById('chip'))`);
  const recipient = () => js(`(p => [p.placeholder, p.getAttribute('aria-label')])(document.getElementById('field'))`);
  const rows = () => js(`(() => { const r = i => document.getElementById(i).getBoundingClientRect(), s = i => { const b = r(i); return (b.top + b.bottom) / 2; }, y = ['addPhotos', 'stop', 'send'].map(s); return { over: r('field').bottom <= r('addPhotos').top, level: Math.max(...y) - Math.min(...y) <= 1, send: [r('send').width, r('send').height].map(Math.round).join() }; })()`);
  // A conversation longer than the window, with a question in the middle.
  const longConversation = async () => {
    for (let i = 0; i < 6; i++) entry({ id: `e${i}`, t: 'message', who: 'planner', text: `Wiadomość ${i}. `.repeat(20) });
    entry({ id: 'g1', t: 'questions', who: 'planner', questions: [{ question: 'Jaki ma być kot?', answers: ['Rudy', 'Czarny'] }] });
    for (let i = 0; i < 4; i++) entry({ id: `h${i}`, t: 'message', who: 'planner', text: `Dopisek ${i}. `.repeat(20) });
    await waitFor(`document.querySelector('[data-id=h3]') && ${MEASURED} && ${AT_BOTTOM} && ${ABOVE}`, 5000);
  };
  // Nothing scrolls someone reading higher up: neither a growing field nor a new entry. The button for going back fits on one line just above the field.
  const readingAbove = async (where: string) => {
    await inField(''); await scrollUp(40); await waitFor(`document.getElementById('newest')`, 3000);
    entry({ id: `f${where}`, t: 'message', who: 'planner', text: 'Nowy wpis, gdy ktoś czyta wyżej' }); await waitFor(`document.querySelector('[data-id="f${where}"]')`, 3000);
    await inField(NINE);     // the frame with the new field height handled the new entry as well
    assert.equal(await listPosition(), 40, `the list ran away from the reader, ${where}`);
    for (const t of [NINE, '']) {
      await inField(t);
      const n = await js<{ lines: number; height: number; fits: boolean; gap: number; stop: boolean; click: boolean }>(`(() => { const e = document.getElementById('newest'), b = e.getBoundingClientRect(), f = document.getElementById('composer').getBoundingClientRect(), s = document.getElementById('stop').getBoundingClientRect(), z = document.createRange(); z.selectNodeContents(e.lastChild); return { lines: z.getClientRects().length, height: Math.round(b.height), fits: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight && b.left >= f.left && b.right <= f.right, gap: f.top - b.bottom, stop: s.height > 0 && s.top >= b.bottom, click: !!document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2).closest('#newest') }; })()`);
      assert(n.gap >= 4 && n.gap <= 16, `the back button does not sit right above the field: ${n.gap}, ${where}`);
      assert.deepEqual({ ...n, gap: 0 }, { lines: 1, height: 36, fits: true, gap: 0, stop: true, click: true }, `back button, ${where}`);
    }
    await screenshot(`reading-above-${where}`); await click('#newest'); await waitFor(`${AT_BOTTOM} && ${ABOVE} && !document.getElementById('newest')`, 5000);
  };
  // An element under the field moves to a visible place when it gets focus. `visible` is what a person sees instead of the hidden radio input.
  const focusAbove = async (sel: string, where: string, visible = sel) => {
    await js(`document.querySelector('#list').focus()`);
    await js(`(() => { const l = document.getElementById('list'), e = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), w = document.getElementById('send').getBoundingClientRect(); l.scrollTop += e.top - w.top; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })()`); await sleep(150);
    assert.deepEqual(await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}), x = document.querySelector(${JSON.stringify(visible)}), f = document.getElementById('composer').getBoundingClientRect(), was = x.getBoundingClientRect().bottom > f.top; e.focus(); return [was, x.getBoundingClientRect().bottom <= f.top, document.activeElement === e, document.getElementById('middle').scrollTop]; })()`), [true, true, true, 0], `${sel} stays under the field or moves the whole window, ${where}`);
  };
  // Tab with a real key: which way the focus goes, starting from `origin`.
  const byTab = async (origin: string, count: number) => {
    await js(`document.getElementById('${origin}').focus()`); const way = [origin];
    for (let i = 0; i < count; i++) { for (const type of ['keyDown', 'keyUp'] as const) w.webContents.sendInputEvent({ type, keyCode: 'Tab' }); await sleep(120); way.push(await js(`document.activeElement.id`)); }
    return way;
  };

  // The longest allowed name: 24 characters. Blocks 2-5 need it, and the change is visible after the window reloads.
  await js(`window.team.changeAgent('builder', { name: 'Budowniczy Wielkich Gier' })`); await js('location.reload()'); await sleep(800); await waitFor(`document.querySelector('.project-row[aria-current]')`, 20000);

  // 1. Layout: background, three columns, islands.
  const layout = async () => {
    await state(FOUR);
    assert.equal(await js(`getComputedStyle(document.body).backgroundColor`), 'rgb(17, 16, 19)');
    let [, g, , d] = await rectOf('#middle'); assert.deepEqual([g, d], [10, 850]); assert.equal(await js(`getComputedStyle(document.getElementById('middle')).borderTopLeftRadius`), '22px');
    assert.equal((await rectOf('#middle'))[2], 1350, 'without the panel the conversation takes the whole width'); assert(await cornerFree(), 'something clickable under the window buttons (panel collapsed)');
    await click('#tab-progress'); await sleep(400); const [pl, pg, rightGap] = await rectOf('#panel'); assert.deepEqual([pg, rightGap], [10, 1350]); assert.equal(pl - (await rectOf('#middle'))[2], 10); assert(await cornerFree(), 'something clickable under the window buttons (panel open)');
    assert((await rectOf('#middle'))[2] - (await rectOf('#middle'))[0] >= 420, 'conversation narrower than 420 next to the panel');
    // Grabbing does not move the panel, moving changes the width by the same amount, and at the maximum the conversation still has 420.
    assert.equal(await widthOf('#panel'), 440); assert.equal(await shiftDays(0), 440, 'panel jumps when grabbed'); assert.equal(await shiftDays(-40), 480); assert.equal(await shiftDays(40), 440);
    w.setMinimumSize(900, 400); w.setContentSize(1360, 540); await sleep(300); assert.equal((await rectOf('#panel'))[2], 1354); assert.equal(await shiftDays(0), 440, 'panel jumps when grabbed (gap 6)'); w.setMinimumSize(900, 580);
    for (const x of [1360, 1500]) { w.setContentSize(x, 860); await sleep(300); const max = await shiftDays(-700); assert.equal(await shiftDays(-60), max, 'this is not the largest width yet'); assert(await widthOf('#middle') >= 420, `conversation narrower than 420 with the widest panel, window ${x}`); }
    w.setContentSize(1360, 860); await sleep(300); assert.equal(await shiftDays(await widthOf('#panel') - 440), 440); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 });     // the cursor leaves the handle so as not to highlight it in the screenshots
    // A hidden window draws a frame per second and switches the layout only in it, so we wait for the layout, not for time.
    w.setContentSize(1000, 700); await waitFor(`!document.getElementById('handle')`, 5000); await sleep(400); assert(await cornerFree(), 'something clickable under the window buttons (panel on top)'); assert.deepEqual(await overflowText(), []);
    w.setContentSize(1360, 860); await waitFor(`document.getElementById('handle')`, 5000); await sleep(300); await screenshot('layout'); await click('#collapsePanel'); await sleep(300);
  };

  // 2. The left sidebar: project card, team row, agent rows.
  const leftSidebar = async () => {
    await state(FOUR);
    assert.equal(await js(`getComputedStyle(document.querySelector('.project-row[aria-current]').closest('.list-row').querySelector('.tongue')).borderTopLeftRadius`), '16px'); assert(await js(`(t => t.right > document.getElementById('middle').getBoundingClientRect().left)(document.querySelector('.list-row .tongue').getBoundingClientRect())`), 'the open project should join the island');
    assert.equal(await js(`document.querySelectorAll('#team-chat .faces > *').length`), 4); assert.equal(await js(`document.querySelector('#team-chat small').textContent`), 'Gotowe etapy: 2 z 4');
    assert.equal(await js(`document.querySelector('.chat-row[data-k=artist] small').textContent`), 'Poprawia gra.js'); assert(await js(`!!document.querySelector('#conversations li:nth-of-type(4) .dots') && !document.querySelector('.project-row .dots')`));
    assert.equal(await js(`getComputedStyle(document.querySelector('.chat-row[data-k=tester] b')).color === getComputedStyle(document.querySelector('.chat-row[data-k=tester] small')).color`), false, 'the name of a waiting agent should have the agent\'s color');
    await state(TEN); assert.equal(await js(`[...document.querySelectorAll('#team-chat .faces > *')].length + ' ' + document.querySelector('#team-chat .rest').textContent`), '4 +7'); assert.equal(await js(`document.querySelector('#team-chat small').textContent`), 'Gotowe etapy: 2 z 10');
    // In the smallest window the number of finished stages should be fully visible.
    const whole = () => js(`(() => { const e = document.querySelector('#team-chat small'); return e.clientWidth > 0 && e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight + 1; })()`);
    w.setContentSize(900, 580); await waitFor(`document.querySelector('#projects').clientWidth < 245`, 5000); for (const sk of [TEN, FOUR]) { await state(sk); assert(await whole(), `team line cut off, agents: ${sk.length}`); }
    w.setContentSize(1360, 860); await waitFor(`document.querySelector('#projects').clientWidth > 250`, 5000);
    await state(TEN.slice(0, 2), { phase: 'idle', holder: null }); assert.equal(await js(`document.querySelector('#team-chat small').textContent`), 'Wszystkie etapy gotowe');
    await state(['planner'], { finished: [], holder: null }); assert(!(await js(`!!document.getElementById('conversations')`)));
    await state(TEN); assert.deepEqual(await overflowText(), []); await screenshot('left-column'); w.setContentSize(900, 580); await waitFor(`document.querySelector('#projects').clientWidth < 245`, 5000);
    assert(await js(`(() => { const e = document.querySelector('.chat-row[data-k=builder] b'); return e.textContent === 'Budowniczy Wielkich Gier' && e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === 'ellipsis'; })()`), 'a long name should end with an ellipsis'); w.setContentSize(1360, 860); await waitFor(`document.querySelector('#projects').clientWidth > 250`, 5000);
  };

  // 3. The relay bar: order, states, clicking, fitting in.
  const relay = async () => {
    await state(['planner'], { finished: [], holder: null }); assert(!(await js(`!!document.getElementById('relay')`)));
    await state(FOUR); assert.deepEqual(await js(`[...document.querySelectorAll('#relay .relay-stop')].map(p => p.dataset.k)`), FOUR); assert.equal(await js(`document.querySelectorAll('#relay .station').length`), 0);
    assert.deepEqual(await js(`[...document.querySelectorAll('#relay .segment')].map(o => o.classList.contains('full'))`), [true, true, false]);
    assert.deepEqual(await js(`[...document.querySelectorAll('#relay .relay-stop')].map(p => [p.classList.contains('working'), p.classList.contains('waiting')].join())`), ['false,false', 'false,false', 'true,false', 'false,true']);
    // A link goes from the agent's color to the color of the next one, and a waiting agent has its name in the quiet color without transparency.
    assert(await js(`(() => { const o = document.querySelector('#relay .segment.full'), color = k => getComputedStyle(document.querySelector('#relay .relay-stop[data-k=' + k + ']')).getPropertyValue('--a'), c = getComputedStyle(o, '::after'); return c.getPropertyValue('--a') === color('planner') && c.getPropertyValue('--b') === color('coder') && c.backgroundImage.startsWith('linear-gradient'); })()`), 'the segment does not blend from color to color');
    assert.deepEqual(await js(`(() => { const p = document.querySelector('#relay .waiting'), b = p.querySelector('b'); return [getComputedStyle(b).color, getComputedStyle(b).opacity, getComputedStyle(p).opacity, getComputedStyle(p.firstElementChild).opacity]; })()`), ['rgb(169, 166, 174)', '1', '1', '0.45']);
    assert((await js<string>(`document.getElementById('sentence').textContent`)).includes('Grafik')); assert.equal(await js(`document.getElementById('relay').dataset.mode`), 'full');
    await click('#relay .relay-stop[data-k=coder]'); await waitFor(`document.getElementById('profile')`, 3000); assert.equal(await js(`document.querySelector('#relay [aria-current=true]').dataset.k`), 'coder'); await screenshot('relay-agent'); await click('#team-chat'); await sleep(200);
    // The second round: only who has started in this one counts. The Progress tab, the left sidebar and the agent's card say the same (the "round" block).
    await secondRound();
    assert.deepEqual(await js(`[...document.querySelectorAll('#relay .segment')].map(o => o.classList.contains('full'))`), [true, false, false]);
    assert.deepEqual(await js(`[...document.querySelectorAll('#relay .relay-stop')].map(p => [p.classList.contains('waiting'), !!p.querySelector('.time').textContent, p.querySelector('.blip').dataset.mood, p.getAttribute('aria-label').split('.')[0]].join())`), ['false,true,done,Planista, gotowe', 'false,true,writes,Programista, pracuje', 'true,false,waiting,Grafik, czeka', 'true,false,waiting,Tester, czeka']); await screenshot('relay-round-2');
    // Someone stopped in the previous task has not started yet either, as long as new work is going on. After just stopping, their stop stays.
    const after = async (phase: Phase, holder: AgentKey | null) => { await state(FOUR, { phase, holder, finished: ['planner'], agents: { planner: { state: 'finished', now: ['finishedWork'], time: 61000 }, coder: { state: phase === 'work' ? 'working' : 'finished', now: ['finishedWork'], from: t, time: 0 }, artist: { state: 'stopped', now: ['stopped'], time: 9000 }, tester: { state: 'waiting', now: ['awaitingTask'], time: 0 } } }); return js(`document.querySelector('#relay .relay-stop[data-k=artist]').classList.contains('waiting')`); };
    assert.equal(await after('work', 'coder'), true); assert.equal(await after('stop', 'artist'), false); await state(FOUR);
    const fits = () => js(`(() => { const n = document.getElementById('relay'), r = n.getBoundingClientRect(); return n.scrollWidth <= n.clientWidth + 1 && [...n.querySelectorAll('.relay-stop')].every(p => { const b = p.getBoundingClientRect(); return b.width >= 20 && b.left >= r.left - 1 && b.right <= r.right + 1; }) && [...n.querySelectorAll('.segment')].every(o => o.getBoundingClientRect().width >= 5.9); })()`);
    // The corner with the Windows buttons is 146 × 52 window points, so with bigger text it is fewer page points.
    const underButtons = (zoom: number) => js<string[]>(`[...document.querySelectorAll('#relay .relay-stop')].filter(p => { const b = p.getBoundingClientRect(); return b.right > innerWidth - ${146 / zoom} && b.top < ${52 / zoom}; }).map(p => p.dataset.k)`);
    for (const [width, height, zoom] of [[1360, 860, 1], [900, 580, 1], [900, 580, 1.15], [900, 580, 1.3]] as const) {
      await size(width, height, zoom); const where = `${width}×${height}, text ${zoom}`;
      for (let n = 2; n <= 10; n++) { await state(TEN.slice(0, n)); assert(await fits(), `the bar does not fit ${n} agents at ${where}`); assert.deepEqual(await overflowText(), [], `${n} agents at ${where}`); }
      assert(await cornerFree(), `something clickable under the window buttons at ${where}`); assert.deepEqual(await underButtons(zoom), [], `station under the window buttons at ${where}`); await screenshot(`relay-10-${width}-${zoom}`);
    }
    assert.deepEqual(await js(`[document.getElementById('relay').dataset.mode, document.querySelectorAll('#relay b, #relay .time, #relay .dots').length]`), ['faces', 0]);
    assert(await js(`[...document.querySelectorAll('#relay .relay-stop')].every(p => p.title)`), 'faces alone without names in the bubble');
    // The tightest: ten agents, a pill on the one working and a ring on another.
    await click('#relay .relay-stop[data-k=tester]'); await waitFor(`document.getElementById('profile')`, 3000); assert.equal(await js(`document.querySelectorAll('#relay .working:not([aria-current]), #relay [aria-current=true]:not(.working)').length`), 2);
    assert(await fits(), 'the bar does not fit 10 agents with the ring'); assert(await cornerFree(), 'something clickable under the window buttons (agent chat, text 1.3)'); await click('#team-chat'); await sleep(200);
    // Three agents have whole names in the smallest window, and a long sentence does not eat up the project name.
    await state(['planner', 'coder', 'tester']); assert.equal(await js(`document.getElementById('relay').dataset.mode`), 'names'); assert(await js(`[...document.querySelectorAll('#relay b')].every(b => b.scrollWidth <= b.clientWidth)`), 'names of three agents are cut off'); await screenshot('relay-3-900-1.3');
    const title = () => js<{ name: number; wholePage: boolean; sentence: number; ellipsis: string; overflowing: number }>(`(() => { const n = document.getElementById('name'), z = document.getElementById('sentence'); return { name: n.clientWidth, wholePage: n.scrollWidth <= n.clientWidth, sentence: z.clientWidth, ellipsis: getComputedStyle(z).textOverflow, overflowing: n.parentElement.scrollWidth - n.parentElement.clientWidth }; })()`);
    await state(['planner', 'tester', 'builder'], { name: 'Bardzo długa nazwa projektu o kotach w porcie' }); let tt = await title(); assert(tt.name >= 90 && tt.sentence === 1 && tt.overflowing <= 0, `in a narrow header the sentence gives its place to the name: ${JSON.stringify(tt)}`); await screenshot('header-900-1.3');
    await state(['planner', 'tester', 'builder'], { name: 'Kot' }); tt = await title(); assert(tt.wholePage && tt.name < 60, `a short name takes too much space: ${JSON.stringify(tt)}`);
    await size(1120, 860, 1); tt = await title(); assert(tt.wholePage && tt.name < 60 && tt.sentence > 200, `a short name takes too much space, 1120: ${JSON.stringify(tt)}`); await state(['planner', 'tester', 'builder'], { name: 'Bardzo długa nazwa projektu o kotach w porcie' }); tt = await title(); assert(tt.name >= 90 && tt.sentence >= 120 && tt.ellipsis === 'ellipsis' && tt.overflowing <= 0, `header with long texts: ${JSON.stringify(tt)}`); await screenshot('header-1120'); await size(900, 580, 1.3); await state(TEN);
    await click('#tab-progress'); await sleep(400); assert(await cornerFree(), 'something clickable under the window buttons (panel on top, text 1.3)'); await click('#collapsePanel'); await sleep(300);
    await size(1360, 860, 1); await state(FOUR);
  };

  // 3b. The mode of the bar depends on whether the names fit: the times disappear first, then the names, and a short name is never cut.
  const barMode = async () => {
    const bar = () => js<{ mode: string; times: number; cut: string[]; overflowing: boolean }>(`(() => { const n = document.getElementById('relay'); return { mode: n.dataset.mode, times: [...n.querySelectorAll('.time')].filter(e => e.textContent).length, cut: [...n.querySelectorAll('b')].filter(b => b.scrollWidth > b.clientWidth).map(b => b.textContent), overflowing: n.scrollWidth > n.clientWidth }; })()`);
    const LONG_NAME = 'Budowniczy Wielkich Gier', THREE = ['planner', 'coder', 'builder'], RANK = ['faces', 'names', 'full'];
    await state(THREE); assert.deepEqual(await bar(), { mode: 'full', times: 3, cut: [LONG_NAME], overflowing: false }, 'wide conversation');
    await click('#tab-progress'); await waitFor(`document.getElementById('relay').dataset.mode === 'names'`, 5000);
    for (const k of [null, 'planner', 'builder']) { await click(k ? `.chat-row[data-k=${k}]` : '#team-chat'); await sleep(200); assert.deepEqual(await bar(), { mode: 'names', times: 0, cut: [LONG_NAME], overflowing: false }, `panel open, long name, conversation: ${k}`); await screenshot(`bar-long-name-${k ?? 'team'}`); } await click('#team-chat');
    // The wider the conversation, the more details, and at no width is a short name cut. A clock growing from seconds to two hours does not change the mode.
    const results: [width: number, rank: number][] = [], AFTER = [5e3, 59e3, 119e3, 12e4, 72e5];
    for (const width of [0, 1120, 1200, 1240, 1280, 1360, 1440, 1520, 1600]) {
      // 0: narrower than any window makes it, so that the mode with faces alone is checked too.
      const real = width || 1120; w.setContentSize(real, 860); await waitFor(`innerWidth === ${real}`, 5000); await js(`document.getElementById('relay').style.maxWidth = ${width ? "''" : "'400px'"}`); await frames(); const modes = new Set<string>();
      for (const from of AFTER) { await state(THREE, { agents: { planner: { state: 'finished', now: ['finishedWork'], time: 61000 }, coder: { state: 'finished', now: ['finishedWork'], time: 61000 }, builder: { state: 'working', now: ['fixes', 'gra.js'], from: Date.now() - from, time: 0 } } }); const p = await bar(); modes.add(p.mode); assert.deepEqual([p.cut.filter(i => i !== LONG_NAME), p.overflowing], [[], false], `short name cut off, window ${width}, work ${from / 1000} s`); }
      assert.equal(modes.size, 1, `the mode changes with the clock, window ${width}: ${[...modes]}`); results.push([await widthOf('#relay'), RANK.indexOf([...modes][0]!)]);
    }
    results.sort((a, b) => a[0] - b[0]); console.log('bar mode by width:', results.map(([width, r]) => `${width} ${RANK[r]}`).join(', ')); assert(results.every(([, r], i) => !i || r >= results[i - 1]![1]), 'a wider conversation shows less'); assert.deepEqual([...new Set(results.map(([, r]) => r))], [0, 1, 2], 'modes with the panel open'); await screenshot('bar-1600');
    await size(1360, 860, 1); await click('#collapsePanel'); await sleep(300); await state(FOUR);
  };

  // 4. Bubbles: face 44, a line with pills, cards one level higher, the user's message in full contrast.
  const bubbles = async () => {
    const bubble = `document.querySelector('li[data-id=d2]')`;
    entry({ id: 'd1', t: 'user', text: 'Niech kot będzie rudy', target: 'Kot' }); entry({ id: 'd2', t: 'handover', from: 'builder', to: 'w-a', title: 'Rudy kot', description: 'Kot ma nowy kolor.', points: [], lasted: 9000, stepCount: 2, files: [{ file: 'gra.js', how: 'modified' }] }); await sleep(400);
    assert.equal(await js(`${bubble}.querySelector('.blip').getBoundingClientRect().width`), 44);
    assert.match(await js(`${bubble}.querySelector('.who').innerText`), /Budowniczy Wielkich Gier\s+oddaje pracę\s+do:\s+Dawny agent\s/); assert(await js(`!!${bubble}.querySelector('.who .answer-pill') && !!${bubble}.querySelector('.who .whom .blip')`));
    assert.equal(await background('li[data-id=d2] .bubble'), 'rgb(38, 37, 41)'); assert.equal(await background('li[data-id=d2] .tile'), 'rgb(47, 45, 51)'); assert.equal(await background('li[data-id=d1]'), 'rgb(242, 240, 244)');
    assert.notEqual(await js(`getComputedStyle(document.querySelector('li[data-id=d1]'), '::selection').backgroundColor`), await js(`getComputedStyle(document.body, '::selection').backgroundColor`), 'selection in the user\'s message has the color of its background');
    assert.deepEqual(await overflowText(), []); await js(`document.getElementById('list').scrollTop = 1e6`); await sleep(200); await screenshot('bubbles');
    nativeTheme.themeSource = 'light'; await sleep(400); assert.equal(await background('li[data-id=d1]'), 'rgb(29, 28, 33)'); await screenshot('bubbles-light'); nativeTheme.themeSource = 'dark'; await sleep(400);
    // The tightest: the line may wrap, but nothing sticks out of it, and a name that is too long ends with an ellipsis.
    const textLines = () => js(`[...document.querySelectorAll('.who')].every(k => [...k.children].every(e => e.matches('.sr-only') || e.getBoundingClientRect().right <= k.getBoundingClientRect().right + 1))`);
    entry({ id: 'd3', t: 'steps', who: 'builder', list: [['reads', 'gra.js']], now: ['fixes', 'gra.js'], running: true }); for (const zoom of [1.15, 1.3]) { await size(900, 580, zoom); assert.deepEqual(await overflowText(), [], `bubbles, text ${zoom}`); assert(await textLines(), `the line above the bubble sticks out, text ${zoom}`); } await js(`${bubble}.scrollIntoView({ block: 'start' })`); await sleep(200); await screenshot('bubbles-900-1.3');
    assert.deepEqual(await js(`(() => { const li = ${bubble}; li.style.width = '200px'; try { return [...li.querySelectorAll('.who b')].map(b => [getComputedStyle(b).textOverflow, b.scrollWidth > b.clientWidth, b.getBoundingClientRect().right <= li.getBoundingClientRect().right].join()); } finally { li.style.width = ''; } })()`), ['ellipsis,true,true', 'ellipsis,false,true']);
  };

  const agentCard = async () => {
    const tab = async (k: AgentKey, face: number, where: string) => {
      await click(`.chat-row[data-k=${k}]`); await waitFor(`document.querySelector('#profile.ag-${k}')`, 3000); await js(`(() => { const l = document.getElementById('list'); l.scrollTop = 0; l.dispatchEvent(new WheelEvent('wheel', { bubbles: true })); })()`); await sleep(150);     // the mouse wheel unsticks the list from the bottom, otherwise a change of height would scroll it back
      const m = await js(`(() => { const p = document.getElementById('profile'), h = p.querySelector('h2'), t = h.firstChild, x = e => Math.round(e.getBoundingClientRect().left), broken = [...t.data.matchAll(/\\S+/g)].filter(s => { const r = document.createRange(); r.setStart(t, s.index); r.setEnd(t, s.index + s[0].length); return r.getClientRects().length > 1; }).map(s => s[0]);
        const agentName = t.data; t.data = 'W'.repeat(24); const itFits = h.scrollWidth <= h.clientWidth && p.scrollWidth <= p.clientWidth; t.data = agentName;
        return { broken, itFits, face: Math.round(p.querySelector('.blip').getBoundingClientRect().width), beside: x(p.querySelector('ul')) === x(h), under: x(p.querySelector('ul')) === x(p.querySelector('dl')) }; })()`);
      assert.deepEqual(m, { broken: [], itFits: true, face, beside: face === 84, under: face === 56 }, `card: ${k}, ${where}`); assert.deepEqual(await overflowText(), [], `card: ${k}, ${where}`);
    };
    await state(['planner', 'coder', 'builder']);
    for (const [width, height, zoom] of [[900, 580, 1.15], [900, 580, 1.3], [900, 800, 1.3]] as const) { await size(width, height, zoom); for (const k of ['coder', 'builder']) await tab(k, 56, `${width}×${height}, text ${zoom}`); await screenshot(`agent-card-${width}x${height}-${zoom}`); }
    await size(1360, 860, 1); await click('#tab-progress'); await sleep(400); await tab('builder', 84, 'normal panel'); await screenshot('agent-card-panel');
    await shiftDays(-700); for (const k of ['coder', 'builder']) await tab(k, 56, 'panel at its maximum'); await screenshot('agent-card-panel-max'); await shiftDays(await widthOf('#panel') - 440); await click('#collapsePanel'); await sleep(300);
    await state(FOUR); await tab('artist', 84, 'no panel'); assert.equal(await js(`getComputedStyle(document.getElementById('profile')).borderTopLeftRadius`), '22px'); await screenshot('agent-card'); await click('#team-chat'); await sleep(200);
  };

  // 5a. The message field: floats over the bottom of the conversation, has a recipient chip, and the last entry can always be scrolled above it.
  const field = async () => {
    await longConversation();
    assert.equal(await js(`getComputedStyle(document.getElementById('composing')).position`), 'absolute', 'the field does not float');
    assert.equal(await background('#composer'), 'rgb(47, 45, 51)', 'field background');
    assert.equal(await js(`getComputedStyle(document.getElementById('composer')).borderTopLeftRadius`), '26px', 'field radius');
    assert.equal(await chip(), `Cały zespół|4|SPAN|${WHITE}`, 'team chip');
    assert.deepEqual(await recipient(), ['Napisz do zespołu', 'Wiadomość do zespołu'], 'hint in the team chat');
    const gap = await js<number>(`document.getElementById('composer').getBoundingClientRect().top - [...document.querySelectorAll('.entries > li')].at(-1).getBoundingClientRect().bottom`);
    assert(gap >= 12 && gap <= 32, `gap between the last bubble and the field: ${gap}`);
    // Two rows: text above the buttons, and the send button is 40 × 40.
    assert.deepEqual(await rows(), { over: true, level: true, send: '40,40' }, 'two rows of the field');
    assert.deepEqual(await byTab('field', 5), ['field', 'addPhotos', 'model', 'stop', 'microphone', 'send'], 'Tab order in two rows');
    await screenshot('field');
    // The list keeps to the bottom by itself when the field grows, shrinks and when an entry arrives.
    await inField(NINE); await waitFor(`${AT_BOTTOM} && ${ABOVE}`, 5000);
    assert(await js(`getComputedStyle(document.getElementById('list'), '::-webkit-scrollbar-track').marginBottom === document.querySelector('main').style.getPropertyValue('--field')`), 'the scrollbar hides under the field');
    await screenshot('field-tall');
    entry({ id: 'e6', t: 'message', who: 'planner', text: 'Nowy wpis pod wysokim polem' }); await waitFor(`document.querySelector('[data-id=e6]') && ${AT_BOTTOM} && ${ABOVE}`, 5000);
    await inField(''); await waitFor(`${AT_BOTTOM} && ${ABOVE}`, 5000);
    // The conversation beside the field and under the gradient can be clicked and scrolled with the wheel.
    const inGradient = await js<[[number, number], [number, number], [number, number]]>(`(() => { const p = document.getElementById('composing').getBoundingClientRect(), f = document.getElementById('composer').getBoundingClientRect(); return [[(f.left + f.right) / 2, p.top + 8], [(f.left + f.right) / 2, f.top - 4], [p.left + 20, f.top + 20]].map(x => x.map(Math.round)); })()`);
    assert.deepEqual(await js(`${JSON.stringify(inGradient)}.map(([x, y]) => !!document.elementFromPoint(x, y).closest('#list'))`), [true, true, true], 'the field shield hides the conversation from the mouse');
    const [x, y] = inGradient[1], was = await listPosition(), byMouse = w.webContents.debugger; byMouse.attach('1.3');
    byMouse.sendCommand('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -240 }).catch(() => {});
    await waitFor(`document.getElementById('list').scrollTop < ${was - 60} && document.getElementById('newest')`, 5000); byMouse.detach();
    await readingAbove('1360');
    await focusAbove('[data-id=g1] [type=submit]', '1360'); await focusAbove('[data-id=g1] [type=radio]', '1360', '[data-id=g1] label');
    await js(`document.querySelectorAll('[data-id=g1] [type=radio]')[3].click()`); await waitFor(`document.querySelector('[data-id=g1] input:not([type=radio])')`, 3000);
    await focusAbove('[data-id=g1] input:not([type=radio])', '1360');
    // The first entry in a chat that held only the agent's card is visible at once.
    await click('.chat-row[data-k=tester]'); await waitFor(`document.querySelector('#profile.ag-tester')`, 3000);
    entry({ id: 'k1', t: 'message', who: 'tester', text: 'Wszystko działa. '.repeat(150) }); await waitFor(`document.querySelector('[data-id=k1]') && document.getElementById('list').scrollTop > 0 && ${AT_BOTTOM} && ${ABOVE}`, 5000);
    await click('#team-chat');
  };
  // 5b. Who gets the message: the chip, the placeholder and the name of the field say the same.
  const recipients = async () => {
    await click('.chat-row[data-k=artist]'); await waitFor(`document.querySelector('#profile.ag-artist') && document.activeElement.id === 'field'`, 3000);
    assert.equal(await listPosition(), 0, 'agent card cut off at the top'); await waitFor(MEASURED, 3000); assert(await js(ABOVE), 'agent card under the field');
    assert.equal(await chip(), `Grafik|1|SPAN|${WHITE}`, 'agent chip'); assert.deepEqual(await recipient(), ['Napisz Grafikowi', 'Napisz Grafikowi'], 'hint in the agent chat');
    await click('#team-chat'); await state(TEN); assert.equal(await chip(), `+7\nCały zespół|3|SPAN|${WHITE}`, 'chip of ten agents');
    await click('.chat-row[data-k=w-a]'); await waitFor(`document.querySelector('#profile.ag-w-a')`, 3000);
    assert.equal(await chip(), `Dawny agent|1|SPAN|${WHITE}`, 'chip of a former agent'); assert.deepEqual(await recipient(), ['Napisz Dawnemu agentowi', 'Napisz Dawnemu agentowi'], 'hint for a former agent');
    await click('#team-chat'); await state(['planner'], { finished: [], holder: null });
    assert.equal(await chip(), `Planista|1|SPAN|${WHITE}`, 'project with one agent'); assert.deepEqual(await recipient(), ['Napisz Planiście', 'Napisz Planiście'], 'hint in a project with one agent');
    // Enter sends, Shift+Enter makes a new line. A message from a project with one agent goes, as before, to the project conversation (chat: null).
    const sentMessages: Parameters<WindowApi['sendMessage']>[] = []; ipcMain.removeHandler('sendMessage'); ipcMain.handle('sendMessage', (_e, ...a: Parameters<WindowApi['sendMessage']>) => { sentMessages.push(a); });
    const enter = async (modifiers: NonNullable<KeyboardInputEvent['modifiers']>) => { for (const type of ['keyDown', 'char', 'keyUp'] as const) w.webContents.sendInputEvent({ type, keyCode: 'Enter', modifiers }); await sleep(200); };
    await inField('raz'); await js(`(p => { p.focus(); p.setSelectionRange(3, 3); })(document.getElementById('field'))`);
    await enter(['shift']); assert.equal(await js(`document.getElementById('field').value`), 'raz\n', 'Shift+Enter does not make a new line'); assert.equal(sentMessages.length, 0, 'Shift+Enter sends');
    await enter([]); assert.deepEqual(sentMessages.map(([p, text, o]) => [p, text, o.chat]), [[id, 'raz', null]], 'Enter does not send'); assert.equal(await js(`document.getElementById('field').value`), '', 'the field is not empty after sending');
    // A long name in a narrow conversation does not push the buttons out of the row.
    await state(['planner', 'coder', 'builder']); await click('#tab-progress'); await sleep(400); await shiftDays(-700);
    await click('.chat-row[data-k=builder]'); await waitFor(`document.querySelector('#profile.ag-builder')`, 3000); await frames(); await sleep(150);
    assert.deepEqual(await rows(), { over: true, level: true, send: '40,40' }, 'rows with a long name'); assert.deepEqual(await overflowText(), [], 'overflow with a long name');
    assert(await js(`document.getElementById('chip').getBoundingClientRect().right <= document.getElementById('stop').getBoundingClientRect().left`), 'the chip overlaps Stop');
    assert(await js(`document.getElementById('send').getBoundingClientRect().right <= document.getElementById('composer').getBoundingClientRect().right`), 'the chip pushes the buttons out');
    await screenshot('field-narrow'); await shiftDays(await widthOf('#panel') - 440); await click('#collapsePanel'); await click('#team-chat'); await state(FOUR);
  };
  // 5c. A small window: an empty field leaves the conversation at least half of the island, and a tall one with photos does not cover it all.
  const smallField = async () => {
    await longConversation();
    const bounds = () => js<{ islands: number; conversations: number; bottom: boolean }>(`(() => { const r = e => document.querySelector(e).getBoundingClientRect(), s = r('#middle'), m = r('main'), f = r('#composer'); return { islands: (f.top - m.top) / s.height, conversations: (f.top - m.top) / m.height, bottom: f.bottom <= s.bottom }; })()`);
    const photos = (n: number) => js(`(async () => { const d = new DataTransfer(), c = new OffscreenCanvas(80, 60); c.getContext('2d').fillRect(0, 0, 80, 60); const b = await c.convertToBlob({ type: 'image/png' }); for (let i = 0; i < ${n}; i++) d.items.add(new File([b], 'zdjęcie ' + i + '.png', { type: 'image/png' })); const p = document.getElementById('photoInput'); p.files = d.files; p.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    for (const [width, height, zoom] of [[900, 580, 1], [900, 580, 1.15], [900, 580, 1.3]] as const) {
      await size(width, height, zoom); const where = `${width}×${height}, text ${zoom}`, short = zoom !== 1; await waitFor(MEASURED, 5000);
      assert.deepEqual(await overflowText(), [], `overflow, ${where}`); assert((await bounds()).islands >= .5, `the conversation has less than half of the island, ${where}`);
      assert.equal(await js(`document.getElementById('chip').checkVisibility()`), !short, `chip, ${where}`);
      assert.deepEqual(await rows(), { over: !short, level: true, send: '40,40' }, `field rows, ${where}`);
      const order = short ? ['addPhotos', 'field', 'stop', 'microphone', 'send'] : ['field', 'addPhotos', 'model', 'stop', 'microphone', 'send']; assert.deepEqual(await byTab(order[0]!, order.length - 1), order, `Tab goes in a different order than visible, ${where}`);
      // A chat with an agent without entries starts at the top of its card, and the message field does not cover it.
      await click('.chat-row[data-k=artist]'); await waitFor(`document.querySelector('#profile.ag-artist') && ${MEASURED}`, 3000);
      assert.equal(await listPosition(), 0, `agent card cut off at the top, ${where}`); if (!short) assert(await js(ABOVE), `agent card under the field, ${where}`);
      assert.equal(await js(`document.getElementById('field').placeholder`), 'Napisz Grafikowi', `without the chip the hint names the addressee, ${where}`);
      await scrollUp(1e6); assert(await js(ABOVE), `the agent card can't be scrolled above the field, ${where}`);
      // A scrolled card stays in place when the field grows while typing. Without entries there is also nowhere to go back to.
      await inField('raz\ndwa\ntrzy'); await scrollUp(1e6); const scrolled = await listPosition(); assert(scrolled > 0, `the whole card fits, so this checks nothing, ${where}`);
      await inField(NINE); assert.equal(await listPosition(), scrolled, `the card ran away while typing, ${where}`);
      await scrollUp(5); await inField('raz\ndwa'); assert.equal(await listPosition(), await js(`(l => Math.min(5, l.scrollHeight - l.clientHeight))(document.getElementById('list'))`), `a slightly scrolled card ran away while typing, ${where}`);
      assert(!(await js(`!!document.getElementById('newest')`)), `"Najnowsze" with only the agent card, ${where}`);
      await inField(''); await click('#team-chat'); await waitFor(`${MEASURED} && ${AT_BOTTOM} && ${ABOVE}`, 5000);
      if (zoom === 1.15) continue;
      await readingAbove(`900-${zoom}`); await focusAbove('[data-id=g1] [type=submit]', where); await focusAbove('[data-id=g1] [type=radio]', where, '[data-id=g1] label'); await click('#newest');
      await inField(NINE); await photos(7); await waitFor(`document.querySelectorAll('#photos li').length === 7 && ${MEASURED} && ${AT_BOTTOM} && ${ABOVE}`, 8000);
      const m = await bounds(); assert(m.conversations >= 1 / 3 && m.bottom, `the field covers the conversation: ${JSON.stringify(m)}, ${where}`);
      assert.deepEqual((await overflowText()).filter(x => x !== 'LI.relative'), [], `overflow with photos, ${where}`);     // the cross deliberately sticks out of its thumbnail
      assert(await js(`(z => z.scrollWidth <= z.clientWidth)(document.getElementById('photos'))`), `photos stick out to the side, ${where}`);
      await screenshot(`field-photos-900-${zoom}`);
      await js(`document.querySelectorAll('#photos button').forEach(b => b.click())`); await waitFor(`!document.getElementById('photos')`, 3000); await inField(''); await screenshot(`field-900-${zoom}`);
    }
    await size(1360, 860, 1);
  };
  // 5d. An agent outside the team, the light theme, a new project.
  const otherFields = async () => {
    // The label above the field has its own background, because the conversation scrolls under it, and the strip beside the label does not block it.
    await click('.chat-row[data-k=artist]'); await state(['planner', 'coder', 'tester']); await waitFor(`document.getElementById('notOnTeam') && ${MEASURED}`, 5000);
    assert.equal(await background('#notOnTeam'), 'rgb(28, 27, 30)', 'background of the note above the field'); assert(await js(`document.getElementById('field').disabled`), 'it is possible to write to an agent who is not on the team');
    assert(await js(`document.getElementById('notOnTeam').getBoundingClientRect().bottom <= document.getElementById('composer').getBoundingClientRect().top`), 'the note overlaps the field');
    assert.deepEqual(await js(`(() => { const n = document.getElementById('notOnTeam').getBoundingClientRect(), f = document.getElementById('composer').getBoundingClientRect(), y = (n.top + n.bottom) / 2; return [f.left + 20, n.left - 10, n.right + 10, f.right - 20, (n.left + n.right) / 2].map(x => document.elementFromPoint(x, y).closest('#list, #notOnTeam').id); })()`), ['list', 'list', 'list', 'list', 'notOnTeam'], 'the strip next to the note blocks the conversation');
    await screenshot('field-not-on-team'); await click('#team-chat'); await state(FOUR); await longConversation();
    nativeTheme.themeSource = 'light'; await sleep(400); assert.equal(await background('#composer'), 'rgb(255, 255, 255)', 'field background in the light theme');
    await scrollUp(40); await waitFor(`document.getElementById('newest')`, 3000); await screenshot('field-light'); await click('#newest'); await waitFor(AT_BOTTOM, 5000); await screenshot('field-light-bottom'); nativeTheme.themeSource = 'dark'; await sleep(400);
    // A new project: the field in the normal flow. It is still the same element, so the project's draft comes back and the field has focus.
    await inField('draft'); await click('#newProject'); await waitFor(`!document.getElementById('composing') && document.querySelector('.blank')`, 3000);
    assert.equal(await js(`document.getElementById('field').value`), '', 'the project draft stayed in the new project');
    assert.equal(await js(`getComputedStyle(document.getElementById('composer').parentElement.parentElement).position`), 'relative', 'the field floats in a new project');
    assert.deepEqual(await js(`(() => { const r = i => document.getElementById(i).getBoundingClientRect(); return [!!document.getElementById('chip'), Math.round(r('composer').right - r('send').right), r('addPhotos').left < r('send').left - 200]; })()`), [false, 12, true], 'new project: no chip, because there is no team yet, and Send stays on the right');
    assert.deepEqual(await recipient(), ['Na przykład: strona o moich roślinach', 'Wiadomość do zespołu'], 'hint in a new project');
    await waitFor(`document.activeElement.id === 'field'`, 3000); await screenshot('field-new-project');
    await js(`document.querySelector('[data-id="${id}"]').click()`); await waitFor(`document.getElementById('composing') && document.querySelector('.entries > li') && document.activeElement.id === 'field'`, 5000);
    assert.equal(await js(`document.getElementById('field').value`), 'draft', 'the project draft did not come back'); await waitFor(`${MEASURED} && ${AT_BOTTOM} && ${ABOVE}`, 5000); await inField('');
  };

  // 6a. The panel and its buttons in the header: the pressed one, agent cards, the card of the one working in its color, the surfaces of Preview and Files.
  const PRESSED = `[...document.querySelectorAll('#panelTabs button')].map(e => e.getAttribute('aria-pressed')).join()`, NAMES = ['Podgląd', 'Zespół', 'Pliki'], captions = () => js(`['preview', 'progress', 'files'].map(k => document.getElementById('tab-' + k).innerText.trim())`);
  // The moving pill passes under the icons, not over them. There are no animations here, so it is pulled left by hand. Returns whether each of the icons lies above it.
  const underIcons = (pill: string, ...icons: string[]) => js<boolean[]>(`(i => { i.style.left = '-200px'; const over = ${JSON.stringify(icons)}.map(x => { const z = document.querySelector(x), b = z.getBoundingClientRect(), stos = document.elementsFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2), where = stos.findIndex(e => z.contains(e)); return stos.includes(i) && where >= 0 && where < stos.indexOf(i); }); i.style.left = ''; return over; })(document.querySelector(${JSON.stringify(pill)}))`);
  const panel = async () => {
    entry({ id: 'p1', t: 'steps', who: 'artist', list: [['reads', 'gra.js'], ['clicks', 'Graj']], now: ['fixes', 'gra.js'], running: true });
    await click('#tab-progress'); await waitFor(`document.querySelectorAll('.station').length === 4`, 3000); await sleep(300);
    assert.deepEqual(await captions(), NAMES); assert.equal(await js(PRESSED), 'false,true,false');
    const steps = await js<string[]>(`[...document.querySelectorAll('.station .rise')].map(e => e.innerText.trim())`); assert(steps.length === 2 && steps.every(x => /^\p{Lu}/u.test(x)), `steps on the card in lower case: ${steps}`);
    assert.deepEqual(await js(`[...document.querySelectorAll('#panelTabs button')].map(e => [e.getAttribute('aria-label'), e.title].join())`), NAMES.map(n => `${n},${n}`)); assert.equal(await js(`document.querySelector('#panel h2').textContent`), 'Zespół projektu');
    const heading = () => js(`(h => [Math.round(h.getBoundingClientRect().height), parseFloat(getComputedStyle(h).borderBottomWidth) > 0, getComputedStyle(h).paddingRight, Math.round(document.getElementById('tab-progress').getBoundingClientRect().height)].join())(document.querySelector('#panel header'))`);
    assert.equal(await heading(), '64,true,136px,32');
    assert.deepEqual(await js(`[...document.querySelectorAll('.station')].map(e => e.classList.contains('working'))`), [false, false, true, false]); assert.equal(await js(`document.querySelectorAll('.station')[2].innerText.split('\\n')[0]`), 'Grafik');
    assert.equal(await js(`getComputedStyle(document.querySelector('.station .agent')).borderTopLeftRadius`), '18px'); assert.equal(await background('.station .agent'), 'rgb(38, 37, 41)'); assert.notEqual(await background('.station.working .agent'), await background('.station:not(.working) .agent'));
    assert.equal(await js(`(k => Math.round(k[1].getBoundingClientRect().top - k[0].getBoundingClientRect().bottom))(document.querySelectorAll('.station'))`), 8, 'gap between cards');
    assert(await js(`[...document.querySelectorAll('.station')].every(e => e.children.length === 1)`), 'the connector between cards should be gone'); assert(await js(`!!document.querySelector('.station.working [title="Ma teraz zadanie"]') && document.querySelector('#team p').textContent === 'Gotowe etapy: 2 z 4' && !!document.getElementById('changeLineup')`));
    assert.match(await js(`document.querySelector('.station.working').innerText`), /pracuje\s+Poprawia gra\.js\s+przeczytano gra\.js\s+kliknięto/i); await screenshot('panel-progress');
    // Both an ordinary card and the card of the one working change under the mouse, and the focus ring fits in the panel.
    for (const n of [3, 2]) {
      const look = () => js(`(c => c.backgroundColor + c.boxShadow)(getComputedStyle(document.querySelectorAll('.station .agent')[${n}]))`), without = await look(), [x, y] = await js<[number, number]>(`(b => [(b.left + b.right) / 2, (b.top + b.bottom) / 2].map(Math.round))(document.querySelectorAll('.station .agent')[${n}].getBoundingClientRect())`);
      w.webContents.sendInputEvent({ type: 'mouseMove', x, y }); await waitFor(`(c => c.backgroundColor + c.boxShadow)(getComputedStyle(document.querySelectorAll('.station .agent')[${n}])) !== ${JSON.stringify(without)}`, 5000); if (n === 3) await screenshot('panel-card-hovered'); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await sleep(100);
    }
    assert(await js(`(() => { const p = document.querySelector('#team').parentElement.getBoundingClientRect(); return [...document.querySelectorAll('.station .agent')].every(e => { const b = e.getBoundingClientRect(); return b.left - 4 >= p.left && b.right + 4 <= p.right; }); })()`), 'the panel cuts off the focus ring of a card');
    await click('#tab-files'); await waitFor(`document.getElementById('files') && ${PRESSED} === 'false,false,true'`, 3000);
    await click('#tab-preview'); await waitFor(`document.getElementById('previewPanel') && ${PRESSED} === 'true,false,false'`, 3000);
    await click('#previewPanel [aria-pressed]', 1); await waitFor(`document.querySelector('#previewPanel [aria-label=Telefon] i')`, 3000); assert.deepEqual(await underIcons('#previewPanel [aria-label=Telefon] i', '#previewPanel [aria-label=Komputer] svg'), [true], 'the width pill in the panel covers the icon'); await click('#previewPanel [aria-pressed]', 0);
    await click('#tab-progress'); await sleep(300); await click('.station .agent', 1); await waitFor(`document.getElementById('profile')`, 3000); await click('#team-chat');
    // Tight: ten agents, the longest name, the narrowest panel, all sizes. The corner with the Windows buttons (146 × 52 window points) stays free.
    const corner = (zoom: number) => js<string[]>(`[...document.querySelectorAll('button, a, input, textarea, [role=tab], [role=separator]')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth - ${146 / zoom} + .5 && b.top < ${52 / zoom}; }).map(e => e.id || e.className)`);
    const inPanel = () => js(`(() => { const p = document.getElementById('panel').getBoundingClientRect(); return [...document.querySelectorAll('#team *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < p.left || b.right > p.right); }).length; })()`);
    const tight = async (where: string, zoom: number, headingHas: string) => {
      await state(TEN.with(2, 'builder').with(1, 'coder')); await click('#team-chat');
      for (const k of ['preview', 'files', 'progress']) { await click(`#tab-${k}`); await waitFor(`document.getElementById('tab-${k}').getAttribute('aria-pressed') === 'true' && document.getElementById('panel')`, 5000); assert.deepEqual(await corner(zoom), [], `${k} under the window buttons, ${where}`); }
      assert.equal(await heading(), headingHas, where); assert.deepEqual(await overflowText(), [], where); assert.equal(await inPanel(), 0, `something sticks out of the panel, ${where}`);
      assert(await js(`(l => { l.scrollTop = 1e6; const ok = l.scrollTop > 0 && document.getElementById('changeLineup').getBoundingClientRect().bottom <= l.getBoundingClientRect().bottom; l.scrollTop = 0; return ok; })(document.querySelector('#team').parentElement)`), `the list of agents does not scroll, ${where}`);
      await screenshot(`panel-10-${where}`);
    };
    await shiftDays(await widthOf('#panel') - 320); assert.equal(await widthOf('#panel'), 320); await tight('320', 1, '64,true,136px,32'); await shiftDays(-120);
    await size(1120, 860, 1); assert.deepEqual(await captions(), NAMES, 'captions in a 1120 window'); await tight('1120', 1, '64,true,136px,32');
    for (const zoom of [1, 1.15, 1.3]) { await size(900, 580, zoom); await waitFor(`!document.getElementById('handle')`, 5000); await sleep(300); assert.deepEqual(await captions(), zoom === 1 ? NAMES : ['', '', ''], `in a narrow header only the icons stay, text ${zoom}`); await tight(`900-${zoom}`, zoom, '48,true,16px,32'); }
    w.setMinimumSize(900, 400); await size(1360, 540, 1); await waitFor(`document.getElementById('handle')`, 5000); await tight('short', 1, '52,true,136px,32'); w.setMinimumSize(900, 580);
    await size(1360, 860, 1); await click('#collapsePanel'); await sleep(300); assert.equal(await js(PRESSED), 'false,false,false'); assert.equal(await js(`document.activeElement.id`), 'tab-progress', 'after closing, focus goes back to the button that opened the panel'); assert.equal((await rectOf('#middle'))[2], 1350);
    // A second click on the same button closes the panel. The dot next to the team has the color of whoever is working.
    await state(FOUR); assert(await js(`document.querySelector('#tab-progress .working-dot').classList.contains('ag-artist')`)); await click('#tab-files'); await waitFor(`document.getElementById('files')`, 3000); await click('#tab-files'); await waitFor(`!document.getElementById('panel')`, 3000); await state(FOUR, { phase: 'idle', holder: null }); assert.equal(await js(`document.querySelectorAll('.working-dot').length`), 0); await state(FOUR);
  };

  // 6b. Whoever has not started in this round is waiting everywhere: in the Progress tab, in the left sidebar and on the agent's card. Block 3 checks the relay bar.
  const round = async () => {
    w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await secondRound(); await click('#tab-progress'); await waitFor(`document.querySelectorAll('.station').length === 4`, 3000);
    const progress = () => js<string[]>(`[...document.querySelectorAll('.station')].map(e => [...e.querySelector('.agent').innerText.split('\\n').filter(x => x.trim()), e.querySelector('.blip').dataset.mood, e.querySelector('.state svg') ? 'tick' : '-', e.querySelector('.agent').getAttribute('aria-label').split('.')[0]].join('|').replace(/\\d+ s/, 'N s'))`);
    const left = () => js<string[]>(`[...document.querySelectorAll('.chat-row')].map(e => [e.querySelector('small').textContent, e.querySelector('.blip').dataset.mood, e.querySelector('.text-good') ? 'tick' : '-', e.getAttribute('aria-label').split('.')[0], e.getAttribute('aria-description')].join('|'))`);
    assert.deepEqual((await progress()).map(x => x.replace('1 min N s', '1 min 1 s')), ['Planista|Praca oddana|1 min 1 s|Opus 5.6|done|tick|Planista, gotowe', 'Programista|pracuje|Poprawia gra.js|N s|Opus 5.6|writes|-|Programista, pracuje', 'Grafik|czeka|Czeka na zadanie|waiting|-|Grafik, czeka', 'Tester|czeka|Czeka na zadanie|waiting|-|Tester, czeka']);
    assert.deepEqual(await left(), ['Praca oddana|done|tick|Planista, gotowe|Praca oddana', 'Poprawia gra.js|writes|-|Programista, pracuje|Poprawia gra.js', 'Czeka na zadanie|waiting|-|Grafik, czeka|Czeka na zadanie', 'Czeka na zadanie|waiting|-|Tester, czeka|Czeka na zadanie']); await screenshot('round-2');
    const tab = async (k: AgentKey) => { await click(`.chat-row[data-k=${k}]`); await waitFor(`document.querySelector('#profile.ag-${k}')`, 3000); return js<string>(`[...document.querySelectorAll('#profile dt')].map(d => d.textContent + ': ' + d.nextElementSibling.textContent).join(', ') + ', ' + document.querySelector('#profile .blip').dataset.mood + ', ' + document.querySelector('#middle header .blip').dataset.mood`); };
    assert.equal(await tab('artist'), 'Teraz: Czeka na zadanie, Model: Opus 5.6, waiting, waiting'); assert.equal(await tab('planner'), 'Teraz: Praca oddana, Czas pracy: 1 min 1 s, Model: Opus 5.6, done, done');
    // Only someone whose stage is counted has the word "gotowe" on the card in Progress; otherwise the cards contradict the counter above them.
    // Fixes after the Tester are still the same round: the engine rolls back `finished`, but the Artist and the Tester have already worked, so they keep their sentence and time. After handing over the task the Planner is "waiting" in the engine, while the window says it is done.
    const finished = (...now: ActivityCode): AgentState => ({ state: 'finished', now, time: 61000 }), working: AgentState = { state: 'working', now: ['fixes', 'gra.js'], from: Date.now() - 5000, time: 0 }, planner: AgentState = { state: 'waiting', now: ['handedTask', 'coder'], time: 61000 };
    const bar = () => js<string[]>(`[...document.querySelectorAll('#relay .relay-stop')].map(p => [p.classList.contains('waiting'), p.querySelector('.blip').dataset.mood, p.getAttribute('aria-label').split('.')[0]].join('|'))`), fixRounds = async (o: Partial<ProjectState>) => { await click('#team-chat'); await state(FOUR, { isFix: true, chat: null, ...o }); };
    const AFTER_ARTIST = 'Praca przekazana Testerowi', AFTER_TESTER = 'Poprawka odesłana Programiście', PLANNER = 'Zadanie przekazane Programiście';
    await fixRounds({ holder: 'coder', finished: ['planner'], agents: { planner, coder: working, artist: finished('handedWork', 'tester'), tester: finished('sentBack', 'coder') } });
    assert.deepEqual((await progress()).map(x => x.replace('1 min N s', '1 min 1 s')), [`Planista|${PLANNER}|1 min 1 s|Opus 5.6|done|tick|Planista, gotowe`, 'Programista|pracuje|Poprawia gra.js|N s|Opus 5.6|writes|-|Programista, pracuje', `Grafik|${AFTER_ARTIST}|1 min 1 s|Opus 5.6|done|-|Grafik, ${AFTER_ARTIST}`, `Tester|${AFTER_TESTER}|1 min 1 s|Sonnet 5.6|done|-|Tester, ${AFTER_TESTER}`], 'Programista poprawia'); assert.equal(await js(`document.querySelector('#team p').textContent`), 'Gotowe etapy: 1 z 4');
    assert.deepEqual(await left(), [`${PLANNER}|done|tick|Planista, gotowe|${PLANNER}`, 'Poprawia gra.js|writes|-|Programista, pracuje|Poprawia gra.js', `${AFTER_ARTIST}|done|-|Grafik, gotowe|${AFTER_ARTIST}`, `${AFTER_TESTER}|done|-|Tester, gotowe|${AFTER_TESTER}`]);
    assert.deepEqual(await bar(), ['false|done|Planista, gotowe', 'false|writes|Programista, pracuje', 'false|done|Grafik, gotowe', 'false|done|Tester, gotowe']); await screenshot('fixRounds'); assert.match(await tab('planner'), /, done, done$/, 'mood of the Planner on its card'); assert.equal(await tab('artist'), `Teraz: ${AFTER_ARTIST}, Czas pracy: 1 min 1 s, Model: Opus 5.6, done, done`);
    await fixRounds({ holder: 'tester', finished: ['planner', 'coder'], agents: { planner, coder: finished('handedWork', 'tester'), artist: finished('handedWork', 'tester'), tester: working } });
    assert.deepEqual(await bar(), ['false|done|Planista, gotowe', 'false|done|Programista, gotowe', 'false|done|Grafik, gotowe', 'false|writes|Tester, pracuje'], 'Tester sprawdza ponownie'); assert.match((await progress())[2]!, /^Grafik\|Praca przekazana Testerowi\|1 min/);
    // After a direct request to the Coder only it and the Tester are in the round. The Artist takes no part in it, so it waits for nothing: what it did before stays.
    await fixRounds({ chat: 'coder', holder: 'coder', finished: ['planner'], agents: { planner, coder: working, artist: finished('handedWork', 'tester'), tester: finished('sentBack', 'coder') } });
    assert.deepEqual(await bar(), ['false|done|Planista, gotowe', 'false|writes|Programista, pracuje', 'false|done|Grafik, gotowe', 'false|done|Tester, gotowe'], 'fixes after a direct request'); assert.deepEqual((await progress()).slice(2).map(x => x.replace('1 min N s', '1 min 1 s')), [`Grafik|${AFTER_ARTIST}|1 min 1 s|Opus 5.6|done|-|Grafik, ${AFTER_ARTIST}`, `Tester|${AFTER_TESTER}|1 min 1 s|Sonnet 5.6|done|-|Tester, ${AFTER_TESTER}`]);
    // Until the Tester starts it is waiting, although it remembers the previous round. So is an agent outside the round that has not done anything yet.
    await fixRounds({ isFix: false, chat: 'coder', holder: 'coder', finished: ['planner'], agents: { planner, coder: working, artist: { state: 'waiting', now: ['awaitingTask'], time: 0 }, tester: finished('approved') } });
    assert.deepEqual((await bar()).slice(2), ['true|waiting|Grafik, czeka', 'true|waiting|Tester, czeka'], 'direct request, before the Tester');
    // When everything is finished and nothing is going on, everyone is still done and has their time. An agent no longer on the team does not wait for a task.
    await state(FOUR, { phase: 'idle', holder: null, finished: FOUR, agents: Object.fromEntries(FOUR.map(k => [k, { state: 'finished', now: ['finishedWork'], time: 61000 }])) });
    assert((await progress()).every(x => /Praca oddana\|1 min .* s\|\w+ [\d.]+\|done\|tick/.test(x)), JSON.stringify(await progress())); assert((await left()).every(x => x.startsWith('Praca oddana|done|tick'))); assert.equal(await tab('artist'), 'Teraz: Praca oddana, Czas pracy: 1 min 1 s, Model: Opus 5.6, done, done');
    await state(['planner', 'coder'], { holder: 'coder', finished: ['planner'], agents: Object.fromEntries(FOUR.map(k => [k, { state: 'finished', now: ['finishedWork'], time: 61000 }])) }); assert.match(await js(`document.getElementById('profile').innerText`), /Praca oddana/, 'agent who is not on the team');
    // The Planner in a project without a team has no relay, so it stays as the engine says, together with the time.
    await click('#team-chat'); await state(['planner'], { phase: 'idle', holder: null, finished: [], agents: { planner: { state: 'waiting', now: ['waiting'], time: 61000 } } }); assert.match(await js(`document.querySelector('.station').innerText`), /Czeka na Twoją wiadomość\s+1 min 1 s/);
    await state(['planner'], { phase: 'idle', holder: null, finished: [], agents: { planner: finished('answered') } }); assert.match((await progress())[0]!, /^Planista\|gotowe\|Odpowiedź wysłana\|1 min .*\|Planista, gotowe$/, 'the only agent still has the word "gotowe"');
    await state(FOUR); await click('#collapsePanel'); await sleep(300);
  };

  // 6c. Screenshots of the three tabs in both themes, with real files in the project folder.
  const tabsScenario = async () => {
    const f = path.join(process.argv.find(a => a.startsWith('--root='))!.slice(7), 'projekty', id); fs.mkdirSync(path.join(f, 'obrazki'), { recursive: true });
    fs.writeFileSync(path.join(f, 'index.html'), '<!doctype html><meta charset="utf-8"><title>Kot w porcie</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#f4d7a6;font:700 64px system-ui;color:#2b2140">Kot w porcie</body>'); fs.writeFileSync(path.join(f, 'gra.js'), '// gra\n'.repeat(200)); fs.writeFileSync(path.join(f, 'styl.css'), 'body{}'); fs.writeFileSync(path.join(f, 'obrazki', 'szalik.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#e0452b"/></svg>');
    entry({ id: 'z1', t: 'handover', from: 'coder', to: 'artist', title: 'Rudy kot', description: 'Kot ma nowy kolor.', points: [], files: [{ file: 'gra.js', how: 'modified' }, { file: 'obrazki/szalik.svg', how: 'created' }] }); entry({ id: 'z2', t: 'steps', who: 'artist', list: [['reads', 'gra.js'], ['clicks', 'Graj'], ['screen']], now: ['fixes', 'rysunki.js'], running: true });
    await size(1440, 900, 1); await click('#tab-progress'); await waitFor(`document.getElementById('team')`, 5000);
    for (const theme of ['dark', 'light'] as const) {
      nativeTheme.themeSource = theme; await sleep(400);
      await click('#tab-files'); await waitFor(`document.querySelectorAll('#files li').length === 4`, 5000); await sleep(300); assert.deepEqual(await js(`[...document.querySelectorAll('#files .badge')].map(e => e.textContent)`), ['nowy', 'zmieniony'].sort((a, b) => b.localeCompare(a))); await screenshot(`tab-files-${theme}`);
      await click('#tab-preview'); await waitFor(`document.querySelector('#previewPanel iframe')`, 5000); await sleep(900);
      assert.deepEqual(await js(`(() => { const r = document.querySelector('#previewPanel iframe').parentElement, b = r.getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return [getComputedStyle(r).borderTopLeftRadius, Math.round(b.left - p.left), Math.round(p.right - b.right), Math.round(p.bottom - b.bottom)]; })()`), ['18px', 16, 16, 16], 'preview frame'); await screenshot(`tab-preview-${theme}`);
      await click('#tab-progress'); await waitFor(`document.getElementById('team')`, 3000); await sleep(300); await screenshot(`tab-progress-${theme}`);
    }
    nativeTheme.themeSource = 'dark'; await size(1360, 860, 1); await click('#collapsePanel'); await sleep(300);
  };

  // 7. The smallest window and the biggest text, both themes: the conversation has at least half of the island, the left sidebar stays, nothing sticks out.
  const theme = async (m: 'light' | 'dark') => { nativeTheme.themeSource = m; await waitFor(`matchMedia('(prefers-color-scheme:${m})').matches`, 5000); await frames(); await sleep(150); };
  const narrow = async () => {
    for (const m of ['dark', 'light'] as const) { await theme(m); for (const zoom of [1, 1.15, 1.3]) {
      const where = `900×580, ${m}, text ${zoom}`; await size(900, 580, zoom); await state(TEN); await waitFor(`${MEASURED} && ${AT_BOTTOM} && ${ABOVE}`, 5000);
      const [island, idle, side] = await js<[number, number, number]>(`[document.getElementById('middle').clientHeight, document.getElementById('composer').getBoundingClientRect().top - document.getElementById('list').getBoundingClientRect().top, document.getElementById('projects').getBoundingClientRect().width]`);
      console.log(`${where}: conversation ${Math.round(idle)} z ${island}, left column ${Math.round(side)}`);
      assert(idle >= island / 2, `the conversation has ${Math.round(idle)} z ${island} points, ${where}`); assert(side >= 200, `the left column has ${side}, ${where}`); assert.deepEqual(await overflowText(), [], where); assert(await cornerFree(), `something clickable under the window buttons, ${where}`);
      await screenshot(`tight-${m}-${zoom}`);
    } }
    await size(1360, 860, 1); await state(FOUR); assert.equal(await js(`getComputedStyle(document.body).backgroundColor`), 'rgb(239, 237, 243)'); await screenshot('light'); await theme('dark');
  };

  // 8. A former agent: it has a name instead of a key and keeps its state icon under the mouse, because it has no pencil.
  const former = async () => {
    await state(TEN, { finished: ['planner', 'builder', 'w-a'] });
    const icon = async (k: AgentKey) => { const [x, y] = await js<[number, number]>(`(e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + 60, (b.top + b.bottom) / 2].map(Math.round); })(document.querySelector('.chat-row[data-k=${k}]'))`); w.webContents.sendInputEvent({ type: 'mouseMove', x, y }); await waitFor(`document.querySelector('.chat-row[data-k=${k}]').matches(':hover')`, 5000); return js(`getComputedStyle(document.querySelector('.chat-row[data-k=${k}] .text-good')).visibility`); };
    assert.equal(await icon('planner'), 'hidden', 'the pencil overlaps the state mark'); assert.equal(await icon('w-a'), 'visible', 'the state mark of a former agent disappears under the mouse');
    await click('.chat-row[data-k=w-a]'); await waitFor(`document.querySelector('#profile.ag-w-a')`, 3000); await js(`document.querySelector('.chat-row[data-k=w-a]').focus()`); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640 }); await waitFor(`!document.querySelector('.chat-row:hover')`, 5000);
    assert.equal(await js(`getComputedStyle(document.querySelector('.chat-row[data-k=w-a] .text-good')).visibility`), 'visible', 'the state mark of a former agent disappears on focus');
    assert.equal(await js(`document.getElementById('list').getAttribute('aria-label')`), 'Otwórz rozmowę: Dawny agent'); await click('#team-chat');
    entry({ id: 'o1', t: 'private', who: 'w-a', text: 'Dodaj muzykę' }); await waitFor(`document.querySelector('[data-id=o1]')`, 3000); assert.match(await js(`document.querySelector('[data-id=o1]').innerText`), /^\s*Napisano Dawnemu agentowi:/);
    await state(TEN, { agents: { planner: { state: 'finished', now: ['handedWork', 'w-a'], time: 61000 } } }); assert.equal(await js(`document.querySelector('.chat-row[data-k=planner] small').textContent`), 'Praca przekazana Dawnemu agentowi');
  };
  // 9. The team proposal: a switched off agent has a dimmed face, while its name and description stay readable. Contrast is counted together with transparency.
  const proposal = async () => {
    entry({ id: 'q1', t: 'team', who: 'planner', plan: ['Mała gra', 'Runda trwa minutę'], stages: [{ role: 'coder' }, { role: 'artist', option: true, enabled: false }, { role: 'tester', option: true, enabled: false }] });
    await waitFor(`document.querySelector('[data-id=q1] .primary + .link')`, 3000); await click('[data-id=q1] .primary + .link'); await waitFor(`document.querySelectorAll('[data-id=q1] .lineup li').length === 4`, 3000);
    const contrasts = () => js<[name: string, contrast: number][]>(`(() => { const rgb = c => c.match(/[\\d.]+/g).map(Number), J = c => c.slice(0, 3).map(x => x / 255).map(x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0), tab = document.querySelector('[data-id=q1] .card'), background = rgb(getComputedStyle(tab).backgroundColor);
      return [...tab.querySelectorAll('.lineup li')].flatMap(li => [...li.querySelectorAll('b, .text-quiet')].map(e => { let a = 1; for (let x = e; x !== tab; x = x.parentElement) a *= getComputedStyle(x).opacity; const [p, q] = [J(rgb(getComputedStyle(e).color).slice(0, 3).map((c, i) => c * a + background[i] * (1 - a))), J(background)].sort((m, n) => n - m); return [e.textContent.slice(0, 24), Number(((p + .05) / (q + .05)).toFixed(2))]; })); })()`);
    for (const m of ['dark', 'light'] as const) { await theme(m); const k = await contrasts(); console.log('proposal', m, k.map(x => x.join(' ')).join(', ')); assert.equal(k.length, 8); assert.deepEqual(k.filter(([, x]) => x < 4.5), [], `unreadable switched off agent, ${m}`); await screenshot(`proposal-${m}`); }
    assert.deepEqual(await js(`[...document.querySelectorAll('[data-id=q1] .lineup li')].map(li => getComputedStyle(li.querySelector('.blip').parentElement).opacity)`), ['1', '1', '0.45', '0.45'], 'face of a switched off agent'); await theme('dark');
  };
  // 10. Hidden radio inputs in the settings: focus from the keyboard scrolls the content of the section, not the whole window.
  const radios = async () => {
    await size(900, 580, 1.3); await click('#showSettings'); await waitFor(`document.getElementById('settings')`, 3000); const bad: string[] = [];
    for (const d of ['general', 'look', 'team', 'agent']) {
      await click(`#settingsNav [data-section=${d === 'agent' ? 'team' : d}]`); if (d === 'agent') { await click('#agents [data-k=artist]'); await waitFor(`document.getElementById('agent')`, 3000); } await sleep(200);
      bad.push(...await js<string[]>(`(() => { const radios = [...document.querySelectorAll('#settings [type=radio]')], poza = radios.filter(e => e.offsetParent !== e.closest('label')).map(e => '${d}: ' + e.name + ' ' + e.value + ' lies outside its label');
        for (const e of [...radios, ...radios.toReversed()]) { e.focus({ focusVisible: true }); for (const x of document.querySelectorAll('html, body, #root, #window, #sidebar, .side-pane, #middle, #settings')) if (x.scrollTop || x.scrollLeft) { poza.push('${d}: ' + e.name + ' ' + e.value + ' moves ' + (x.id || x.tagName) + ' by ' + x.scrollTop); x.scrollTop = x.scrollLeft = 0; } } return poza; })()`));
    }
    assert.deepEqual(bad, []); await click('#closeSettings'); await waitFor(`!document.getElementById('settings')`, 3000); await size(1360, 860, 1);
  };

  // 11. Dragging the window. Windows considers only the rectangles of visible elements in their order, not what lies on top: the conversation header takes the clicks of everything above it that has no no-drag of its own. click() and elementFromPoint do not see this.
  const dragging = async () => {
    const REGION = `const reg = e => { const s = getComputedStyle(e); return s.getPropertyValue('-webkit-app-region') || s.getPropertyValue('app-region'); }, obszary = [...document.querySelectorAll('body *')].filter(e => !e.ownerSVGElement && getComputedStyle(e).visibility === 'visible' && !['inline', 'contents'].includes(getComputedStyle(e).display)).map(e => [reg(e), e.getBoundingClientRect()]).filter(([r]) => r === 'drag' || r === 'no-drag'), przeciaga = (x, y) => obszary.reduce((d, [r, b]) => (x >= b.left && x < b.right && y >= b.top && y < b.bottom ? r === 'drag' : d), false), siatka = b => [.04, .27, .5, .73, .96].flatMap(i => [.04, .27, .5, .73, .96].map(j => [b.left + b.width * i, b.top + b.height * j]));`;
    const check = async (where: string, topElements: string[], handle: string) => {
      const [regions, dead, idle] = await js<[regions: string[], dead: string[], idle: number]>(`(() => { ${REGION} const zle = [...document.querySelectorAll('button, a, input, textarea, iframe, [role=tab], [role=menuitem], [role=separator]')].map(e => [e, siatka(e.getBoundingClientRect()).filter(([x, y]) => { const z = document.elementFromPoint(x, y); return z && (z === e || e.contains(z)) && przeciaga(x, y); }).length]).filter(([, n]) => n);
        const h = document.querySelector(${JSON.stringify(handle)}); return [${JSON.stringify(topElements)}.map(s => reg(document.querySelector(s))), zle.map(([e, n]) => (e.id || e.getAttribute('aria-label') || e.innerText || e.tagName) + ' ' + n + '/25'), siatka(h.getBoundingClientRect()).filter(([x, y]) => !document.elementFromPoint(x, y)?.closest('button, a, input, [role=dialog]:not(#settings)') && przeciaga(x, y)).length]; })()`);
      console.log(`${where}: dead [${dead.join(', ')}], by the header ${idle}/25`); assert.deepEqual(dead, [], `dead clicks, ${where}`); assert.deepEqual(regions, topElements.map(() => 'no-drag'), `no-drag is missing, ${where}`); assert(idle >= 5, `there is nothing to drag the window by, ${where}`);
    };
    const f = path.join(process.argv.find(a => a.startsWith('--root='))!.slice(7), 'projekty', id); fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, 'index.html'), '<!doctype html><title>x</title><h1>Kot w porcie</h1>');
    const esc = async (disappears: string) => { for (const type of ['keyDown', 'keyUp'] as const) w.webContents.sendInputEvent({ type, keyCode: 'Escape' }); await waitFor(`!document.querySelector('${disappears}')`, 3000); await sleep(200); };
    await check('conversation', [], '#middle header'); await menu(0); await sleep(200); await check('project menu', ['#menu'], '#middle header'); await esc('#menu');
    await click('#showSettings'); await waitFor(`document.getElementById('settings')`, 3000); await click('#settingsNav [data-section=team]'); await sleep(200); await click('#agents [data-k=artist]'); await waitFor(`document.getElementById('backToAgents')`, 3000); await check('agent settings', [], '#settings > .drag-region'); await click('#closeSettings'); await waitFor(`!document.getElementById('settings')`, 3000);
    await click('#tab-progress'); await waitFor(`document.getElementById('handle')`, 3000); await sleep(300); await check('panel on the side', ['#panel', '#handle'], '#panel header'); await click('#collapsePanel'); await waitFor(`!document.getElementById('panel')`, 3000);
    await size(1000, 700, 1); await click('#tab-preview'); await waitFor(`document.querySelector('#previewPanel iframe')`, 5000); await sleep(300); await check('panel on top', ['#panel'], '#middle header');
    await click('#previewPanel [aria-label="Powiększ"]'); await waitFor(`document.querySelector('#preview iframe')`, 5000); await sleep(400); await check('preview in the whole window', ['#preview'], '#preview > header'); await click('#phone'); await waitFor(`document.querySelector('#phone i')`, 3000); assert.deepEqual(await underIcons('#phone i', '#computer svg'), [true], 'the width pill in the preview covers the icon'); await click('#back'); await waitFor(`!document.getElementById('preview')`, 3000);
    await size(900, 580, 1); await state(TEN, { phase: 'idle', holder: null, finished: TEN }); await click('#tab-progress'); await waitFor(`document.querySelector('#changeLineup:enabled')`, 3000); await click('#changeLineup'); await waitFor(`document.querySelector('[role=dialog]')`, 3000); await sleep(300); await check('Zmień zespół', ['[role=dialog]'], '#middle header'); await esc('[role=dialog]');
    await click('#collapsePanel'); await size(1360, 860, 1); await click('#showSettings'); await waitFor(`document.getElementById('settings')`, 3000); await click('#settingsNav [data-section=o]'); await sleep(200); await click('#showIntroduction'); await waitFor(`document.getElementById('next')`, 3000); await sleep(300); await check('introduction', [], '#intro'); await click('#next'); await waitFor(`document.getElementById('getStarted')`, 20000); await sleep(300); await check('introduction, step 2', [], '#intro'); await click('#getStarted'); await waitFor(`!document.getElementById('intro')`, 3000);
  };
  // 12. "New project" and the Windows buttons. Light theme: the button is white like an island, and the window buttons are readable also under the overlay of an open dialog.
  const buttons = async () => {
    const titleBars: TitleBarOverlayOptions[] = [], real = w.setTitleBarOverlay; w.setTitleBarOverlay = b => { titleBars.push(b); return real.call(w, b); };
    const buttonLook = async () => { await sleep(300); return js(`(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.borderTopLeftRadius, s.height].join('|'); })(document.getElementById('newProject'))`); }, byMouse = async (type: 'mouseDown' | 'mouseMove' | 'mouseUp', o: Partial<MouseInputEvent> = {}) => { const [l, g, p, d] = await rectOf('#newProject'); w.webContents.sendInputEvent({ type, x: (l + p) >> 1, y: (g + d) >> 1, ...o }); };
    for (const [m, calm, symbol] of [['light', 'rgb(255, 255, 255)|999px|38px', '#1b1a1f'], ['dark', 'rgba(255, 255, 255, 0.055)|999px|38px', '#a9a6ae']] as const) {
      await theme(m); assert.equal(await buttonLook(), calm, `"New project", ${m}`); assert.equal(titleBars.at(-1)?.symbolColor, symbol, `Windows buttons, ${m}`);
      await byMouse('mouseMove'); await waitFor(`document.querySelector('#newProject:hover')`, 5000); const under = await buttonLook(); await byMouse('mouseDown', { button: 'left', clickCount: 1 }); const pressed = await buttonLook(); await screenshot(`new-pressed-${m}`); w.webContents.sendInputEvent({ type: 'mouseMove', x: 640, y: 640, modifiers: ['leftButtonDown' as string as 'leftbuttondown'] }); w.webContents.sendInputEvent({ type: 'mouseUp', x: 640, y: 640, button: 'left', clickCount: 1 }); await waitFor(`!document.querySelector('#newProject:hover')`, 5000);
      console.log('created', m, calm, under, pressed); assert.notEqual(under, calm, `hover state, ${m}`); if (m === 'light') assert.notEqual(pressed, under, 'pressed state');
    }
    delete (w as Partial<typeof w>).setTitleBarOverlay;
  };

  const PARTS = [[layout, leftSidebar, relay, recipients], [bubbles, agentCard, field, otherFields, round, tabsScenario], [smallField], [barMode, panel], [narrow, former, proposal, radios, dragging, buttons]], nr = process.argv.find(a => a.startsWith('--part='))?.slice(7) as string | number | undefined as number | undefined;
  assert(nr === undefined || PARTS[nr - 1], `there is no part ${nr}`);
  for (const block of nr === undefined ? PARTS.flat() : PARTS[nr - 1]!) { const from = Date.now(); await state(FOUR); await block(); console.log(`OK ${block.name}, ${Math.round((Date.now() - from) / 1000)} s`); }
};
