import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { useDonorAuth } from "../context/DonorAuthContext";
import { useLanguage } from "../i18n/LanguageContext";
import { getUnreadCount } from "../lib/api";

function normalizeUnread(res) {
  const value = res?.unread ?? res?.count ?? 0;
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
}

export default function NotificationBell({ onNavigate } = {}) {
  const { isAuthenticated } = useDonorAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  const fetchUnread = useCallback(async () => {
    try {
      const res = await getUnreadCount();
      setUnread(normalizeUnread(res));
    } catch {
      // silent fail — backend may be unreachable
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    fetchUnread();
    const id = setInterval(fetchUnread, 60000);
    const onFocus = () => fetchUnread();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [isAuthenticated, fetchUnread]);

  if (!isAuthenticated) return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (typeof onNavigate === "function") {
          try {
            onNavigate();
          } catch {
            // ignore
          }
        }
        navigate("/notifications");
      }}
      aria-label={t("nav.notifications")}
      title={t("nav.notifications")}
      className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}
