// Builds src/assets from unpacked npm packages (npm pack <package>, then tar -xf): node scripts/collect-assets.ts <folder with packages>
import fs from 'node:fs'; import path from 'node:path';
const z = process.argv[2]!, target = path.join(import.meta.dirname, '../src/assets'), packagePath = (p: string) => path.join(z, fs.readdirSync(z).find(d => new RegExp(`^${p}-\\d[\\d.]*$`).test(d))!, 'package'), version = (p: string) => JSON.parse(fs.readFileSync(path.join(packagePath(p), 'package.json'), 'utf8')).version;
const FONT_LIST = {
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
const index: Record<string, { name: string; description: string; weights: string; latin: string; ext: string }> = {}; fs.mkdirSync(path.join(target, 'fonts'), { recursive: true });
for (const [slug, describe] of Object.entries(FONT_LIST)) {
  const p = packagePath(`fontsource-variable-${slug}`), css = fs.readFileSync(path.join(p, 'wght.css'), 'utf8'), block = (under: string) => css.split('@font-face').find(b => b.includes(`${slug}-${under}-wght-normal.woff2`))!;
  const take = (b: string, k: string) => b.match(new RegExp(`${k}:\\s*([^;]+);`))![1]!.trim();
  index[slug] = { name: take(block('latin'), 'font-family').replace(/['"]|\sVariable/g, ''), description: describe, weights: take(block('latin'), 'font-weight'), latin: take(block('latin'), 'unicode-range'), ext: take(block('latin-ext'), 'unicode-range') };
  for (const under of ['latin', 'latin-ext']) fs.copyFileSync(path.join(p, 'files', `${slug}-${under}-wght-normal.woff2`), path.join(target, 'fonts', `${slug}-${under}.woff2`));
  fs.copyFileSync(path.join(p, 'LICENSE'), path.join(target, 'fonts', `${slug}-LICENSE.txt`));
}
fs.writeFileSync(path.join(target, 'fonts', 'index.json'), JSON.stringify(index, null, 1));
const l = packagePath('lucide-static'), nodes: Record<string, Shape[]> = JSON.parse(fs.readFileSync(path.join(l, 'icon-nodes.json'), 'utf8')), tags: Record<string, string[]> = JSON.parse(fs.readFileSync(path.join(l, 'tags.json'), 'utf8'));
/** One shape of an icon: the tag and its attributes. */
type Shape = [tag: string, attributes: Record<string, string>];
const svg = (w: Shape[]) => w.map(([t, a]) => `<${t} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
fs.writeFileSync(path.join(target, 'icons.json'), JSON.stringify(Object.fromEntries(Object.entries(nodes).map(([n, w]) => [n, [svg(w), (tags[n] ?? []).join(' ')]]))));
fs.copyFileSync(path.join(l, 'LICENSE'), path.join(target, 'icons-LICENSE.txt'));
const a = packagePath('axe-core'); fs.copyFileSync(path.join(a, 'axe.min.js'), path.join(target, 'axe.min.js')); fs.copyFileSync(path.join(a, 'LICENSE'), path.join(target, 'axe-LICENSE.txt'));
console.log(Object.keys(index).length, 'fonts,', Object.keys(nodes).length, 'icons, axe', version('axe-core'), 'lucide', version('lucide-static'));
