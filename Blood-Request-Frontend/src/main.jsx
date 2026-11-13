import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isLoggedIn } from './lib/auth'
import { isNativeApp } from './lib/platform'

// Native cold start: unauthenticated users always land on the welcome screen,
// even when Android restores the last route (e.g. /hospital/register).
if (isNativeApp() && !isLoggedIn() && window.location.hash !== '#/welcome') {
  window.location.hash = '#/welcome'
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
