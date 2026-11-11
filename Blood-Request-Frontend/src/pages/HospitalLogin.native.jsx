import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  CircleAlert,
  Eye,
  EyeOff,
  FlaskConical,
  HeartPulse,
  Info,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react'
import AuthSidePanel from '../components/AuthSidePanel'
import ForgotPassword from '../components/ForgotPassword'
import { demoLoginHospital, getRememberedEmail, loginUser, setRememberedEmail } from '../lib/auth'
import { DEMO_LOGIN_ENABLED } from '../lib/demoLogin'
import { useLanguage } from '../context/useLanguage'
import s from '../components/auth/AuthLogin.module.css'

const HospitalLogin = ({ onLogin, onRegister }) => {
  const { t } = useLanguage()
  const [view, setView] = useState('login')
  const [email, setEmail] = useState(getRememberedEmail)
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(() => getRememberedEmail() !== '')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  // TEMP-DEMO-LOGIN: shared login runner (extracted from handleLogin for demo reuse)
  const doLogin = async (emailVal, pwVal) => {
    setLoading(true)
    try {
      await loginUser({ email: emailVal, password: pwVal })
      setRememberedEmail(emailVal, remember)
      toast.success(t('login.toastSuccess'))
      if (onLogin) {
        onLogin()
      }
    } catch (err) {
      setError(err.message || t('login.errInvalid'))
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (!email || !password) {
      setError(t('login.errRequired'))
      return
    }

    await doLogin(email, password)
  }

  // TEMP-DEMO-LOGIN: frontend-only demo session (no backend). Removal: delete demoLoginHospital + demoLogin.js + 401 guard in api.js + demo box here + login.demoOffline key.
  const handleDemoLogin = async () => {
    if (loading) return
    setError('')
    setNotice('')
    try {
      demoLoginHospital()
      toast.success(t('login.toastSuccess'))
      if (onLogin) {
        onLogin()
      }
    } catch (err) {
      setError(err.message || t('login.errInvalid'))
    }
  }

  const handleForgotBack = (returnedEmail, successMessage) => {
    if (returnedEmail) setEmail(returnedEmail)
    if (successMessage) {
      setNotice(successMessage)
      toast.success(successMessage)
    }
    setError('')
    setView('login')
  }

  return (
    <div className={s['login-page']}>
      <div className="fixed inset-x-0 top-0 z-[60] h-[var(--sa-top)] bg-black" aria-hidden="true" />
      {/* ================= LEFT SECTION (welcome screen fresh-install ku; login page-la mobile-ku vennam) ================= */}
      <AuthSidePanel showOnMobile={false} />

      {/* ================= RIGHT SECTION ================= */}
      <div className={s['login-section']}>
        <div className={s['login-card']}>
          <div className={s['login-icon']}>
            <HeartPulse size={32} />
          </div>

          {view === 'forgot' ? (
            <ForgotPassword email={email} onBack={handleForgotBack} />
          ) : (
            <>
              <p className={s['card-badge']}>{t('side.portal')}</p>
              <h2>{t('login.title')}</h2>
              <p className={s['login-subtitle']}>{t('login.subtitle')}</p>

              <form onSubmit={handleLogin}>
                {/* EMAIL */}
                <div className={s['form-group']}>
                  <label htmlFor="login-email">
                    {t('login.email')}
                    <span className={s.required} aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className={s['input-wrapper']}>
                    <span className={s['input-icon']} aria-hidden="true">
                      <Mail />
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      placeholder="hospital@example.com"
                      value={email}
                      autoComplete="email"
                      disabled={loading}
                      aria-required="true"
                      aria-invalid={error ? 'true' : undefined}
                      aria-describedby={error ? 'login-error' : undefined}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div className={s['form-group']}>
                  <label htmlFor="login-password">
                    {t('login.password')}
                    <span className={s.required} aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className={s['input-wrapper']}>
                    <span className={s['input-icon']} aria-hidden="true">
                      <Lock />
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('login.phPassword')}
                      value={password}
                      autoComplete="current-password"
                      disabled={loading}
                      aria-required="true"
                      aria-invalid={error ? 'true' : undefined}
                      aria-describedby={error ? 'login-error' : undefined}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className={s['password-toggle']}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>

                {/* REMEMBER + FORGOT */}
                <div className="mb-6 flex items-center justify-between">
                  <label className="flex cursor-pointer select-none items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 accent-red-600"
                    />
                    {t('login.rememberMe')}
                  </label>
                  <button
                    type="button"
                    className={s['forgot-password']}
                    onClick={() => {
                      setError('')
                      setNotice('')
                      setView('forgot')
                    }}
                  >
                    {t('login.forgot')}
                  </button>
                </div>

                {/* ERROR / NOTICE */}
                {error && (
                  <div className={s['error-message']} role="alert" id="login-error">
                    <CircleAlert size={17} aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}
                {notice && !error && (
                  <div className={s['info-message']} role="status">
                    <Info size={17} aria-hidden="true" />
                    <span>{notice}</span>
                  </div>
                )}

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  className={s['login-button']}
                  disabled={loading}
                  aria-busy={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      {t('login.signingIn')}
                    </>
                  ) : (
                    `${t('login.signIn')} →`
                  )}
                </button>
              </form>

              {/* TEMP-DEMO-LOGIN: demo access box — remove before production */}
              {DEMO_LOGIN_ENABLED ? (
                <div className={s['demo-box']}>
                  <div className={s['demo-head']}>
                    <FlaskConical size={16} aria-hidden="true" />
                    <p>{t('login.demoTitle')}</p>
                    <span className={s['demo-badge']}>Demo</span>
                  </div>
                  <p className={s['demo-hint']}>{t('login.demoHint')}</p>
                  <p className={s['demo-hint']}>{t('login.demoOffline')}</p>
                  <button
                    type="button"
                    className={s['demo-button']}
                    onClick={handleDemoLogin}
                    disabled={loading}
                  >
                    <FlaskConical size={16} aria-hidden="true" />
                    {t('login.demoHospital')}
                  </button>
                </div>
              ) : null}

              <div className={s['or-divider']}>
                <span></span>
                <p>{t('login.or')}</p>
                <span></span>
              </div>

              {/* REGISTER */}
              <p className={s['register-text']}>
                {t('login.newHospital')}{' '}
                <button type="button" onClick={onRegister} className={s['register-link']}>
                  {t('login.registerHere')}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default HospitalLogin
