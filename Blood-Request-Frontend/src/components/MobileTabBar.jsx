import { Bell, Droplet, House, Phone, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isNativeApp } from '../lib/platform'

const TABS = [
  { key: 'home', to: '/', icon: House, label: 'tab.home' },
  { key: 'request', to: '/request', icon: Droplet, label: 'tab.request' },
  { key: 'alerts', to: '/notifications', icon: Bell, label: 'tab.alerts' },
  { key: 'contact', to: '/contact', icon: Phone, label: 'tab.contact' },
  { key: 'account', to: '/hospital/home', icon: UserRound, label: 'tab.account', match: '/hospital' },
]

export default function MobileTabBar() {
  const { t } = useLanguage()
  const { pathname } = useLocation()

  if (!isNativeApp()) return null

  const isActive = (tab) => {
    if (tab.match) return pathname.startsWith(tab.match)
    if (tab.to === '/') return pathname === '/'
    return pathname.startsWith(tab.to)
  }

  return (
    <nav
      aria-label={t('tab.navLabel')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 pb-[var(--sa-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)] backdrop-blur supports-[backdrop-filter]:bg-white/80 lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
        {TABS.map((tab) => {
          const active = isActive(tab)
          return (
            <Link
              key={tab.key}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 pt-2.5 pb-2 text-[10px] font-semibold transition active:scale-95 ${
                active
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 h-0.5 w-8 rounded-full transition ${
                  active ? 'bg-red-600 dark:bg-red-400' : 'bg-transparent'
                }`}
              />
              <tab.icon
                className="h-5 w-5 shrink-0"
                strokeWidth={active ? 2.5 : 2}
                aria-hidden="true"
              />
              <span className="w-full truncate text-center leading-tight">{t(tab.label)}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
