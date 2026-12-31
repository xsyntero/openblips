// Podręczna szafka zespołu: ikony i czcionki dołączone do aplikacji. Bez internetu, kluczy i kont.
import { tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const Z = path.join(import.meta.dirname, 'zasoby'), CZ = path.join(Z, 'czcionki');
export const CZCIONKI = JSON.parse(fs.readFileSync(path.join(CZ, 'spis.json'), 'utf8'));
let ikony;
/** Szuka po angielskich słowach: najpierw cała nazwa, potem człon nazwy, na końcu słowa kluczowe. */
export function znajdzIkony(slowo, ile = 4) {
  ikony ??= Object.entries(JSON.parse(fs.readFileSync(path.join(Z, 'ikony.json'), 'utf8')));
  const c = slowo.toLowerCase().trim().split(/[\s_-]+/).filter(Boolean); if (!c.length) return [];
  const punkty = ([n, [, tagi]]) => { const czlony = n.split('-'), t = tagi.split(' '); let p = n === c.join('-') ? 100 : 0; for (const s of c) p += czlony.includes(s) ? 20 - czlony.length : t.includes(s) ? 6 : -30; return p; };
  return ikony.map(i => [punkty(i), i]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length).slice(0, ile).map(([, [n, [srodek]]]) => ({ nazwa: n, srodek }));
}
/** Kopiuje czcionkę do projektu i zwraca, jak jej użyć. */
export function dodajCzcionke(folder, slug) {
  const c = CZCIONKI[slug], cel = path.join(folder, 'fonts'); fs.mkdirSync(cel, { recursive: true });
  for (const [z, na = z] of [[`${slug}-latin.woff2`], [`${slug}-latin-ext.woff2`], [`${slug}-LICENCJA.txt`, `${slug}-LICENSE.txt`]]) fs.writeFileSync(path.join(cel, na), fs.readFileSync(path.join(CZ, z)));
  fs.writeFileSync(path.join(cel, `${slug}.css`), [['latin-ext', c.ext], ['latin', c.latin]].map(([p, z]) => `@font-face{font-family:"${c.nazwa}";font-style:normal;font-weight:${c.wagi};font-display:swap;src:url("${slug}-${p}.woff2") format("woff2");unicode-range:${z}}\n`).join(''));
  return `The "${c.nazwa}" font is in the project folder. Add to <head>: <link rel="stylesheet" href="fonts/${slug}.css">\nIn CSS: font-family:"${c.nazwa}", <fallback>; weights from ${c.wagi.replace(' ', ' to ')}. There is no italic.`;
}
const tekst = t => ({ content: [{ type: 'text', text: t }] });
export const pomoce = folder => [
  tool('ikony', 'Find ready-made SVG icons in one style (2 px stroke, 24 by 24, color taken from the text). Use them instead of emoji and instead of drawing ordinary icons from scratch.', {
    szukaj: z.array(z.string().max(40)).min(1).max(8).describe('What each icon should show, in English, one or two words, for example "phone", "map pin"'),
  }, async ({ szukaj }) => tekst(`Put each result inside: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">…</svg>\n\n${szukaj.map(s => { const w = znajdzIkony(s); return `${s}:\n${w.length ? w.map(i => `- ${i.nazwa}: ${i.srodek}`).join('\n') : '- nothing matches, try another English word'}`; }).join('\n\n')}`)),
  tool('czcionka', `Add a font to the project. The files go to the project folder, so it works without internet. All of them cover Latin alphabets with accented letters (Polish, French, Spanish and so on), but not Cyrillic, Greek or Asian scripts: for those use system fonts. To choose from:\n${Object.entries(CZCIONKI).map(([s, c]) => `${s}: ${c.opis}`).join('\n')}`, {
    nazwa: z.enum(Object.keys(CZCIONKI)),
  }, async ({ nazwa }) => tekst(dodajCzcionke(folder, nazwa))),
];
