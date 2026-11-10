import {
  Activity,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  PhoneCall,
  ShieldCheck,
  Siren,
} from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen, markWelcomeSeen } from '../lib/firstRun'

/** Droplet + heartbeat mark — matches the Android splash logo. */
function BrandMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 3.5c0 0-9 11.2-9 17a9 9 0 0 0 18 0c0-5.8-9-17-9-17Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 19h2.3l1.6-3.6 2.4 6.6 2-4.8 1.4 1.8h2.3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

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
    <div className="flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* App bar */}
      <header className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 py-3.5 lg:max-w-lg">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-red-700 text-white shadow-md shadow-red-600/25">
              <BrandMark className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">{t('app.headerTitle')}</p>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                {t('app.headerSub')}
              </p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-red-700 ring-1 ring-inset ring-red-600/15 min-[380px]:inline-flex dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20">
            {t('welcome.portal')}
          </span>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-y-auto px-4 py-4 lg:max-w-lg">
        {/* Hero */}
        <section className="relative shrink-0 overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-6 text-white shadow-xl shadow-red-900/15">
          <BrandMark className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 text-white/10" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-red-100/90">
            {t('side.network')}
          </p>
          <h1 className="mt-3 max-w-xs text-[26px] font-bold leading-[1.15] tracking-tight">
            {t('side.heroLine1')}
            <br />
            {t('side.heroLine2')}
          </h1>
          <p className="mt-2.5 max-w-xs text-[13px] leading-5 text-red-50/90">
            {t('side.heroDesc')}
          </p>
          <div className="mt-4 grid grid-cols-3 divide-x divide-white/15 border-t border-white/20 pt-3.5">
            {stats.map((stat) => (
              <div key={stat.label} className="px-2 text-center first:pl-0 last:pr-0">
                <p className="text-base font-bold leading-none">{stat.value}</p>
                <p className="mt-1 text-[9px] font-medium uppercase tracking-wider text-red-100/80">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature tiles */}
        <section className="mt-3.5 grid shrink-0 grid-cols-2 gap-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-center shadow-sm min-[430px]:flex-row min-[430px]:items-center min-[430px]:justify-start min-[430px]:gap-2.5 min-[430px]:text-left dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20">
                <feature.icon size={16} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold leading-tight">{feature.title}</span>
                <span className="mt-0.5 hidden text-[10px] leading-4 text-slate-500 min-[430px]:block dark:text-slate-400">
                  {feature.text}
                </span>
              </span>
            </div>
          ))}
        </section>

        {/* Emergency helpline */}
        <a
          href="tel:108"
          className="mt-3 flex shrink-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-md shadow-red-600/25">
            <PhoneCall size={17} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              {t('side.helpline')}
            </span>
            <span className="block text-lg font-bold leading-tight">108</span>
          </span>
          <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
        </a>
      </main>

      {/* CTA */}
      <footer className="shrink-0 border-t border-slate-200/80 bg-white px-4 pb-4 pt-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          <button
            type="button"
            onClick={handleNext}
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-red-600 to-red-700 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 active:scale-[0.99]"
          >
            {t('welcome.continue')}
            <ArrowRight
              size={17}
              strokeWidth={2.4}
              className="transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
          <p className="mt-2 text-center text-[10.5px] leading-4 text-slate-400 dark:text-slate-500">
            {t('welcome.footerNote')}
          </p>
        </div>
      </footer>
    </div>
  )
}
