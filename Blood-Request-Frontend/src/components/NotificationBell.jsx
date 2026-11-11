import { Bell, BellRing } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { getUnreadCount } from '../lib/api'

const POLL_MS = 60_000

function normalizeUnread(payload) {
  if (typeof payload === 'number') return payload
  const n = payload?.unread ?? payload?.count ?? 0
  const parsed = Number(n)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

export default function NotificationBell() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [unread, setUnread] = useState(0)

  const authed = isLoggedIn()

  const refresh = useCallback(async () => {
    if (!isLoggedIn()) return
    try {
      const countRes = await getUnreadCount()
      setUnread(normalizeUnread(countRes))
    } catch {
      /* silent fail — backend may be unreachable */
    }
  }, [])

  useEffect(() => {
    if (!authed) return
    refresh()
    const id = setInterval(refresh, POLL_MS)
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', onFocus)
    }
  }, [authed, refresh])

  if (!authed) return null

  return (
    <button
      type="button"
      onClick={() => navigate('/notifications')}
      aria-label={t('nav.notifications')}
      title={t('nav.notifications')}
      className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition duration-200 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {unread > 0 ? (
        <BellRing className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Bell className="h-5 w-5" aria-hidden="true" />
      )}
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white shadow-sm shadow-red-600/40">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  )
}
