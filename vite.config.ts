// Builds the app window: renderer/ (React) → src/window/dist. Command: npm run build, which first builds effects/ for the team's pages.
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import fs from 'node:fs'; import path from 'node:path';

/** Collects the licenses of all libraries that really ended up in the window. */
const licenses = (): Plugin => ({ name: 'licenses', generateBundle(_o, files) {
  const packages = new Set(['tailwindcss', '@fontsource-variable/onest']);
  for (const c of Object.values(files)) for (const m of Object.keys((c as { modules?: object }).modules ?? {})) { const p = m.replaceAll('\\', '/').split('/node_modules/').at(-1)!; if (m.includes('node_modules')) packages.add(p.split('/').slice(0, p[0] === '@' ? 2 : 1).join('/')); }
  const section = (t: string, l: string) => `${'='.repeat(70)}\n${t}\n${'='.repeat(70)}\n${l.trim()}\n`, asset = (f: string) => fs.readFileSync(path.join(import.meta.dirname, 'src/assets', f), 'utf8');
  const entries = [...packages].sort().map(n => { const d = path.join(import.meta.dirname, 'node_modules', n), j = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')), l = fs.readdirSync(d).find(f => /^licen[sc]e/i.test(f)); return section(`${n} ${j.version} (${j.license})`, l ? fs.readFileSync(path.join(d, l), 'utf8') : `License: ${j.license}. ${j.homepage ?? j.repository?.url ?? ''}`); });
  const fonts = fs.readdirSync(path.join(import.meta.dirname, 'src/assets/fonts')).filter(f => f.endsWith('LICENSE.txt')).map(f => section(`Font ${f.replace('-LICENSE.txt', '')} (OFL-1.1)`, asset(`fonts/${f}`)));
  // Code taken into renderer/ui (shadcn, Watermelon, prompt-kit): the license of each source is in renderer/ui/licenses as <source>-LICENSE.txt.
  const ui = path.join(import.meta.dirname, 'renderer/ui/licenses'), adapted = (fs.existsSync(ui) ? fs.readdirSync(ui) : []).filter(f => f.endsWith('-LICENSE.txt')).sort().map(f => section(`Interface code adapted from ${f.replace('-LICENSE.txt', '')}`, fs.readFileSync(path.join(ui, f), 'utf8')));
  this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: ['Libraries and assets included in OpenBlips.\n', ...entries, section('lucide-static, icons for projects (ISC)', asset('icons-LICENSE.txt')), section('Ready-made elements that the team adds to pages', asset('effects/LICENSES.txt')), section('axe-core, readability checks (MPL-2.0), source code: https://github.com/dequelabs/axe-core', asset('axe-LICENSE.txt')), section('sherpa-onnx, speech recognition (Apache-2.0), https://github.com/k2-fsa/sherpa-onnx', asset('sherpa-onnx-LICENSE.txt')), section('ONNX Runtime, part of sherpa-onnx (MIT)', asset('onnxruntime-LICENSE.txt')), section('Parakeet TDT 0.6b v3 by NVIDIA, the speech model downloaded for dictation (CC BY 4.0)', 'https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3\nConverted to ONNX and quantized to int8 by the sherpa-onnx project.\nLicense: https://creativecommons.org/licenses/by/4.0/'), ...fonts, ...adapted].join('\n') });
} });
export default defineConfig({ root: 'renderer', base: './', plugins: [react(), tailwind(), licenses()], resolve: { alias: { '@': path.join(import.meta.dirname, 'renderer') } }, build: { outDir: '../src/window/dist', emptyOutDir: true, target: 'chrome140', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
