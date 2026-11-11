import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bell, BellRing } from 'lucide-react';
import { getUnreadNotificationCount } from '../../lib/api';

const POLL_INTERVAL_MS = 60_000;

interface NotificationBellProps {
  /** Route the bell links to. */
  to?: string;
}

export function NotificationBell({ to = '/notifications' }: NotificationBellProps) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) setUnread(count);
      } catch {
        // Leave the current count as-is when the request fails.
      }
    };

    void load();

    const interval = window.setInterval(() => {
      void load();
    }, POLL_INTERVAL_MS);

    const onFocus = () => {
      void load();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  return (
    <Link
      to={to}
      className="relative flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 sm:h-9 sm:w-9 dark:text-slate-400 dark:hover:bg-slate-800"
      aria-label="Notifications"
      title="Notifications"
    >
      {unread > 0 ? (
        <BellRing className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
      {unread > 0 ? (
        <span
          className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white"
          aria-hidden="true"
        >
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </Link>
  );
}
