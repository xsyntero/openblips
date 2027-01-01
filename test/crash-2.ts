// After a crash: the projects are back, Resume finishes the building, the second project asks again. Then a normal close of the window during work.
import type { Driver } from './driver.ts';
export default async ({ w, js, screenshot, waitFor, click, phase, sleep }: Driver) => {
  const list = () => js(`[...document.querySelectorAll('.project-row')].map(b => b.innerText.replace(/\\n/g, ' | '))`), open = (t: string) => js(`[...document.querySelectorAll('.project-row')].find(b => /${t}/i.test(b.dataset.id)).click()`);
  console.log('AFTER COMING BACK', await list()); await open('wizyt'); await sleep(400); await screenshot('after-return');
  await click('#stop'); await sleep(500); await open('odlicz'); await sleep(400); await click('#stop');
  await waitFor(`document.querySelector('.card form')`, 60000); await screenshot('second-asks-again');
  await open('wizyt'); await waitFor(`document.querySelector('.final')`, 400000); await phase('idle'); await sleep(500); await screenshot('finished'); console.log('AT THE END', await list());
  w.close(); await sleep(3000);
};
