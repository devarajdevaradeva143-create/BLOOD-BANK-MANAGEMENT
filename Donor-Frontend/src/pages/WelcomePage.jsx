import { Navigate, useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { useDonorAuth } from "../context/DonorAuthContext";
import { isWelcomeSeen, markWelcomeSeen } from "../lib/firstRun";
import { isNativeApp } from "../lib/platform";
import welcomePoster from "../assets/welcome-poster.png";

/**
 * First-launch welcome screen — the Donor App poster shown ONCE per fresh
 * install. The poster's baked-in "Get Started" and "Already a Donor? Sign In"
 * controls have real buttons overlaid on top so they actually work.
 */
export default function WelcomePage() {
  const { t } = useLanguage();
  const { isAuthenticated } = useDonorAuth();
  const navigate = useNavigate();

  // Already welcomed (or signed in) — never show this again.
  // Web browsers go straight to login (legacy behavior).
  if (isWelcomeSeen() || !isNativeApp()) {
    return <Navigate to={isAuthenticated ? "/" : "/login"} replace />;
  }

  const go = (path) => {
    markWelcomeSeen();
    navigate(path, { replace: true });
  };

  return (
    <div className="relative h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full overflow-x-hidden overflow-y-auto bg-white">
      <div
        className="absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          width: "max(100vw, calc(100dvh * 1280 / 1904))",
          aspectRatio: "1280 / 1904",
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
          style={{ left: "22.5%", top: "80.5%", width: "55%", height: "7.7%" }}
        />

        {/* Real hotspot over "Already a Donor? Sign In" */}
        <button
          type="button"
          onClick={() => go("/login")}
          aria-label={t("welcome.signIn")}
          className="absolute touch-manipulation rounded-full transition active:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: "30%", top: "88.4%", width: "40%", height: "4.6%" }}
        />
      </div>
    </div>
  );
}
