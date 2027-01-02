// Builds the link between the window and the main process: src/window/preload.ts → src/window/dist/preload.cjs. Runs after vite.config.ts, which empties that folder.
import { defineConfig } from 'vite';
export default defineConfig({ publicDir: false, build: { outDir: 'src/window/dist', emptyOutDir: false, minify: false, reportCompressedSize: false, target: 'chrome140', lib: { entry: 'src/window/preload.ts', formats: ['cjs'], fileName: () => 'preload.cjs' }, rollupOptions: { external: ['electron'] } } });
