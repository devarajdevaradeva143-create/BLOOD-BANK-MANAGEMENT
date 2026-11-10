// First-launch ("new install") flag — survives restarts, cleared on
// uninstall (Android wipes the app's localStorage/app-data).
const KEY = "lifesaver-welcome-seen";

export function isWelcomeSeen() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

export function markWelcomeSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
}
