// Platform detection — web (browser) keeps the legacy UI;
// Capacitor (Android/iOS) gets the mobile app UI.
import { Capacitor } from "@capacitor/core";

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

/** Legacy web brand (shown in the browser); native apps show their own. */
export function webBrand(lang) {
  return lang === "ta" ? "எங்கள் இரத்த வங்கி" : "Our Blood Bank";
}
