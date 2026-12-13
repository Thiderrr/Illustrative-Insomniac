import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root')!;
const hasPrerenderedContent =
  rootEl.innerHTML.trim().length > 0 && !rootEl.innerHTML.includes('<!--app-html-->');

const tree = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

if (hasPrerenderedContent) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
