import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { SystemBarType, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { markWelcomeSeen } from '../lib/firstRun'
import { isNativeApp } from '../lib/platform'
import welcomePoster from '../assets/welcome-poster.png'

/**
 * Welcome screen — the Blood Request App poster shown whenever the native app
 * opens and the user is not signed in. The poster's baked-in "Get Started"
 * and "Sign In" controls have real buttons overlaid on top so they work.
 *
 * The poster artwork (841 × 1870) already matches a tall phone screen, so it
 * fills the whole display edge-to-edge with no cropping or upscaling. The top
 * of this poster is near-white, so the status-bar icons must stay dark.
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

  // Signed-in users never need the onboarding screen.
  if (isLoggedIn()) {
    return <Navigate to="/" replace />
  }

  const go = (path) => {
    markWelcomeSeen()
    navigate(path, { replace: true })
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white">
      <div
        className="absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          aspectRatio: '841 / 1870',
          height: '100dvh',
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
          style={{ left: '21.3%', top: '84.75%', width: '57.2%', height: '4.8%' }}
        />

        {/* Real hotspot over "Already have an account? Sign In" */}
        <button
          type="button"
          onClick={() => go('/hospital/login')}
          aria-label={t('welcome.signIn')}
          className="absolute touch-manipulation rounded-full transition active:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: '61.2%', top: '90%', width: '14%', height: '4.5%' }}
        />
      </div>
    </div>
  )
}
