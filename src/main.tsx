import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register standard PWA service worker with autoUpdate
const updateSW = registerSW({
  onNeedRefresh() {
    // Optionally alert the user, we'll just let it update on next reload or we could force it
  },
  onOfflineReady() {
    console.log('App is ready to work offline');
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
