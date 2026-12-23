import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Sync --app-height with visualViewport so Android keyboard & browser bars don't clip full-height views
function syncAppHeight() {
  const h = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty('--app-height', `${Math.round(h)}px`);
}
syncAppHeight();
window.addEventListener('resize', syncAppHeight);
window.addEventListener('orientationchange', syncAppHeight);
window.visualViewport?.addEventListener('resize', syncAppHeight);

createRoot(document.getElementById('root')!).render(<App />);
