// Zestaw rozmów do oglądania wyglądu: node test/showcase-data.mjs <korzeń docelowy> <korzenie z gotowymi rozmowami…>. Sesje Claude są zerowane.
import fs from 'node:fs'; import path from 'node:path';
const [cel, ...skad] = process.argv.slice(2), r = path.join(cel, 'rozmowy'), teraz = Date.now(); fs.mkdirSync(r, { recursive: true });
skad.forEach((k, i) => { for (const f of fs.readdirSync(path.join(k, 'rozmowy'))) {
  const id = f.replace('.json', ''), d = JSON.parse(fs.readFileSync(path.join(k, 'rozmowy', f), 'utf8')), przes = teraz - i * 5.2e6 - 6e5 - d.wpisy.at(-1).czas;
  d.sesje = {}; d.zmieniono += przes; d.wpisy.forEach(w => { w.czas += przes; }); Object.values(d.stan.agenci).forEach((a, n) => { a.czas ??= 41000 + n * 97000; });
  fs.writeFileSync(path.join(r, f), JSON.stringify(d)); if (fs.existsSync(path.join(k, 'projekty', id))) fs.cpSync(path.join(k, 'projekty', id), path.join(cel, 'projekty', id), { recursive: true });
} });
