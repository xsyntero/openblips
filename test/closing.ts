// Closing the window during work: it asks, "Stay" does not interrupt, "Close" saves the work for resuming. Run with --visible instead of --hidden.
import { dialog, type BaseWindow, type MessageBoxSyncOptions } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import type { Driver } from './driver.ts'; import type { SavedConversation } from '../src/shared/conversation.ts';
export default async ({ w, waitFor, sendMessage, sleep, js }: Driver) => {
  let answer = 1, questions: string[] = []; dialog.showMessageBoxSync = (_o: BaseWindow | MessageBoxSyncOptions, d?: MessageBoxSyncOptions) => { questions.push(d!.message); return answer; };
  await sendMessage('Strona dla kawiarni Mokka'); await waitFor(`!document.getElementById('stop').hidden`, 20000); await sleep(1500);
  w.close(); await sleep(500); console.log('Stay → window:', !w.isDestroyed(), 'phase:', await js(`document.getElementById('stopText').textContent`), questions);
  const k = process.argv.find(a => a.startsWith('--root='))!.slice(7);
  process.on('exit', () => { const r = path.join(k, 'rozmowy'), d: SavedConversation = JSON.parse(fs.readFileSync(path.join(r, fs.readdirSync(r)[0]!), 'utf8')); console.log('Close → saved phase:', d.state.phase, 'step:', !!d.step, 'questions:', questions.length); });
  answer = 0; w.close(); await sleep(3000);
};
