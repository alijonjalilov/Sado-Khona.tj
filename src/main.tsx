import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initContent } from './data/store';

initContent().finally(() =>
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
  ),
);
