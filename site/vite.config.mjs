// Builds the website. `npm run build` makes the browser files, then the server bundle, then scripts/prerender.mjs writes both pages.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

/** `npm run dev` has one index.html for both pages. The built pages get their language from scripts/prerender.mjs. */
const devLanguage = {
  name: 'dev-language',
  apply: 'serve',
  configureServer: server => { server.middlewares.use((req, _res, next) => { if (/^\/pl\/?($|\?)/.test(req.url)) req.url = '/index.html'; next(); }); },
  transformIndexHtml: (html, { originalUrl = '' }) => originalUrl.startsWith('/pl') ? html.replace('lang="en"', 'lang="pl"') : html,
};

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwind(), devLanguage],
  appType: 'mpa',
  // blip.jsx and logo.jsx live in the app, where React may not be installed. They always get the copy from site/node_modules.
  resolve: { dedupe: ['react', 'react-dom'] },
  ssr: { noExternal: true },
  server: { fs: { allow: ['..'] } },
  build: { assetsInlineLimit: 0 },
});
