import { renderToString } from 'react-dom/server';
import { App } from './App.jsx';

export { COPY } from './copy.js';
export const render = lang => renderToString(<App lang={lang} />);
