import { Navigate, Outlet } from 'react-router-dom'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen } from '../lib/firstRun'
import { isNativeApp } from '../lib/platform'

export default function RequireAuth() {
  if (!isLoggedIn()) {
    // Native fresh install → welcome/onboarding screen first; otherwise straight to login.
    const fresh = isNativeApp() && !isWelcomeSeen()
    return <Navigate to={fresh ? '/welcome' : '/hospital/login'} replace />
  }

  return <Outlet />
}

export function GuestOnly({ children }) {
  if (isLoggedIn()) {
    return <Navigate to="/" replace />
  }

  return children
}
