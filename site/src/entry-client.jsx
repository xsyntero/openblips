import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App.jsx';
import './styles.css';

if (location.search === '?og') document.documentElement.dataset.og = '';

const root = document.getElementById('root');
const app = <App lang={document.documentElement.lang} />;
// The built pages arrive with their content. In `npm run dev` the root is empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
