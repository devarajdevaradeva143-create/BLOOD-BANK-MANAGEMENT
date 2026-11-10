import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { consumeBack } from "../lib/backInterceptor";

/**
 * Android/Capacitor: route the system Back button into the in-app history.
 * Without this listener, pressing Back finishes the Activity and the app
 * closes entirely, even when the WebView could have gone back.
 *
 * Behavior:
 *  - If an overlay (e.g. full-screen chat) is open, it closes first.
 *  - Otherwise, if there is in-app history, go back one entry.
 *  - On the very first screen (nothing to go back to), exit the app.
 */
export default function AndroidBackButton() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return undefined;

    let listener;
    let cancelled = false;

    const start = async () => {
      try {
        listener = await CapApp.addListener("backButton", () => {
          if (consumeBack()) return;
          const idx = window.history.state?.idx;
          const canGoBack =
            typeof idx === "number" ? idx > 0 : window.history.length > 1;
          if (canGoBack) {
            window.history.back();
          } else {
            CapApp.exitApp();
          }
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
  }, []);

  return null;
}
