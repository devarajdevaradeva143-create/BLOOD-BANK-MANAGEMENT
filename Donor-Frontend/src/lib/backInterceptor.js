/**
 * Single-slot interceptor for the Android hardware Back button.
 * While an overlay (e.g. the full-screen chat) is open it registers
 * itself here; the AndroidBackButton consults this slot first so that
 * Back closes the overlay instead of leaving the page or exiting the app.
 */
let active = null;

export function setBackInterceptor(fn) {
  active = fn;
}

export function clearBackInterceptor(fn) {
  if (active === fn) active = null;
}

/** Returns true when an overlay consumed the back press. */
export function consumeBack() {
  if (!active) return false;
  try {
    active();
  } catch {
    /* ignore */
  }
  return true;
}
