import {
  Activity,
  ArrowRight,
  ClipboardList,
  HeartPulse,
  PhoneCall,
  ShieldCheck,
  Siren,
} from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen, markWelcomeSeen } from '../lib/firstRun'

/**
 * First-launch welcome screen — shows the blood bank details ONCE per fresh
 * install (Android wipes app data on uninstall ⇒ shown again). "Next" sends
 * the user to the hospital login page.
 */
export default function WelcomePage() {
  const { t } = useLanguage()
  const navigate = useNavigate()

  // Already welcomed (or signed in) — never show this again.
  if (isWelcomeSeen()) {
    return <Navigate to={isLoggedIn() ? '/' : '/hospital/login'} replace />
  }

  const handleNext = () => {
    markWelcomeSeen()
    navigate('/hospital/login', { replace: true })
  }

  const features = [
    { icon: Siren, title: t('side.f1Title'), text: t('side.f1Text') },
    { icon: Activity, title: t('side.f2Title'), text: t('side.f2Text') },
    { icon: ClipboardList, title: t('side.f3Title'), text: t('side.f3Text') },
    { icon: ShieldCheck, title: t('side.f4Title'), text: t('side.f4Text') },
  ]

  const stats = [
    { value: '38', label: t('side.statDistricts') },
    { value: '8', label: t('side.statBloodGroups') },
    { value: '24×7', label: t('side.statSupport') },
  ]

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-red-950 via-red-800 to-red-600 text-white">
      {/* Decorative glows + dot pattern */}
      <div className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-red-400/20 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-6 pb-32 pt-8 sm:px-10 sm:pt-12 lg:max-w-2xl">
        {/* Brand row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
              <HeartPulse size={26} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight">{t('app.shortName')}</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200">
                {t('app.brandSub')}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-white/25">
            {t('side.portal')}
          </span>
        </div>

        {/* Hero copy */}
        <div className="mt-6 flex-1 sm:mt-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-200 sm:text-xs">
            {t('side.network')}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold leading-snug sm:mt-3 sm:text-4xl sm:leading-tight">
            {t('side.heroLine1')}
            <br />
            {t('side.heroLine2')}
          </h1>
          <p className="mt-2 max-w-md text-xs leading-5 text-red-100 sm:mt-4 sm:text-sm sm:leading-6">
            {t('side.heroDesc')}
          </p>

          {/* Feature cards */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-7 sm:gap-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex items-start gap-2 rounded-xl bg-white/10 p-2.5 ring-1 ring-white/15 backdrop-blur sm:gap-3 sm:p-3.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-red-700 sm:h-9 sm:w-9">
                  <feature.icon size={16} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold leading-tight sm:text-[13px]">
                    {feature.title}
                  </span>
                  <span className="mt-0.5 hidden text-[10px] leading-4 text-red-100 min-[430px]:block sm:text-xs sm:leading-4">
                    {feature.text}
                  </span>
                </span>
              </div>
            ))}
          </div>

          {/* Stats strip */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-white/20 rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur sm:mt-6">
            {stats.map((stat) => (
              <div key={stat.label} className="px-2 py-2.5 text-center sm:px-4 sm:py-3.5">
                <p className="text-base font-bold sm:text-xl">{stat.value}</p>
                <p className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-red-200 sm:text-[11px]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Helpline */}
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-black/25 px-4 py-3 ring-1 ring-white/20 sm:mt-6 sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-red-700">
              <PhoneCall size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-red-200 sm:text-[11px]">
                {t('side.helpline')}
              </p>
              <p className="text-xl font-bold leading-none tracking-wide sm:text-2xl">108</p>
            </div>
          </div>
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
  )
}
