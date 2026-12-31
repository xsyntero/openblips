// Składa src/zasoby z rozpakowanych paczek npm (npm pack <paczka>, potem tar -xf): node narzedzia/zbierz-zasoby.mjs <folder z paczkami>
import fs from 'node:fs'; import path from 'node:path';
const z = process.argv[2], cel = path.join(import.meta.dirname, '../src/zasoby'), paczka = p => path.join(z, fs.readdirSync(z).find(d => new RegExp(`^${p}-\\d[\\d.]*$`).test(d)), 'package'), wersja = p => JSON.parse(fs.readFileSync(path.join(paczka(p), 'package.json'), 'utf8')).version;
const CZCIONKI = {
  "figtree": "neutral, friendly, for longer texts",
  "hanken-grotesk": "neutral, calm, for dashboards and companies",
  "onest": "modern, soft, for apps",
  "rubik": "rounded, cheerful, for games and children",
  "nunito": "round, warm, for children and health",
  "baloo-2": "plump, playful, for game titles",
  "sora": "geometric, technical",
  "space-grotesk": "technical with character, for headings",
  "unbounded": "wide, very expressive, only for large titles",
  "oswald": "narrow and strong, for poster-like headings",
  "bricolage-grotesque": "handcrafted, with character, for headings",
  "fraunces": "soft serif with character, for headings",
  "playfair-display": "elegant high-contrast serif, for headings",
  "lora": "calm serif for reading",
  "caveat": "handwriting, for short notes",
};
const spis = {}; fs.mkdirSync(path.join(cel, 'czcionki'), { recursive: true });
for (const [slug, opis] of Object.entries(CZCIONKI)) {
  const p = paczka(`fontsource-variable-${slug}`), css = fs.readFileSync(path.join(p, 'wght.css'), 'utf8'), blok = pod => css.split('@font-face').find(b => b.includes(`${slug}-${pod}-wght-normal.woff2`));
  const wez = (b, k) => b.match(new RegExp(`${k}:\\s*([^;]+);`))[1].trim();
  spis[slug] = { nazwa: wez(blok('latin'), 'font-family').replace(/['"]|\sVariable/g, ''), opis, wagi: wez(blok('latin'), 'font-weight'), latin: wez(blok('latin'), 'unicode-range'), ext: wez(blok('latin-ext'), 'unicode-range') };
  for (const pod of ['latin', 'latin-ext']) fs.copyFileSync(path.join(p, 'files', `${slug}-${pod}-wght-normal.woff2`), path.join(cel, 'czcionki', `${slug}-${pod}.woff2`));
  fs.copyFileSync(path.join(p, 'LICENSE'), path.join(cel, 'czcionki', `${slug}-LICENCJA.txt`));
}
fs.writeFileSync(path.join(cel, 'czcionki', 'spis.json'), JSON.stringify(spis, null, 1));
const l = paczka('lucide-static'), wezly = JSON.parse(fs.readFileSync(path.join(l, 'icon-nodes.json'), 'utf8')), tagi = JSON.parse(fs.readFileSync(path.join(l, 'tags.json'), 'utf8'));
const svg = w => w.map(([t, a]) => `<${t} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
fs.writeFileSync(path.join(cel, 'ikony.json'), JSON.stringify(Object.fromEntries(Object.entries(wezly).map(([n, w]) => [n, [svg(w), (tagi[n] ?? []).join(' ')]]))));
fs.copyFileSync(path.join(l, 'LICENSE'), path.join(cel, 'ikony-LICENCJA.txt'));
const a = paczka('axe-core'); fs.copyFileSync(path.join(a, 'axe.min.js'), path.join(cel, 'axe.min.js')); fs.copyFileSync(path.join(a, 'LICENSE'), path.join(cel, 'axe-LICENCJA.txt'));
console.log(Object.keys(spis).length, 'czcionek,', Object.keys(wezly).length, 'ikon, axe', wersja('axe-core'), 'lucide', wersja('lucide-static'));
