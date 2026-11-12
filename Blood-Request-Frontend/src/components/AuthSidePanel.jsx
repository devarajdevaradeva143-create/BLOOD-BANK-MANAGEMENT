import {
  Activity,
  ClipboardList,
  HeartPulse,
  PhoneCall,
  ShieldCheck,
  Siren,
} from 'lucide-react'
import { useLanguage } from '../context/useLanguage'
import { isNativeApp, webBrand } from '../lib/platform'

export default function AuthSidePanel({ showOnMobile = true }) {
  const { t, lang } = useLanguage()
  // Native app pages can hide the panel on small screens; web (browser) should show it on mobile web when enabled.
  const mobileVisible = showOnMobile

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
    <div
      className={
        mobileVisible
          ? 'relative flex w-full flex-col overflow-hidden bg-gradient-to-br from-red-950 via-red-800 to-red-600 text-white lg:w-1/2'
          : 'relative hidden flex-col overflow-hidden bg-gradient-to-br from-red-950 via-red-800 to-red-600 text-white lg:flex lg:w-1/2'
      }
    >
      {/* Decorative glows + dot pattern */}
      <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-red-400/20 blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 lg:px-12 lg:py-10 xl:px-16">
        {/* Brand row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
              <HeartPulse size={26} className="text-white" />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight">
                {isNativeApp() ? t('app.shortName') : webBrand(lang)}
              </p>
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
        <div className="mt-5 lg:mt-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-200 sm:text-xs">
            {t('side.network')}
          </p>
          <h2 className="mt-2 text-2xl font-bold leading-tight sm:mt-3 sm:text-3xl xl:text-4xl">
            {t('side.heroLine1')}
            <br />
            {t('side.heroLine2')}
          </h2>
          <p className="mt-2 max-w-md text-xs leading-5 text-red-100 sm:mt-3 sm:text-sm sm:leading-6">
            {t('side.heroDesc')}
          </p>

          {/* Feature cards */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-7 sm:gap-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex items-start gap-2 rounded-xl bg-white/10 p-2 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15 sm:gap-3 sm:p-3.5"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-red-700 sm:h-9 sm:w-9">
                  <feature.icon size={16} className="sm:hidden" />
                  <feature.icon size={18} className="hidden sm:block" />
                </span>
                <span>
                  <span className="block text-[10px] font-bold leading-tight sm:text-[13px]">{feature.title}</span>
                  <span className="mt-0.5 hidden text-xs leading-4 text-red-100 min-[430px]:block">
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
        </div>

        {/* Emergency helpline footer */}
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-black/25 px-4 py-3 ring-1 ring-white/20 sm:gap-4 sm:px-5 sm:py-4 lg:mt-10">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-red-700 sm:h-11 sm:w-11">
              <PhoneCall size={17} className="sm:hidden" />
              <PhoneCall size={19} className="hidden sm:block" />
            </span>
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-red-200 sm:text-[11px]">
                {t('side.helpline')}
              </p>
              <p className="text-xl font-bold leading-none tracking-wide sm:text-2xl">108</p>
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-red-100">
            <ShieldCheck size={15} />
            {t('side.secure')}
          </p>
        </div>
      </div>

      {/* Bottom accent */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-white/30 via-white/80 to-white/30" />
    </div>
  )
}
