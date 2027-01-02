// The window alone, without Claude: scrolling, a limit, an error, no sign-in.
import type { Driver } from './driver.ts'; import type { NewEntry, ProjectState } from '../src/shared/conversation.ts'; import type { WindowEvents } from '../src/shared/ipc.ts';
export default async ({ w, js, screenshot, sleep, click }: Driver) => {
  const s = <K extends keyof WindowEvents>(t: K, d: Partial<WindowEvents[K]>) => w.webContents.send('event', t, d, null), bottom = () => js(`(() => { const l = document.getElementById('list'); return Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); })()`);
  const state = (o: Partial<ProjectState> = {}) => s('state', { phase: 'work', name: 'Test', lineup: ['planner', 'builder', 'tester'], agents: { planner: { state: 'working', now: 'Typing' }, builder: { state: 'waiting', now: 'x' }, tester: { state: 'waiting', now: 'x' } }, holder: 'planner', finished: [], ...o });
  let n = 0; const entry = (d: NewEntry) => s('entry', { id: `t${++n}`, time: Date.now(), ...d });
  state(); s('thinking', 'planner');
  for (let i = 0; i < 12; i++) { entry({ t: 'message', who: 'planner', text: `Wiadomość ${i} `.repeat(12) }); await sleep(120); }
  await sleep(1500); console.log('from the bottom after a series:', await bottom());
  entry({ t: 'steps', who: 'planner', list: ['a'], now: '', running: false }); entry({ t: 'message', who: 'planner', text: 'Ostatnia wiadomość' }); s('thinking', null); state({ phase: 'idle' });
  await sleep(1500); console.log('from the bottom after the end:', await bottom());
  entry({ t: 'limit', when: Date.now() / 1000 + 7200 }); state({ phase: 'limit' }); await sleep(1200); console.log('from the bottom, limit:', await bottom()); await screenshot('limit');
  entry({ t: 'error', text: 'Brak połączenia z internetem.' }); state({ phase: 'error' }); await sleep(1200); console.log('from the bottom, error:', await bottom());
  await js(`document.getElementById('list').scrollTop = 0; document.getElementById('list').dispatchEvent(new WheelEvent('wheel', { bubbles: true }))`); await sleep(200);
  entry({ t: 'message', who: 'planner', text: 'Nowa, gdy ktoś czyta wyżej' }); await sleep(800); console.log('reading above, scrollTop:', await js(`document.getElementById('list').scrollTop`), 'button:', await js(`!!document.getElementById('newest')`));
  await click('#newest'); await sleep(1200); console.log('after "Newest":', await bottom());
};
