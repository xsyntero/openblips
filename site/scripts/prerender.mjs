// Writes dist/index.html (English) and dist/pl/index.html (Polish) with the content already inside.
// The SITE_URL variable, for example https://example.com, adds the full addresses.
// Without it og:url, og:image and canonical are left out, because they only work with a full address.
import fs from 'node:fs';
import path from 'node:path';
import { env } from 'node:process';
import { COPY, render } from '../dist-ssr/entry-server.js';

const dist = path.join(import.meta.dirname, '../dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const site = (env.SITE_URL ?? '').replace(/\/+$/, '');
const PAGES = { en: '/', pl: '/pl/' };
const LOCALES = { en: 'en_US', pl: 'pl_PL' };
const escape = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** The headline must not wait for its font. Polish letters are in a second file. */
const assets = fs.readdirSync(path.join(dist, 'assets'));
const font = subset => {
  const file = assets.find(f => f.startsWith(`onest-${subset}-wght-normal`));
  if (!file) throw new Error(`No ${subset} font in dist/assets`);
  return `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin />`;
};

for (const [lang, url] of Object.entries(PAGES)) {
  const { title, description } = COPY[lang].meta;
  const head = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="OpenBlips" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:locale" content="${LOCALES[lang]}" />`,
    ...(site ? [`<meta property="og:url" content="${site}${url}" />`, `<link rel="canonical" href="${site}${url}" />`,
      `<meta property="og:image" content="${site}/og-${lang}.png" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
      `<meta property="og:image:alt" content="${escape(COPY[lang].hero.title)}" />`, '<meta name="twitter:card" content="summary_large_image" />'] : []),
    ...Object.entries(PAGES).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${site}${u}" />`),
    `<link rel="alternate" hreflang="x-default" href="${site}/" />`,
    ...(lang === 'pl' ? ['latin', 'latin-ext'] : ['latin']).map(font),
  ].join('\n    ');
  // Functions as replacements, because `$` in the content has a special meaning in a plain string.
  const html = template.replace('<html lang="en">', `<html lang="${lang}">`).replace('<!--head-->', () => head).replace('<!--app-->', () => render(lang));
  const file = path.join(dist, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`${url} ${Math.round(html.length / 1024)} KB`);
}
