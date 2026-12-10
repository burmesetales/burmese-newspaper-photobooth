import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/fonts';
import './styles/index.css';
import App from './App';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { I18nProvider } from './i18n';
import { installPaperTexture } from './lib/paperTexture';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>,
);

installPaperTexture();
