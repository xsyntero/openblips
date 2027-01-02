// Unsent text and attachments stay when the user clicks the project that is already open, looks at another one or at the preview. Without Claude. Data: node test/project-list-data.ts <root>
import assert from 'node:assert/strict'; import type { Driver } from './driver.ts';
export default async ({ js, sleep, click, waitFor }: Driver) => {
  const field = () => js<string>(`document.getElementById('field').value`), write = (t: string) => js(`document.getElementById('field').value = ${JSON.stringify(t)}; 0`), attached = () => js<number>(`document.querySelectorAll('#photos li').length`), row = async (i: number) => { await click('.project-row', i); await sleep(400); };
  const attach = async () => { await js(`(() => { const i = document.getElementById('photoInput'), d = new DataTransfer(); d.items.add(new File(['a;b'], 'lista.csv', { type: 'text/csv' })); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); })()`); await waitFor(`document.querySelectorAll('#photos li').length === 1`, 5000); };
  await row(0); await write('szkic pierwszego'); await attach();
  await row(0); assert.equal(await field(), 'szkic pierwszego', 'a click on the open project'); assert.equal(await attached(), 1);
  await row(0); await row(0); assert.equal(await field(), 'szkic pierwszego', 'several clicks'); assert.equal(await attached(), 1);
  await row(1); assert.equal(await field(), '', 'another project has its own field'); assert.equal(await attached(), 0); await write('szkic drugiego');
  await row(0); assert.equal(await field(), 'szkic pierwszego', 'back in the first one'); assert.equal(await attached(), 1); await row(1); assert.equal(await field(), 'szkic drugiego');
  // Text that was deleted or sent does not come back.
  await write(''); await row(1); assert.equal(await field(), '', 'deleted text');
  await click('#newProject'); await sleep(400); await write('nowy pomysł'); await click('#newProject'); await sleep(400); assert.equal(await field(), 'nowy pomysł', 'the button of a new project on its own screen');
  await row(0); await click('#newProject'); await sleep(400); assert.equal(await field(), 'nowy pomysł');
};
