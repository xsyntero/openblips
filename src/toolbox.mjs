// The team's supply cabinet: icons and fonts bundled with the app. No internet, keys or accounts.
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
const text = t => ({ content: [{ type: 'text', text: t }] });
export const toolbox = folder => [
  tool('icons', 'Find ready-made SVG icons in one style (2 px stroke, 24 by 24, color taken from the text). Use them instead of emoji and instead of drawing ordinary icons from scratch.', {
    search: z.array(z.string().max(40)).min(1).max(8).describe('What each icon should show, in English, one or two words, for example "phone", "map pin"'),
  }, async ({ search }) => text(`Put each result inside: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">…</svg>\n\n${search.map(s => { const w = findIcons(s); return `${s}:\n${w.length ? w.map(i => `- ${i.name}: ${i.middle}`).join('\n') : '- nothing matches, try another English word'}`; }).join('\n\n')}`)),
  tool('font', `Add a font to the project. The files go to the project folder, so it works without internet. All of them cover Latin alphabets with accented letters (Polish, French, Spanish and so on), but not Cyrillic, Greek or Asian scripts: for those use system fonts. To choose from:\n${Object.entries(FONT_LIST).map(([s, c]) => `${s}: ${c.description}`).join('\n')}`, {
    name: z.enum(Object.keys(FONT_LIST)),
  }, async ({ name }) => text(addFont(folder, name))),
];
