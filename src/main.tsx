import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register PWA Service Worker with silent auto-update & offline sample caching
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[Drum Academy] PWA 离线缓存已就绪');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
