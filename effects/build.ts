// Builds the effects for pages made by the team: each one becomes a single ordinary script that works on a page opened from the disk. Result: src/assets/effects. Command: npm run build
import { build, type Rolldown } from 'vite'; import react from '@vitejs/plugin-react'; import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, root = path.join(here, '..'), out = path.join(root, 'src/assets/effects'), names = fs.readdirSync(here).filter(f => /^(metal|water|glass|print|smoke|globe|words|gallery|pricing|faq|player)\.tsx?$/.test(f));
const BY: Record<string, string> = { shaders: 'Paper Shaders, Copyright 2026 Paper (Apache-2.0). Powered by Paper Shaders: https://shaders.paper.design', globe: 'cobe, Copyright (c) 2021 Shu Ding, and Globe by Magic UI, Copyright (c) Magic UI (MIT)', words: 'Text Reveal by Magic UI, Copyright (c) Magic UI (MIT)', react: 'Watermelon UI, Copyright (c) 2026 Watermelon Platform Contributors (MIT), with React, Motion (MIT) and Lucide (ISC)' };
const used = new Set<string>();
for (const file of names) {
  const name = path.parse(file).name, by = BY[name] ?? (file.endsWith('x') ? BY.react : BY.shaders);
  const r = await build({ configFile: false, root: here, logLevel: 'warn', plugins: [react()], build: { write: false, target: 'es2022', modulePreload: false, chunkSizeWarningLimit: 900, rollupOptions: { transform: { define: { 'import.meta': '{}' } }, input: path.join(here, file), output: { format: 'iife', entryFileNames: `${name}.js` } } } });
  const chunk = ((Array.isArray(r) ? r[0] : r) as Rolldown.RolldownOutput).output[0]; for (const m of Object.keys(chunk.modules)) { const p = m.replaceAll('\\', '/').split('/node_modules/'); if (p.length > 1) used.add(p.at(-1)!.split('/').slice(0, p.at(-1)![0] === '@' ? 2 : 1).join('/')); }
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${name}.js`), `/*! Effect "${name}" for pages made with OpenBlips. Contains: ${by}. Licenses: LICENSES.txt beside this file. */\n${chunk.code}`);
}
// The licenses travel with the effects into every project that uses one.
const line = '='.repeat(70), part = (t: string, l: string) => `${line}\n${t}\n${line}\n${l.trim()}\n`, read = (f: string) => fs.readFileSync(f, 'utf8');
const packages = [...used].sort().map(n => { const d = path.join(root, 'node_modules', n), j = JSON.parse(read(path.join(d, 'package.json'))), files = fs.readdirSync(d).filter(f => /^(licen[sc]e|notice)/i.test(f)); if (!files.length && !fs.existsSync(path.join(here, 'licenses', `${n}-LICENSE.txt`))) throw new Error(`No license text for ${n}`); return part(`${n} ${j.version} (${j.license})`, files.length ? files.map(f => read(path.join(d, f))).join('\n') : read(path.join(here, 'licenses', `${n}-LICENSE.txt`))); });
const taken = fs.readdirSync(path.join(here, 'licenses')).filter(f => !used.has(f.replace('-LICENSE.txt', ''))).sort().map(f => part(`Code adapted from ${f.replace('-LICENSE.txt', '').replace('-', ' ')}`, read(path.join(here, 'licenses', f))));
fs.writeFileSync(path.join(out, 'LICENSES.txt'), ['Libraries inside the ready-made effects.\n', ...packages, ...taken].join('\n'));
console.log(names.map(f => { const n = path.parse(f).name; return `${n} ${Math.round(fs.statSync(path.join(out, `${n}.js`)).size / 1024)} KB`; }).join(', '));
