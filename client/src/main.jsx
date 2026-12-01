import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './AuthContext.jsx';
import '@fontsource-variable/inter';
import './index.css';
const savedTheme = localStorage.getItem('theme');
if (savedTheme && savedTheme !== 'auto') document.documentElement.setAttribute('data-theme', savedTheme);
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);