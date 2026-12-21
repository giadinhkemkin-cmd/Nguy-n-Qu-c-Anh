import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts';
import './styles/story.css';
import './styles/app.css';
import App from './App';
import { initPlatform } from './lib/platform';

initPlatform();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
