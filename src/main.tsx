import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import BetaGate from './components/BetaGate.tsx';
import ErrorScreen from './components/ErrorScreen.tsx';
import './index.css';

// The published site must not be shown inside another website (protects against click-tricking pages).
// Only on the live address, so local previews keep working.
if (location.hostname === 'pema.bimuti.com' && window.top !== window.self) {
  try { window.top!.location.href = location.href; } catch { /* the other site blocked it; the app still shows */ }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorScreen>
      <BetaGate>
        <App />
      </BetaGate>
    </ErrorScreen>
  </StrictMode>,
);
