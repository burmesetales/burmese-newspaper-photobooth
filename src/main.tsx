import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/fonts';
import './styles/index.css';
import App from './App';
import { installPaperTexture } from './lib/paperTexture';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

installPaperTexture();
