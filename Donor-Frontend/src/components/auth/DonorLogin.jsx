import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Droplet,
  Eye,
  EyeOff,
  FlaskConical,
  HeartHandshake,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";
import s from "./DonorLogin.module.css";
import ForgotPassword from "./ForgotPassword";
import { useDonorAuth } from "../../context/DonorAuthContext";
import { useLanguage } from "../../i18n/LanguageContext";
import { loginDonor, setAccessToken } from "../../lib/api";
import { DEMO_DONOR, DEMO_LOGIN_ENABLED, DEMO_TOKEN } from "../../lib/demoLogin";
import { saveLocalDonor } from "../../services/authApi";
import { isNativeApp } from "../../lib/platform";

const BENEFITS = [
  { key: "save", Icon: Droplet },
  { key: "community", Icon: Users },
  { key: "safe", Icon: ShieldCheck },
  { key: "regular", Icon: HeartHandshake },
];

export default function DonorLogin() {
  const { login } = useDonorAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    () => location.state?.registeredEmail ?? ""
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState(() =>
    location.state?.justRegistered ? t("login.registered.success") : ""
  );
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("login");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNote("");

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      setError(t("login.error.emailRequired"));
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setError(t("login.error.emailInvalid"));
      return;
    }
    if (!password) {
      setError(t("login.error.passwordRequired"));
      return;
    }

    setLoading(true);
    try {
      const data = await loginDonor(trimmedEmail, password);
      if (data?.user) saveLocalDonor(data.user);
      login(trimmedEmail);
      const from = location.state?.from?.pathname ?? "/";
      // Native: push (back button walks down to the login page). Web: legacy replace.
      navigate(from, isNativeApp() ? undefined : { replace: true });
    } catch (err) {
      const message = String(err?.message || "");
      if (message.includes("Unable to reach server")) {
        setError(t("login.error.network"));
      } else if (message.includes("Invalid email or password")) {
        setError(t("login.error.invalid"));
      } else {
        setError(message || t("login.error.invalid"));
      }
    } finally {
      setLoading(false);
    }
  };

  // TEMP-DEMO-LOGIN: frontend-only demo session (no backend). Remove with demoLogin.js.
  const handleDemoLogin = () => {
    if (loading) return;
    setError("");
    setNote("");
    try {
      setAccessToken(DEMO_TOKEN);
      saveLocalDonor(DEMO_DONOR);
      login(DEMO_DONOR.email);
      const from = location.state?.from?.pathname ?? "/";
      // Native: push (back button walks down to the login page). Web: legacy replace.
      navigate(from, isNativeApp() ? undefined : { replace: true });
    } catch (err) {
      setError(err?.message || t("login.error.invalid"));
    }
  };

  const handleForgotPassword = () => {
    setError("");
    setNote("");
    setView("forgot");
  };

  const handleForgotBack = (emailUsed = "", message = "") => {
    setView("login");
    if (emailUsed) setEmail(emailUsed);
    setError("");
    setNote(message);
  };

  const handleRegister = () => {
    navigate("/register");
  };

  return (
    <div className={s["login-page"]}>
      <div className="fixed inset-x-0 top-0 z-[60] h-[var(--sa-top)] bg-black" aria-hidden="true" />
      {/* LEFT SECTION — blood bank details (welcome screen-la fresh install ku mattum; mobile-la hide) */}
      <div className={isNativeApp() ? `${s["login-info"]} ${s["hide-info-mobile"]}` : s["login-info"]}>
        <span className={s["hero-blob-1"]} aria-hidden="true" />
        <span className={s["hero-blob-2"]} aria-hidden="true" />
        <span className={s["hero-blob-3"]} aria-hidden="true" />

        <div className={s.brand}>
          <div className={s["brand-icon"]}>
            <HeartHandshake size={28} />
          </div>
          <div>
            <h1>{t("nav.brandShort")}</h1>
            <p>{t("nav.brandSub")}</p>
          </div>
        </div>

        <div className={s["info-content"]}>
          <h2>{t("login.info.heading")}</h2>

          <p className={s["info-description"]}>{t("login.info.description")}</p>

          <div className={s.benefits}>
            {BENEFITS.map(({ key, Icon }) => (
              <div className={s.benefit} key={key}>
                <span className={s["benefit-icon"]}>
                  <Icon />
                </span>
                <div>
                  <h3>{t(`login.benefit.${key}.title`)}</h3>
                  <p>{t(`login.benefit.${key}.text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={s["blood-illustration"]}>
          <div className={s["blood-drop"]}>
            <Droplet />
          </div>
          <p>{t("login.illustration")}</p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className={s["login-section"]}>
        <div className={s["login-card"]}>
          <div className={s["login-icon"]}>
            <Droplet size={32} />
          </div>

          {view === "forgot" ? (
            <ForgotPassword email={email} onBack={handleForgotBack} />
          ) : (
            <>
              <p className={s["card-badge"]}>{t("login.portal")}</p>
              <h2>{t("login.title")}</h2>
              <p className={s["login-subtitle"]}>
                {t("login.subtitle")}
              </p>

              <form onSubmit={handleSubmit}>
            {/* EMAIL */}
            <div className={s["form-group"]}>
              <label htmlFor="login-email">
                {t("login.email")}
                <span className={s.required} aria-hidden="true">
                  *
                </span>
              </label>
              <div className={s["input-wrapper"]}>
                <span className={s["input-icon"]} aria-hidden="true">
                  <Mail />
                </span>
                <input
                  id="login-email"
                  type="email"
                  placeholder={t("login.emailPlaceholder")}
                  value={email}
                  autoComplete="email"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={error ? "true" : undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className={s["form-group"]}>
              <label htmlFor="login-password">
                {t("login.password")}
                <span className={s.required} aria-hidden="true">
                  *
                </span>
              </label>
              <div className={s["input-wrapper"]}>
                <span className={s["input-icon"]} aria-hidden="true">
                  <Lock />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("login.passwordPlaceholder")}
                  value={password}
                  autoComplete="current-password"
                  disabled={loading}
                  aria-required="true"
                  aria-invalid={error ? "true" : undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className={s["password-toggle"]}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  title={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            {/* FORGOT PASSWORD */}
            <div className={s["forgot-container"]}>
              <button
                type="button"
                className={s["forgot-password"]}
                onClick={handleForgotPassword}
              >
                {t("login.forgot")}
              </button>
            </div>

            {/* ERROR / NOTE */}
            {error && (
              <div className={s["error-message"]} role="alert" id="login-error">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {note && !error && (
              <div className={s["info-message"]} role="status">
                <Info size={17} aria-hidden="true" />
                <span>{note}</span>
              </div>
            )}

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              className={s["login-button"]}
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {t("login.submitting")}
                </>
              ) : (
                `${t("login.submit")} →`
              )}
            </button>
          </form>

          {/* TEMP-DEMO-LOGIN: demo access box — remove before production */}
          {DEMO_LOGIN_ENABLED ? (
            <div className={s["demo-box"]}>
              <div className={s["demo-head"]}>
                <FlaskConical size={16} aria-hidden="true" />
                <p>{t("login.demoTitle")}</p>
                <span className={s["demo-badge"]}>Demo</span>
              </div>
              <p className={s["demo-hint"]}>{t("login.demoHint")}</p>
              <p className={s["demo-hint"]}>{t("login.demoOffline")}</p>
              <button
                type="button"
                className={s["demo-button"]}
                onClick={handleDemoLogin}
                disabled={loading}
              >
                <FlaskConical size={16} aria-hidden="true" />
                {t("login.demoDonor")}
              </button>
            </div>
          ) : null}

          <div className={s["or-divider"]}>
            <span></span>
            <p>{t("login.or")}</p>
            <span></span>
          </div>

          {/* REGISTER */}
          <p className={s["register-text"]}>
            {t("login.noAccount")}{" "}
            <button
              type="button"
              onClick={handleRegister}
              className={s["register-link"]}
            >
              {t("login.register")}
            </button>
          </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
