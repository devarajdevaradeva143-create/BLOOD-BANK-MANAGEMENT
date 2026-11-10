import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { useLocation, useNavigate } from "react-router-dom";
import { consumeBack } from "../lib/backInterceptor";

/**
 * Android/Capacitor: route the system Back button into the in-app history.
 *
 * Uses an explicit in-app navigation trail instead of window.history
 * introspection (idx/length), which is unreliable in the Android WebView:
 *  - If an overlay (e.g. full-screen chat) is open, it closes first.
 *  - On the home page, Back goes to the login page.
 *  - Otherwise, go one page back along the in-app trail.
 *  - At the start of the trail (nothing to go back to), exit the app.
 */
export default function AndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;
  const pathRef = useRef(path);
  const trailRef = useRef([path]);
  const skipTrailRef = useRef(false);

  useEffect(() => {
    pathRef.current = path;
    // Programmatic navigation triggered by the Android Back button itself
    // must not be recorded in the trail.
    if (skipTrailRef.current) {
      skipTrailRef.current = false;
      return;
    }
    const trail = trailRef.current;
    if (trail[trail.length - 1] !== path) {
      trail.push(path);
    }
  }, [path]);

  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return undefined;

    let listener;
    let cancelled = false;

    const goTo = (target) => {
      skipTrailRef.current = true;
      navigate(target, { replace: true });
    };

    const start = async () => {
      try {
        listener = await CapApp.addListener("backButton", () => {
          if (consumeBack()) return;
          const current = pathRef.current;
          // Home page → always go back to the login screen.
          if (current === "/" || current === "") {
            goTo("/login");
            return;
          }
          const trail = trailRef.current;
          if (trail.length >= 2) {
            trail.pop();
            goTo(trail[trail.length - 1]);
            return;
          }
          CapApp.exitApp();
        });
        if (cancelled && listener) {
          listener.remove();
          listener = undefined;
        }
      } catch {
        /* not a Capacitor/Android runtime — ignore */
      }
    };

    start();

    return () => {
      cancelled = true;
      if (listener) listener.remove();
    };
  }, [navigate]);

  return null;
}
