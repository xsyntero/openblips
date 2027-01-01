// The team's supply cabinet: icons, fonts and effects bundled with the app. No internet, keys or accounts.
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const Z = path.join(import.meta.dirname, 'assets'), FONTS = path.join(Z, 'fonts');
export const FONT_LIST = JSON.parse(fs.readFileSync(path.join(FONTS, 'index.json'), 'utf8'));
let icons;
/** Searches by English words: the whole name first, then a part of the name, and keywords last. */
export function findIcons(word, count = 4) {
  icons ??= Object.entries(JSON.parse(fs.readFileSync(path.join(Z, 'icons.json'), 'utf8')));
  const c = word.toLowerCase().trim().split(/[\s_-]+/).filter(Boolean); if (!c.length) return [];
  const points = ([n, [, tags]]) => { const parts = n.split('-'), t = tags.split(' '); let p = n === c.join('-') ? 100 : 0; for (const s of c) p += parts.includes(s) ? 20 - parts.length : t.includes(s) ? 6 : -30; return p; };
  return icons.map(i => [points(i), i]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length).slice(0, count).map(([, [n, [middle]]]) => ({ name: n, middle }));
}
/** Copies a font into the project and returns how to use it. */
export function addFont(folder, slug) {
  const c = FONT_LIST[slug], target = path.join(folder, 'fonts'); fs.mkdirSync(target, { recursive: true });
  for (const [z, dest = z] of [[`${slug}-latin.woff2`], [`${slug}-latin-ext.woff2`], [`${slug}-LICENSE.txt`]]) fs.writeFileSync(path.join(target, dest), fs.readFileSync(path.join(FONTS, z)));
  fs.writeFileSync(path.join(target, `${slug}.css`), [['latin-ext', c.ext], ['latin', c.latin]].map(([p, z]) => `@font-face{font-family:"${c.name}";font-style:normal;font-weight:${c.weights};font-display:swap;src:url("${slug}-${p}.woff2") format("woff2");unicode-range:${z}}\n`).join(''));
  return `The "${c.name}" font is in the project folder. Add to <head>: <link rel="stylesheet" href="fonts/${slug}.css">\nIn CSS: font-family:"${c.name}", <fallback>; weights from ${c.weights.replace(' ', ' to ')}. There is no italic.`;
}
/** Ready-made effects: when one fits, and how to use it. */
export const EFFECTS = {
  gradient: { fits: 'a slow, living color background behind one area. Fits a subject that is itself about light, air, mood or music.',
    use: `<section data-fx="gradient">content</section>, and in CSS on that element: --fx-1 (main color), --fx-2, --fx-3, and --fx-4 (rare highlight), all from the project's palette. Optional: data-speed="0.6" is calmer.
- Use it in one place, never behind the whole page or long text.
- The colors drift under the text, so the text has to be readable on each of the four. Check all four against it.` },
  scene: { fits: 'a picture stays pinned while scrolling takes it through 3 to 5 steps. Fits something that really happens in stages (a pot being thrown, a route, a repair) and that you will draw changing from stage to stage.',
    use: `<section data-fx="scene"><div class="fx-stage">your drawing <ol class="fx-steps"><li>…</li></ol></div></section>. The section gets --p from 0 to 1 and sends the event "fx:progress" with detail { p, step }. The current step has the class .fx-now.
- The drawing has to change with the steps: tie it to --p in CSS or to the event. Text changing over a still picture isn't worth the scrolling. Without such a drawing, take this effect out.
- Lay out .fx-stage yourself (it is one screen high), with the drawing and the text side by side on a computer and one above the other on a phone. Nothing may be cut off at 320 by 568.
- With less motion, all the steps are visible in a row and --p is 1, so the drawing at --p: 1 has to make sense by itself. Optional: data-length="0.7" makes the steps shorter.
- Nothing around the section may have overflow: hidden, because that stops the pinning (overflow: clip is fine).` },
  light: { fits: 'a soft light follows the mouse over a group of cards or tiles. Fits a dark page with a few things to choose from. It barely shows on white and does nothing on a phone.',
    use: `<div data-fx="light">cards as direct children</div>, and in CSS on that element: --fx-light (color of the light), optional --fx-reach: 340px.
- It uses ::before and ::after of each card, so leave those free.
- The cards need their own background and border-radius, and the text has to stay readable with the light on.` },
};
/** Copies an effect into the project and returns how to use it. */
export function addEffect(folder, name) {
  const target = path.join(folder, 'effects'); fs.mkdirSync(target, { recursive: true });
  const others = Object.keys(EFFECTS).filter(n => n !== name && fs.existsSync(path.join(target, `${n}.js`)));
  for (const end of ['css', 'js']) fs.writeFileSync(path.join(target, `${name}.${end}`), fs.readFileSync(path.join(Z, 'effects', `${name}.${end}`)));
  return `The "${name}" effect is in the project folder. Add to <head>: <link rel="stylesheet" href="effects/${name}.css"> and <script src="effects/${name}.js" defer></script>. Don't edit these two files.\n${EFFECTS[name].use}\n- It already handles less motion, and stops when out of sight. Don't add a second big movement to the page.${others.length ? `\n\nThe project already has: ${others.join(', ')}. One page carries one effect, so keep the one that says more about the subject and delete the files of the other.` : ''}`;
}
const text = t => ({ content: [{ type: 'text', text: t }] });
export const toolbox = folder => [
  tool('icons', 'Find ready-made SVG icons in one style (2 px stroke, 24 by 24, color taken from the text). Use them instead of emoji and instead of drawing ordinary icons from scratch.', {
    search: z.array(z.string().max(40)).min(1).max(8).describe('What each icon should show, in English, one or two words, for example "phone", "map pin"'),
  }, async ({ search }) => text(`Put each result inside: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">…</svg>\n\n${search.map(s => { const w = findIcons(s); return `${s}:\n${w.length ? w.map(i => `- ${i.name}: ${i.middle}`).join('\n') : '- nothing matches, try another English word'}`; }).join('\n\n')}`)),
  tool('font', `Add a font to the project. The files go to the project folder, so it works without internet. All of them cover Latin alphabets with accented letters (Polish, French, Spanish and so on), but not Cyrillic, Greek or Asian scripts: for those use system fonts. To choose from:\n${Object.entries(FONT_LIST).map(([s, c]) => `${s}: ${c.description}`).join('\n')}`, {
    name: z.enum(Object.keys(FONT_LIST)),
  }, async ({ name }) => text(addFont(folder, name))),
  tool('effect', `Add one ready-made visual effect to a page. Most pages are better without any: a restaurant's page needs its menu, not a moving background. Take one only when you can say in a sentence what it shows about this very subject, and never more than one on a page. Not for tools, forms, tables or games. To choose from:\n${Object.entries(EFFECTS).map(([n, e]) => `${n}: ${e.fits}`).join('\n')}`, {
    name: z.enum(Object.keys(EFFECTS)),
  }, async ({ name }) => text(addEffect(folder, name))),
];
