import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  CircleAlert,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Sparkles,
} from 'lucide-react'
import AuthSidePanel from '../components/AuthSidePanel'
import { useLanguage } from '../context/useLanguage'
import { registerHospital } from '../lib/auth'
import {
  generateStrongPassword,
  getPasswordStrength as getStrengthLabel,
} from '../utils/passwordStrength'
import s from '../components/auth/AuthRegister.module.css'

const HospitalRegister = ({ onSuccess, onLogin }) => {
  const { t } = useLanguage()
  const [form, setForm] = useState({
    hospitalName: '',
    registrationNumber: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })

    setError('')
  }

  const getPasswordStrength = () => {
    const password = form.password

    if (!password) return 0

    let score = 0

    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/[a-z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++

    return score
  }

  const strengthLabel = getStrengthLabel(form.password)
  const passwordStrength =
    !form.password ? 0 : strengthLabel === 'weak' ? 2 : strengthLabel === 'medium' ? 4 : 5

  const strengthMeta =
    passwordStrength === 0
      ? null
      : passwordStrength <= 2
        ? { cssClass: 'weak', label: t('reg.strengthWeak') }
        : passwordStrength === 3
          ? { cssClass: 'medium', label: t('reg.strengthFair') }
          : passwordStrength === 4
            ? { cssClass: 'medium', label: t('reg.strengthGood') }
            : { cssClass: 'strong', label: t('reg.strengthStrong') }

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword()
    setForm((f) => ({ ...f, password: generated, confirmPassword: generated }))
    setError('')
  }

  const handleRegister = async (e) => {
    e.preventDefault()

    setError('')

    if (
      !form.hospitalName ||
      !form.registrationNumber ||
      !form.email ||
      !form.phone ||
      !form.address ||
      !form.password ||
      !form.confirmPassword
    ) {
      setError(t('reg.errAllFields'))
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError(t('reg.errEmailInvalid'))
      return
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError(t('reg.errPhone'))
      return
    }

    if (form.password.length < 8) {
      setError(t('reg.errPwLength'))
      return
    }

    if (!/[A-Z]/.test(form.password)) {
      setError(t('reg.errPwUpper'))
      return
    }

    if (!/[a-z]/.test(form.password)) {
      setError(t('reg.errPwLower'))
      return
    }

    if (!/[0-9]/.test(form.password)) {
      setError(t('reg.errPwNumber'))
      return
    }

    if (!/[^A-Za-z0-9]/.test(form.password)) {
      setError(t('reg.errPwSpecial'))
      return
    }

    if (form.password !== form.confirmPassword) {
      setError(t('reg.errPwMismatch'))
      return
    }

    setLoading(true)

    try {
      // Backend creates the account AND returns a session (auto-login).
      const { confirmPassword, ...payload } = form
      void confirmPassword
      await registerHospital(payload)
      toast.success(t('reg.toastSuccess'))
      if (onSuccess) {
        onSuccess()
      }
    } catch (err) {
      setError(err.message || t('reg.errFailed'))
    } finally {
      setLoading(false)
    }
  }

  const requiredMark = (
    <span className={s.required} aria-hidden="true">
      *
    </span>
  )

  return (
    <div className={s['register-page']}>
      <div className="fixed inset-x-0 top-0 z-[60] h-[var(--sa-top)] bg-black" aria-hidden="true" />
      {/* ================= LEFT SECTION (welcome screen fresh-install ku; register page-la mobile app ku vennam) ================= */}
      <AuthSidePanel showOnMobile={false} />

      {/* ================= RIGHT SECTION ================= */}
      <div className={s['register-section']}>
        <div className="w-full max-w-[600px]">
          {/* Brand (mobile only) */}
          <div className="mb-5 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-600 shadow-md shadow-red-200">
              <HeartPulse size={24} className="text-white" />
            </div>
            <div className="text-left">
              <p className="text-base font-bold leading-tight text-[#102a43]">{t('app.shortName')}</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-red-600">
                {t('app.brandSub')}
              </p>
            </div>
          </div>

          <div className={s['register-card']}>
            <div className={s['register-head']}>
              <div className={s['register-icon']}>
                <HeartPulse size={28} />
              </div>
              <div className={s['register-head-copy']}>
                <p className={s['card-badge']}>{t('reg.badge')}</p>
                <h2>{t('reg.title')}</h2>
              </div>
            </div>
            <p className={s['register-subtitle']}>{t('reg.subtitle')}</p>

            {/* Form */}
            <form onSubmit={handleRegister}>
              {/* Hospital Information */}
              <h3 className={s['form-section-title']}>{t('reg.hospitalInfo')}</h3>

              {/* Row 1 */}
              <div className={s['form-row']}>
                {/* Hospital Name */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-hospital-name">
                    {t('reg.hospitalName')} {requiredMark}
                  </label>
                  <input
                    id="reg-hospital-name"
                    name="hospitalName"
                    value={form.hospitalName}
                    onChange={handleChange}
                    placeholder={t('reg.phHospitalName')}
                  />
                </div>

                {/* Registration Number */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-number">
                    {t('reg.registrationNo')} {requiredMark}
                  </label>
                  <input
                    id="reg-number"
                    name="registrationNumber"
                    value={form.registrationNumber}
                    onChange={handleChange}
                    placeholder={t('reg.phRegNo')}
                  />
                </div>
              </div>

              {/* Row 2 */}
              <div className={s['form-row']}>
                {/* Email */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-email">
                    {t('reg.email')} {requiredMark}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="hospital@example.com"
                  />
                </div>

                {/* Phone */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-phone">
                    {t('reg.phone')} {requiredMark}
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    name="phone"
                    maxLength={10}
                    inputMode="numeric"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder={t('reg.phPhone')}
                  />
                </div>
              </div>

              {/* Address */}
              <div className={s['register-field']}>
                <label htmlFor="reg-address">
                  {t('reg.address')} {requiredMark}
                </label>
                <input
                  id="reg-address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder={t('reg.phAddress')}
                />
              </div>

              {/* Account Security */}
              <h3 className={s['form-section-title']}>{t('reg.accountSecurity')}</h3>

              {/* Password Row */}
              <div className={s['form-row']}>
                {/* Password */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-password">
                    {t('reg.password')} {requiredMark}
                  </label>
                  <div className={s['password-box']}>
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder={t('reg.phPassword')}
                    />
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      aria-label={t('reg.generatePassword')}
                      title={t('reg.generatePasswordTitle')}
                    >
                      <Sparkles size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? t('reg.hidePassword') : t('reg.showPassword')}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {/* Strength */}
                  {form.password ? (
                    <div className={`${s['password-strength']} ${s[strengthMeta.cssClass]}`}>
                      <div className={s['strength-meter']}>
                        {[1, 2, 3, 4, 5].map((level) => (
                          <span
                            key={level}
                            className={`${s['strength-seg']} ${
                              passwordStrength >= level ? s['seg-on'] : ''
                            }`}
                          />
                        ))}
                      </div>
                      <p>
                        {t('reg.strengthHint').replace('{label}', strengthMeta.label)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[12px] text-slate-400">
                      {t('reg.strengthEmpty')}
                    </p>
                  )}
                </div>

                {/* Confirm */}
                <div className={s['register-field']}>
                  <label htmlFor="reg-confirm">
                    {t('reg.confirmPassword')} {requiredMark}
                  </label>
                  <div className={s['password-box']}>
                    <input
                      id="reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder={t('reg.phConfirmPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={
                        showConfirmPassword ? t('reg.hidePassword') : t('reg.showPassword')
                      }
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {form.confirmPassword && (
                    <p
                      className={`mt-2 text-[12px] font-semibold ${
                        form.password === form.confirmPassword
                          ? 'text-emerald-600'
                          : 'text-red-600'
                      }`}
                    >
                      {form.password === form.confirmPassword
                        ? t('reg.match')
                        : t('reg.notMatch')}
                    </p>
                  )}
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className={s['register-error']} role="alert">
                  <CircleAlert size={17} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {/* Register Button */}
              <button type="submit" className={s['register-button']} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    {t('reg.creating')}
                  </>
                ) : (
                  <>
                    {t('reg.createAccount')} →
                  </>
                )}
              </button>
            </form>

            {/* Login */}
            <p className={s['already-account']}>
              {t('reg.haveAccount')}{' '}
              <button type="button" onClick={onLogin}>
                {t('reg.signIn')}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HospitalRegister
