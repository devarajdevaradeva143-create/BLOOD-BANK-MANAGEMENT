import { useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { SystemBarType, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { useLanguage } from "../i18n/LanguageContext";
import { useDonorAuth } from "../context/DonorAuthContext";
import { markWelcomeSeen } from "../lib/firstRun";
import { isNativeApp } from "../lib/platform";
import welcomePoster from "../assets/welcome-poster.png";

/**
 * Welcome screen — the Donor App poster shown whenever the native app opens
 * and the donor is not signed in. The poster's baked-in "Get Started" and
 * "Already a Donor? Sign In" controls have real buttons overlaid on top so
 * they actually work.
 *
 * The poster artwork (841 × 1870) already matches a tall phone screen, so it
 * fills the whole display edge-to-edge with no cropping or upscaling.
 */
export default function WelcomePage() {
  const { t } = useLanguage();
  const { isAuthenticated } = useDonorAuth();
  const navigate = useNavigate();

  // The poster's top corners are deep red, so the status-bar icons must be
  // light while this screen is visible. Restore the app default on leave.
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar }).catch(() => {});
    SystemBars.setStyle({ style: SystemBarsStyle.Light, bar: SystemBarType.NavigationBar }).catch(() => {});
    return () => {
      SystemBars.setStyle({ style: SystemBarsStyle.Default, bar: SystemBarType.StatusBar }).catch(() => {});
      SystemBars.setStyle({ style: SystemBarsStyle.Default, bar: SystemBarType.NavigationBar }).catch(() => {});
    };
  }, []);

  // Signed-in donors never need the onboarding screen; web browsers keep the
  // legacy straight-to-login behaviour.
  if (isAuthenticated || !isNativeApp()) {
    return <Navigate to={isAuthenticated ? "/" : "/login"} replace />;
  }

  const go = (path) => {
    markWelcomeSeen();
    navigate(path, { replace: true });
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white">
      <div
        className="absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          aspectRatio: "841 / 1870",
          height: "100dvh",
        }}
      >
        <img
          src={welcomePoster}
          alt={t("welcome.posterAlt")}
          className="h-full w-full select-none"
          draggable="false"
        />

        {/* Real hotspots aligned over the artwork's "Get Started" button */}
        <button
          type="button"
          onClick={() => go("/register")}
          aria-label={t("welcome.getStarted")}
          className="absolute touch-manipulation rounded-full transition active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: "17.25%", top: "79.95%", width: "65.4%", height: "5.35%" }}
        />

        {/* Real hotspot over "Already a Donor? Sign In" */}
        <button
          type="button"
          onClick={() => go("/login")}
          aria-label={t("welcome.signIn")}
          className="absolute touch-manipulation rounded-full transition active:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: "56.9%", top: "86%", width: "14%", height: "4.5%" }}
        />
      </div>
    </div>
  );
}
