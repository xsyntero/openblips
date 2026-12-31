// Buduje okno aplikacji: okno/ (React) → src/okno/dist. Polecenie: npm run okno
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import fs from 'node:fs'; import path from 'node:path';

/** Zbiera licencje wszystkich bibliotek, które naprawdę trafiły do okna. */
const licencje = () => ({ name: 'licencje', generateBundle(_o, pliki) {
  const paczki = new Set(['tailwindcss', '@fontsource-variable/onest']);
  for (const c of Object.values(pliki)) for (const m of Object.keys(c.modules ?? {})) { const p = m.replaceAll('\\', '/').split('/node_modules/').at(-1); if (m.includes('node_modules')) paczki.add(p.split('/').slice(0, p[0] === '@' ? 2 : 1).join('/')); }
  const dzial = (t, l) => `${'='.repeat(70)}\n${t}\n${'='.repeat(70)}\n${l.trim()}\n`, zasob = f => fs.readFileSync(path.join(import.meta.dirname, 'src/zasoby', f), 'utf8');
  const wpisy = [...paczki].sort().map(n => { const d = path.join(import.meta.dirname, 'node_modules', n), j = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')), l = fs.readdirSync(d).find(f => /^licen[sc]e/i.test(f)); return dzial(`${n} ${j.version} (${j.license})`, l ? fs.readFileSync(path.join(d, l), 'utf8') : `License: ${j.license}. ${j.homepage ?? j.repository?.url ?? ''}`); });
  const czcionki = fs.readdirSync(path.join(import.meta.dirname, 'src/zasoby/czcionki')).filter(f => f.endsWith('LICENCJA.txt')).map(f => dzial(`Font ${f.replace('-LICENCJA.txt', '')} (OFL-1.1)`, zasob(`czcionki/${f}`)));
  this.emitFile({ type: 'asset', fileName: 'licencje.txt', source: ['Libraries and assets included in OpenBlips.\n', ...wpisy, dzial('lucide-static, icons for projects (ISC)', zasob('ikony-LICENCJA.txt')), dzial('axe-core, readability checks (MPL-2.0), source code: https://github.com/dequelabs/axe-core', zasob('axe-LICENCJA.txt')), ...czcionki].join('\n') });
} });
export default defineConfig({ root: 'okno', base: './', plugins: [react(), tailwind(), licencje()], build: { outDir: '../src/okno/dist', emptyOutDir: true, target: 'chrome140', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
