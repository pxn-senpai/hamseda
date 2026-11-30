import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/600.css';
import './styles/theme.css';
import './styles/layout.css';
import { SettingsProvider } from './settings';
import { App } from './App';
import { ScreenShareViewer } from './components/ScreenShareViewer';

const query = new URLSearchParams(window.location.search);
const watchPeer = query.get('watch');
const watchToken = query.get('token') ?? '';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      {watchPeer ? <ScreenShareViewer peerId={watchPeer} token={watchToken} /> : <App />}
    </SettingsProvider>
  </StrictMode>,
);
