// Closing the window during work, with real Claude: it asks, "Keep it open" does not interrupt, "Stop and close" saves the work for resuming. The window closes after the last line, so the rest is printed on exit. Options: --closing
import fs from 'node:fs'; import path from 'node:path';
import type { Driver } from './driver.ts'; import type { SavedConversation } from '../src/shared/conversation.ts';
export default async ({ w, waitFor, sendMessage, sleep, js, click, screenshot }: Driver) => {
  await sendMessage('Strona dla kawiarni Mokka'); await waitFor(`!document.getElementById('stop').hidden`, 20000); await sleep(1500);
  w.close(); await waitFor(`document.querySelector('#closingAsks[open]')`, 3000); await screenshot('question'); await click('#closingStay'); await sleep(500); console.log('Keep it open → window:', !w.isDestroyed(), 'question:', await js(`!!document.getElementById('closingAsks')`), 'phase:', await js(`document.getElementById('stopText').textContent`));
  const k = process.argv.find(a => a.startsWith('--root='))!.slice(7);
  process.on('exit', () => { const r = path.join(k, 'rozmowy'), d: SavedConversation = JSON.parse(fs.readFileSync(path.join(r, fs.readdirSync(r)[0]!), 'utf8')); console.log('Stop and close → window:', !w.isDestroyed(), 'saved phase:', d.state.phase, 'step:', !!d.step); });
  w.close(); await waitFor(`document.querySelector('#closingAsks[open]')`, 3000); await click('#closingStop'); await sleep(3000);
};
