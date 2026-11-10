import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { App as CapacitorApp } from '@capacitor/app';
import { useAuth } from '../context/AuthContext';
import { dismissTopOverlay } from '../lib/backDismiss';

/**
 * Android hardware back-key handling for the Capacitor shell.
 *
 * Registering a `backButton` listener disables Capacitor's default behaviour,
 * so this component owns the whole flow:
 *   1. dismiss the topmost overlay (modal, mobile drawer, fullscreen view),
 *   2. otherwise walk back through the router history,
 *   3. with history exhausted: exit the app from the landing page only,
 *      any other page jumps straight to the landing page instead of closing.
 */

/** React Router keeps the history index in `history.state.idx` (0 = first entry). */
function hasHistory(): boolean {
  const idx = window.history.state?.idx;
  return typeof idx === 'number' && idx > 0;
}

function landingPath(role: string | null | undefined): string {
  if (!role) return '/login';
  return role === 'SuperAdmin' ? '/superadmin/dashboard' : '/dashboard';
}

export function BackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Latest routing context for the long-lived listener, so it does not have to
  // re-subscribe on every navigation.
  const latest = useRef({ navigate, pathname: location.pathname, role: user?.role ?? null });

  useEffect(() => {
    latest.current = { navigate, pathname: location.pathname, role: user?.role ?? null };
  });

  useEffect(() => {
    let cancelled = false;
    let subscription: { remove: () => void } | undefined;

    CapacitorApp.addListener('backButton', () => {
      if (dismissTopOverlay()) return;

      const { navigate: go, pathname, role } = latest.current;

      if (hasHistory()) {
        go(-1);
        return;
      }

      const home = landingPath(role);
      if (pathname === home) CapacitorApp.exitApp();
      else go(home, { replace: true });
    }).then((handle) => {
      if (cancelled) handle.remove();
      else subscription = handle;
    });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  return null;
}
