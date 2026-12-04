import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/600.css';
import '@fontsource/noto-naskh-arabic/400.css';
import '@fontsource/noto-naskh-arabic/600.css';
import './styles/theme.css';
import './styles/layout.css';
import './styles/motion.css';
import './styles/background.css';
import './styles/appearance.css';
import './styles/whats-new.css';
import './styles/welcome.css';
import './styles/glass.css';
import './styles/home-glass.css';
import './styles/theme-diamonds.css';
import './styles/settings-glass.css';
import { SettingsProvider } from './settings';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </StrictMode>,
);
