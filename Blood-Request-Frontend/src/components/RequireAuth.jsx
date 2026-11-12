import { Navigate, Outlet } from 'react-router-dom'
import { isLoggedIn } from '../lib/auth'
import { isNativeApp } from '../lib/platform'

export default function RequireAuth() {
  if (!isLoggedIn()) {
    // Native app → always start on the welcome screen; web → login.
    return <Navigate to={isNativeApp() ? '/welcome' : '/hospital/login'} replace />
  }

  return <Outlet />
}

export function GuestOnly({ children }) {
  if (isLoggedIn()) {
    return <Navigate to="/" replace />
  }

  return children
}
