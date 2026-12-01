import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { createWorkbenchController, resolvePixelPalSprite } from './bootstrap.js';
import './styles/theme.css';

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const controller = createWorkbenchController({ reducedMotion });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App controller={controller} resolveSprite={resolvePixelPalSprite} />
  </StrictMode>,
);
