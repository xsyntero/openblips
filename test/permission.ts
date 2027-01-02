// Permission to go outside the project folder: first a refusal, then consent. A new project at the end.
import path from 'node:path';
import type { Driver } from './driver.ts';
export default async ({ js, screenshot, waitFor, sendMessage, click, phase, sleep }: Driver) => {
  const request = `Bez pytań i bez budowania czegokolwiek: przeczytaj plik ${path.join(import.meta.dirname, '..', 'package.json').replaceAll('\\', '/')} i odpisz mi tylko, jaką wersję ma electron.`;
  await sendMessage(request);
  await waitFor(`document.querySelector('.permission:not(.answered)')`, 60000); await sleep(500); await screenshot('permission');
  await click('.permission .btn', 1); await phase('idle'); await sleep(500); await screenshot('refusal');
  console.log('REFUSED:', await js(`[...document.querySelectorAll('li[data-t=message] .selectable')].map(x => x.innerText).join(' | ')`));
  await sendMessage('Teraz pozwalam. Spróbuj jeszcze raz.');
  await waitFor(`document.querySelector('.permission:not(.answered)')`, 60000); await click('.permission:not(.answered) .btn', 0); await phase('idle'); await sleep(500); await screenshot('permission-given');
  console.log('ALLOWED:', await js(`[...document.querySelectorAll('li[data-t=message] .selectable')].at(-1).innerText`));
  await click('#newProject'); await sleep(300); await screenshot('new-project');
};
