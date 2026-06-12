import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Register standard PWA service worker with offline support and autoUpdate
if ('serviceWorker' in navigator) {
  const registerSW = () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('Bizincome Service Worker registered successfully:', registration.scope);
        
        // Handle immediate updates
        registration.onupdatefound = () => {
          const installingWorker = registration.installing;
          if (installingWorker) {
            installingWorker.onstatechange = () => {
              if (installingWorker.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  console.log('New Bizincome version available, upgrading service worker...');
                  installingWorker.postMessage({ type: 'SKIP_WAITING' });
                  // Reload the page to activate the new version instantly
                  window.location.reload();
                }
              }
            };
          }
        };
      })
      .catch((error) => {
        console.error('Bizincome Service Worker registration failed:', error);
      });
  };

  if (document.readyState === 'complete') {
    registerSW();
  } else {
    window.addEventListener('load', registerSW);
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
