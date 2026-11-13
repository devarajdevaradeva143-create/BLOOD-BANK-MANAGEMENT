import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import AndroidBackButton from "./components/AndroidBackButton.jsx";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { DonorAuthProvider } from "./context/DonorAuthContext";
import { LanguageProvider } from "./i18n/LanguageContext";
import { isNativeApp } from "./lib/platform";

// Native cold start: unauthenticated donors always land on the welcome screen,
// even when Android restores the last route (e.g. /register).
if (isNativeApp()) {
  let loggedIn = false;
  try {
    loggedIn = localStorage.getItem("donorLoggedIn") === "true";
  } catch {
    // ignore storage errors (private mode etc.)
  }
  if (!loggedIn && window.location.hash !== "#/welcome") {
    window.location.hash = "#/welcome";
  }
}

// Supabase-only OTP (Option A) — no Clerk provider needed.
// Donor register/donation/forgot use Supabase Email OTP via lib/supabase.js.

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LanguageProvider>
      <ThemeProvider>
        <ToastProvider>
          <DonorAuthProvider>
            <HashRouter>
              <AndroidBackButton />
              <App />
            </HashRouter>
          </DonorAuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </LanguageProvider>
  </StrictMode>
);
