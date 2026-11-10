import { Navigate, Outlet } from 'react-router-dom'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen } from '../lib/firstRun'

export default function RequireAuth() {
  if (!isLoggedIn()) {
    // Fresh install → welcome/onboarding screen first; otherwise straight to login.
    return <Navigate to={isWelcomeSeen() ? '/hospital/login' : '/welcome'} replace />
  }

  return <Outlet />
}

export function GuestOnly({ children }) {
  if (isLoggedIn()) {
    return <Navigate to="/" replace />
  }

  return children
}
