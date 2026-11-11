// Platform detection — web (browser) keeps the legacy UI;
// Capacitor (Android/iOS) gets the mobile app UI.
import { Capacitor } from "@capacitor/core";

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}