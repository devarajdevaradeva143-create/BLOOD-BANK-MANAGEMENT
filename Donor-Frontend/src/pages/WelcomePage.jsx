import {
  ArrowRight,
  Droplet,
  HeartHandshake,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { useDonorAuth } from "../context/DonorAuthContext";
import { isWelcomeSeen, markWelcomeSeen } from "../lib/firstRun";

const BENEFITS = [
  { key: "save", Icon: Droplet },
  { key: "community", Icon: Users },
  { key: "safe", Icon: ShieldCheck },
  { key: "regular", Icon: HeartHandshake },
];

/**
 * First-launch welcome screen — shows the blood bank details ONCE per fresh
 * install (tab/APK data cleared ⇒ shown again). "Next" sends the user to the
 * login page. Both the donor app and the blood request app share this flow.
 */
export default function WelcomePage() {
  const { t } = useLanguage();
  const { isAuthenticated } = useDonorAuth();
  const navigate = useNavigate();

  // Already welcomed (or signed in) — never show this again.
  if (isWelcomeSeen()) {
    return <Navigate to={isAuthenticated ? "/" : "/login"} replace />;
  }

  const handleNext = () => {
    markWelcomeSeen();
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-red-950 via-red-800 to-red-600 text-white">
      {/* Decorative glows + dot pattern */}
      <div className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-red-400/20 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-6 pb-32 pt-8 sm:px-10 sm:pt-12 lg:max-w-2xl">
        {/* Brand row */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
            <Droplet size={26} className="text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight">{t("nav.brandShort")}</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200">
              {t("nav.brandSub")}
            </p>
          </div>
        </div>

        {/* Hero copy */}
        <div className="mt-6 flex-1 sm:mt-10">
          <h1 className="text-2xl font-extrabold leading-snug sm:text-4xl sm:leading-tight">
            {t("login.info.heading")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-red-100 sm:mt-4 sm:text-base">
            {t("login.info.description")}
          </p>

          {/* Benefits */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:gap-3">
            {BENEFITS.map(({ key, Icon }) => (
              <div
                key={key}
                className="flex items-start gap-2 rounded-xl bg-white/10 p-2.5 ring-1 ring-white/15 backdrop-blur sm:gap-3 sm:p-3.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-red-700 sm:h-9 sm:w-9">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold leading-tight sm:text-[13px]">
                    {t(`login.benefit.${key}.title`)}
                  </span>
                  <span className="mt-0.5 hidden text-[10px] leading-4 text-red-100 min-[430px]:block sm:text-[11px]">
                    {t(`login.benefit.${key}.text`)}
                  </span>
                </span>
              </div>
            ))}
          </div>

          {/* Quote */}
          <p className="mt-6 text-sm font-semibold italic text-red-100 sm:mt-8 sm:text-base">
            “{t("login.illustration")}”
          </p>
        </div>

        {/* Next button — gradient footer bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/40 to-transparent p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6 lg:flex lg:justify-end">
          <button
            type="button"
            onClick={handleNext}
            className="pointer-events-auto mx-auto flex h-14 w-full max-w-xl items-center justify-center gap-3 rounded-2xl bg-white text-red-700 shadow-2xl transition active:scale-[0.99] sm:h-16 lg:max-w-xs"
          >
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-extrabold tracking-wide">Next</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-400">
                அடுத்து
              </span>
            </span>
            <ArrowRight size={26} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
