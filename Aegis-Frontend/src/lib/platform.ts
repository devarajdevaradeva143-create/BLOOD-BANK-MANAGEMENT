import { Capacitor } from '@capacitor/core';

/**
 * True when running inside the Capacitor Android/iOS shell, false in a plain browser.
 * Used to keep web-only chrome (e.g. the login side panel) out of the mobile app.
 */
export const isNativeApp = Capacitor.isNativePlatform();
