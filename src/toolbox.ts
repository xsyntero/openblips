// The team's supply cabinet: icons, fonts and effects bundled with the app. No internet, keys or accounts.
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

const Z = path.join(import.meta.dirname, 'assets'), FONTS = path.join(Z, 'fonts');
/** A font: its name, what it is good for, its weights and the letters in each of the two files. */
interface Font { name: string; description: string; weights: string; latin: string; ext: string }
/** A drawing: the inside of the <svg> and the words it can be found by. */
type Icon = [name: string, drawing: [middle: string, tags: string]];
interface Effect { big?: boolean; fits: string; use: string }
export const FONT_LIST: Record<string, Font> = JSON.parse(fs.readFileSync(path.join(FONTS, 'index.json'), 'utf8'));
let icons: Icon[] | undefined;
/** Searches by English words: the whole name first, then a part of the name, and keywords last. */
export function findIcons(word: string, count = 4) {
  icons ??= Object.entries(JSON.parse(fs.readFileSync(path.join(Z, 'icons.json'), 'utf8')));
  const c = word.toLowerCase().trim().split(/[\s_-]+/).filter(Boolean); if (!c.length) return [];
  const points = ([n, [, tags]]: Icon) => { const parts = n.split('-'), t = tags.split(' '); let p = n === c.join('-') ? 100 : 0; for (const s of c) p += parts.includes(s) ? 20 - parts.length : t.includes(s) ? 6 : -30; return p; };
  return icons.map((i): [number, Icon] => [points(i), i]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length).slice(0, count).map(([, [n, [middle]]]) => ({ name: n, middle }));
}
/** Copies a font into the project and returns how to use it. */
export function addFont(folder: string, slug: string) {
  const c = FONT_LIST[slug]!, target = path.join(folder, 'fonts'); fs.mkdirSync(target, { recursive: true });
  for (const [z, dest = z] of [[`${slug}-latin.woff2`], [`${slug}-latin-ext.woff2`], [`${slug}-LICENSE.txt`]] as [string, string?][]) fs.writeFileSync(path.join(target, dest), fs.readFileSync(path.join(FONTS, z)));
  fs.writeFileSync(path.join(target, `${slug}.css`), [['latin-ext', c.ext], ['latin', c.latin]].map(([p, z]) => `@font-face{font-family:"${c.name}";font-style:normal;font-weight:${c.weights};font-display:swap;src:url("${slug}-${p}.woff2") format("woff2");unicode-range:${z}}\n`).join(''));
  return `The "${c.name}" font is in the project folder. Add to <head>: <link rel="stylesheet" href="fonts/${slug}.css">\nIn CSS: font-family:"${c.name}", <fallback>; weights from ${c.weights.replace(' ', ' to ')}. There is no italic.`;
}
const SHADER = `- The element is only the frame of the picture, so give it a size in CSS (for a whole screen: position: absolute; inset: 0, with the text in a separate element above it). Nothing else goes inside it.
- Check the text against the brightest and the darkest place the picture can have behind it. A gradient in the background color under the text helps.`;
const PHOTO = 'An <img> from the project needs a copy the effect can read on a page opened from the disk: call this tool with photo: "photos/name.webp" and add the script it names before the effect\'s script. A drawing in an inline <svg> needs nothing.';
const COLORS = 'Colors come from CSS variables on the element: --fx-surface (cards), --fx-ink (text), --fx-accent and --fx-on-accent (the chosen one and the button). Set all four from the project\'s palette. The font comes from the page. It lives in a shadow root, so the page\'s other CSS doesn\'t reach inside.';
/** Ready-made elements from free libraries: when one fits, and how to use it. `big`: it rules the whole screen, so a page carries one. Built from effects/ by npm run build. */
export const EFFECTS: Record<string, Effect> = {
  metal: { big: true, fits: 'any shape (a sign, a letter, a symbol of the trade) cast in moving liquid metal. Jewelry, tattoo, music, cars, tools, night life.',
    use: `<div data-fx="metal"><svg viewBox="0 0 800 1000">one bold shape</svg></div>
- Draw the shape for this subject: one or two solid pieces with curves and points, filled, no thin lines. Letters have to be paths, not <text>.
- CSS on the element: --fx-back (background, the same as the section's), --fx-tint (color of the metal, white is silver), --fx-scale (1 fills the frame), --fx-x and --fx-y (moves it, .2 is a fifth of the frame). Change them in media queries to give the text its room on a phone. Optional: data-rainbow="0" for metal without colored edges.
${SHADER}` },
  water: { big: true, fits: 'a photo or a drawing that ripples like water. Lakes, pools, boats, baths, rain, tea.',
    use: `<div data-fx="water"><img src="photos/name.webp" alt="…"></div>, or an inline <svg viewBox="…" preserveAspectRatio="xMidYMid slice"> instead of the <img>.
- data-from="55%" keeps everything above that height still, so that only the water below the shore moves. Use it whenever the picture has a shore, a boat or people. data-strength="0.6" is calmer.
- ${PHOTO}
${SHADER}` },
  glass: { big: true, fits: 'a photo seen through ribbed glass, which clears as the mouse moves right. Houses, interiors, hotels, portraits, anything first hinted at and then shown.',
    use: `<div data-fx="glass"><img src="photos/name.webp" alt="…"></div>, or an inline <svg>.
- On a phone the glass stands still, so data-strength has to look right by itself (0.85 is strong, 0.3 shows the picture clearly). data-size="0.5" makes narrower ribs. data-mouse="off" leaves the mouse out.
- ${PHOTO}
${SHADER}` },
  print: { big: true, fits: 'a photo printed in big colored dots, like a poster from a printing press. Markets, concerts, food, festivals, zines, shops with character.',
    use: `<div data-fx="print"><img src="photos/name.webp" alt="…"></div>, or an inline <svg>. Pictures with strong colors and one clear subject work best.
- CSS on the element: --fx-back (paper), and the four inks --fx-1 (blue), --fx-2 (pink), --fx-3 (yellow), --fx-4 (black). data-size="0.32" is the size of the dots, from 0.1 to 0.7. The mouse changes it, unless data-mouse="off".
- Put text on a solid piece of paper in the color of --fx-back, not straight on the dots.
- ${PHOTO}
${SHADER}` },
  smoke: { big: true, fits: 'smoke and glow burning inside a shape. Candles, grills, perfume, coffee, whisky, fire, magic.',
    use: `<div data-fx="smoke"><svg viewBox="0 0 700 1000">one bold shape</svg></div>
- Draw the shape for this subject, solid and filled (a flame over a candle, a bottle, a cup). Letters have to be paths, not <text>.
- CSS on the element: --fx-back (background, the same as the section's, usually dark), --fx-inside (the inside of the shape), --fx-1, --fx-2, --fx-3 (glow from the edge to the brightest), --fx-scale, --fx-x and --fx-y as a share of the frame. Change them in media queries to give the text its room. data-glow="0.3" keeps the smoke closer.
${SHADER}` },
  globe: { big: true, fits: 'a globe that turns and can be turned by hand, with real places marked. Shipping, travel, a team or customers in several countries.',
    use: `<div data-fx="globe" data-places="52.2,21; 51.5,-0.1" data-label="Warsaw and London on a globe"></div>
- Places are latitude,longitude. The first one starts in front. Mark only places the task speaks of, and name them in the text beside the globe, because the globe has no labels.
- Give the element a width, the height follows. CSS on it: --fx-back (the same as the section's background), --fx-land (dots of the land), --fx-place (marks).` },
  words: { big: true, fits: 'one or two sentences that light up word by word while scrolling. For a page whose words really are worth reading slowly: a manifesto, a promise, the story of a place.',
    use: `<p data-fx="words">Up to forty words.</p>
- Give it the page's big type and padding. Words still unlit have the color --fx-dim: it has to keep a contrast of 3:1 or more with the background, because people read ahead.
- Nothing around it may have overflow: hidden, because that stops the pinning (overflow: clip is fine). data-length="1" is a shorter scroll than the usual 1.5.` },
  gallery: { fits: 'from 5 to 16 photos on a wheel the visitor spins, and the chosen one grows to the middle. Only for real photos the project has.',
    use: `<div data-fx="gallery" aria-label="Photos from the workshop"><img src="photos/a.webp" alt="What it shows"> …</div>
- It needs 5 to 16 photos, cropped to squares, and its own width of 300 to 660 px. Every photo needs an alt, because that is the name of its button. data-start="1" opens with the first photo already big.
- ${COLORS}` },
  pricing: { fits: 'a price list with 2 to 5 plans, in which the chosen plan unfolds what it includes, with a monthly and yearly switch.',
    use: `<div data-fx="pricing" data-title="Choose a pass" data-per="a month" data-note="Cancel anytime"><article data-badge="Most chosen" data-open><h3>Unlimited</h3><p>Come whenever you like</p><strong data-year="$39">$49</strong><ul><li>Open day and night</li></ul><a href="#contact">Get the pass</a></article> …</div>
- The switch appears only when a <strong> has data-year. Its words come from data-month and data-year on the outer element. data-open marks the plan open at the start.
- Only prices from the task. ${COLORS}` },
  faq: { fits: '3 to 8 questions and answers that split apart when one opens.',
    use: `<div data-fx="faq"><details><summary><svg …>optional icon</svg>Question</summary><p>Answer</p></details> …</div>
- The questions become <h3>, and data-level="h2" changes that. ${COLORS}` },
  player: { fits: 'a player for one recording, with a sound wave to drag. Podcasts, music, audio guides, voice samples. Only when the project has the sound file.',
    use: `<div data-fx="player" data-title="Episode 12: the lighthouse keeper"><audio src="sounds/episode.mp3" controls></audio></div>
- The wave is a drawing, not the real shape of the recording. ${COLORS}` },
};
const PICTURES: Record<string, string> = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp', '.avif': 'avif', '.gif': 'gif', '.svg': 'svg+xml' };
/** Writes a copy of a photo as a script: a page opened from the disk may show its photos, but not read them. */
function photoCopy(folder: string, photo: string) {
  const clean = photo.replaceAll('\\', '/').replace(/^(\.\/)+/, ''), kind = PICTURES[path.extname(clean).toLowerCase()]; let file: string;
  try { file = fs.realpathSync(path.join(folder, clean)); } catch { throw new Error(`There is no "${clean}" in the project folder.`); }
  if (path.relative(fs.realpathSync(folder), file).split(path.sep)[0] === '..' || path.isAbsolute(path.relative(fs.realpathSync(folder), file))) throw new Error('The photo has to be inside the project folder.');
  if (!kind) throw new Error(`"${clean}" isn't a picture the effect can use (${Object.keys(PICTURES).join(', ')}).`);
  if (fs.statSync(file).size > 8e6) throw new Error(`"${clean}" is over 8 MB. Use a smaller one.`);
  const slug = clean.replace(/\.[^.]+$/, '').replace(/^photos\//, '').toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'copy', key = `[${JSON.stringify(clean)}]`; let script: string, i = 1;
  // Another photo with a similar name keeps its own copy.
  do script = `effects/photo-${slug}${i > 1 ? `-${i}` : ''}.js`; while (i++ < 99 && fs.existsSync(path.join(folder, script)) && !fs.readFileSync(path.join(folder, script), 'utf8').slice(0, 1500).includes(key));
  fs.writeFileSync(path.join(folder, script), `// A copy of ${clean} for the effect. Made by the "effect" tool: call it again after changing the photo.\n(window.fxPhotos ??= {})${key} = "data:image/${kind};base64,${fs.readFileSync(file, 'base64')}";\n`);
  return `The copy of ${clean} is ready. Add to <head>, before the effect's script: <script src="${script}" defer></script>. Don't open or edit that file, it is long.`;
}
/** Copies an effect into the project and returns how to use it. */
export function addEffect(folder: string, name: string, photo?: string) {
  const target = path.join(folder, 'effects'), big = EFFECTS[name]!.big; fs.mkdirSync(target, { recursive: true }); const copy = photo && photoCopy(folder, photo);
  const others = big ? Object.keys(EFFECTS).filter(n => EFFECTS[n]!.big && n !== name && fs.existsSync(path.join(target, `${n}.js`))) : [];
  for (const f of [`${name}.js`, 'LICENSES.txt']) fs.writeFileSync(path.join(target, f), fs.readFileSync(path.join(Z, 'effects', f)));
  return [`"${name}" is in the project folder. Add to <head>: <script src="effects/${name}.js" defer></script>. It brings its own styles. Don't open or edit it, and leave effects/LICENSES.txt beside it.`, copy, EFFECTS[name]!.use, `- Without the script the visitor sees what you put in the HTML, so that has to make sense by itself. Less motion, keyboard and stopping out of sight are already handled.${big ? ' Don\'t add a second big movement to the page.' : ''}`,
    others.length && `\nThe project already has: ${others.join(', ')}. One page carries one big effect, so keep the one that says more about the subject and take out the script of the other.`].filter(Boolean).join('\n');
}
const text = (t: string): CallToolResult => ({ content: [{ type: 'text', text: t }] }), list = (big: boolean) => Object.entries(EFFECTS).filter(([, e]) => !!e.big === big).map(([n, e]) => `${n}: ${e.fits}`).join('\n');
export const toolbox = (folder: string) => [
  tool('icons', 'Find ready-made SVG icons in one style (2 px stroke, 24 by 24, color taken from the text). Use them instead of emoji and instead of drawing ordinary icons from scratch.', {
    search: z.array(z.string().max(40)).min(1).max(8).describe('What each icon should show, in English, one or two words, for example "phone", "map pin"'),
  }, async ({ search }) => text(`Put each result inside: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">…</svg>\n\n${search.map(s => { const w = findIcons(s); return `${s}:\n${w.length ? w.map(i => `- ${i.name}: ${i.middle}`).join('\n') : '- nothing matches, try another English word'}`; }).join('\n\n')}`)),
  tool('font', `Add a font to the project. The files go to the project folder, so it works without internet. All of them cover Latin alphabets with accented letters (Polish, French, Spanish and so on), but not Cyrillic, Greek or Asian scripts: for those use system fonts. To choose from:\n${Object.entries(FONT_LIST).map(([s, c]) => `${s}: ${c.description}`).join('\n')}`, {
    name: z.enum(Object.keys(FONT_LIST)),
  }, async ({ name }) => text(addFont(folder, name))),
  tool('effect', `Ready-made elements of pages from free libraries (Paper Shaders, Magic UI, Watermelon UI), better made than what you would build by hand in the same time. Look through the list before you plan the first screen of a page for people. Pictures that fill a screen, at most one on a page, and only one that says something about this very subject:\n${list(true)}\nParts for content, when the page has that content anyway:\n${list(false)}\nNot for tools, forms, dashboards or games. When nothing here fits the subject, do without.`, {
    name: z.enum(Object.keys(EFFECTS)), photo: z.string().max(300).optional().describe('For water, glass and print on a photo: its path in the project, for example photos/lake.webp'),
  }, async ({ name, photo }) => { try { return text(addEffect(folder, name, photo)); } catch (e) { return { ...text((e as Error).message), isError: true }; } }),
];
