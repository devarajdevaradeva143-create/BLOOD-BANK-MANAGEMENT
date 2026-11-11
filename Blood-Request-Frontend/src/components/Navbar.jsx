import { Droplet, LogOut, Menu, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn, logoutUser } from '../lib/auth'
import { isNativeApp } from '../lib/platform'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'
import NotificationBell from './NotificationBell'

const links = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/request', key: 'nav.request' },
  { to: '/availability', key: 'nav.availability' },
  { to: '/emergency', key: 'nav.emergency' },
  { to: '/faq', key: 'nav.faq' },
  { to: '/contact', key: 'nav.contact' },
]

function linkClassName({ isActive }) {
  return `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`
}

export default function Navbar() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setOpen(false)
  }

  const authed = isLoggedIn()

  const handleLogout = () => {
    logoutUser()
    toast.success(t('nav.logoutSuccess'))
    setOpen(false)
    navigate('/hospital/login')
  }

  return (
    <nav className="fixed inset-x-0 top-[var(--sa-top)] z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8 2xl:max-w-[1500px]">
        <Link to="/" className="flex min-h-9 min-w-0 shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm shadow-red-600/30">
            <Droplet className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p
              className={`truncate font-bold tracking-tight text-slate-900 sm:hidden dark:text-white ${
                isNativeApp() ? 'text-base' : 'text-sm'
              }`}
            >
              {t('nav.brand')}
            </p>
            <p className={`hidden truncate text-base font-bold tracking-tight text-slate-900 sm:block dark:text-white`}>
              {t('nav.brand')}
            </p>
            <p className={`block truncate text-[10px] leading-tight text-slate-500 sm:text-xs dark:text-slate-400`}>
              {t('app.tagline')}
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClassName}>
              {t(link.key)}
            </NavLink>
          ))}
        </div>

        <div className="flex h-10 shrink-0 items-center gap-1 sm:gap-2">
          <LanguageToggle />
          <ThemeToggle />
          {!isNativeApp() && (
            <span className="hidden lg:inline-flex">
              <NotificationBell />
            </span>
          )}
          {authed ? (
            <>
              <Link
                to="/hospital/home"
                className="hidden h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 lg:flex dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <UserRound size={16} aria-hidden="true" />
                {t('nav.profile')}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 lg:flex dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <LogOut size={16} aria-hidden="true" />
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <Link
              to="/hospital/login"
              className="hidden h-10 items-center rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-sm shadow-red-600/30 transition hover:bg-red-700 lg:flex dark:bg-red-600 dark:hover:bg-red-700"
            >
              {t('nav.login')}
            </Link>
          )}
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition duration-200 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((prev) => !prev)}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem-var(--sa-top))] overflow-y-auto border-b border-slate-200 bg-white shadow-lg shadow-slate-900/5 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 pb-[calc(0.75rem+var(--sa-bottom))] sm:px-6">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `block w-full ${linkClassName({ isActive })}`
                }
                onClick={() => setOpen(false)}
              >
                {t(link.key)}
              </NavLink>
            ))}
            {!isNativeApp() && (
              <NavLink
                to="/notifications"
                className={({ isActive }) =>
                  `block w-full ${linkClassName({ isActive })}`
                }
                onClick={() => setOpen(false)}
              >
                {t('nav.notifications')}
              </NavLink>
            )}
            {authed ? (
              <>
                <Link
                  to="/hospital/home"
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400"
                  onClick={() => setOpen(false)}
                >
                  <UserRound size={16} aria-hidden="true" />
                  {t('nav.profile')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400"
                >
                  <LogOut size={16} aria-hidden="true" />
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <Link
                to="/hospital/login"
                className="mt-1 block w-full rounded-lg bg-red-600 px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-red-700"
                onClick={() => setOpen(false)}
              >
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
