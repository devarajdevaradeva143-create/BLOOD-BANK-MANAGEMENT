import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { SystemBarType, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen, markWelcomeSeen } from '../lib/firstRun'
import { isNativeApp } from '../lib/platform'
import welcomePoster from '../assets/welcome-poster.png'

/**
 * First-launch welcome screen — the Blood Request App poster shown ONCE per
 * fresh install (Android wipes app data on uninstall ⇒ shown again). The
 * poster's baked-in "Get Started" and "Sign In" controls have real buttons
 * overlaid on top so they actually work.
 *
 * The poster is portrait artwork (720 × 1080) while phones are much taller
 * (9:20+), so we fill the available height and let the sides crop instead of
 * showing large white bands above/below the artwork. The top of this poster
 * is near-white, so the status-bar icons must stay dark.
 */
export default function WelcomePage() {
  const { t } = useLanguage()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isNativeApp()) return undefined
    SystemBars.setStyle({ style: SystemBarsStyle.Light, bar: SystemBarType.StatusBar }).catch(() => {})
    SystemBars.setStyle({ style: SystemBarsStyle.Light, bar: SystemBarType.NavigationBar }).catch(() => {})
    return () => {
      SystemBars.setStyle({ style: SystemBarsStyle.Default, bar: SystemBarType.StatusBar }).catch(() => {})
      SystemBars.setStyle({ style: SystemBarsStyle.Default, bar: SystemBarType.NavigationBar }).catch(() => {})
    }
  }, [])

  // Already welcomed (or signed in) — never show this again.
  if (isWelcomeSeen()) {
    return <Navigate to={isLoggedIn() ? '/' : '/hospital/login'} replace />
  }

  const go = (path) => {
    markWelcomeSeen()
    navigate(path, { replace: true })
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white">
      <div
        className="absolute left-1/2 top-[var(--sa-top)] -translate-x-1/2"
        style={{
          aspectRatio: '720 / 1080',
          height: 'calc(100dvh - var(--sa-top) - var(--sa-bottom))',
        }}
      >
        <img
          src={welcomePoster}
          alt={t('welcome.posterAlt')}
          className="h-full w-full select-none"
          draggable="false"
        />

        {/* Real hotspots aligned over the artwork's "Get Started" button */}
        <button
          type="button"
          onClick={() => go('/hospital/register')}
          aria-label={t('welcome.getStarted')}
          className="absolute touch-manipulation rounded-full transition active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: '21%', top: '82.2%', width: '58%', height: '6.2%' }}
        />

        {/* Real hotspot over "Already have an account? Sign In" */}
        <button
          type="button"
          onClick={() => go('/hospital/login')}
          aria-label={t('welcome.signIn')}
          className="absolute touch-manipulation rounded-full transition active:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: '28%', top: '89.9%', width: '44%', height: '4.8%' }}
        />
      </div>
    </div>
  )
}
