import { Navigate, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { isLoggedIn } from '../lib/auth'
import { isWelcomeSeen, markWelcomeSeen } from '../lib/firstRun'
import welcomePoster from '../assets/welcome-poster.png'

/**
 * First-launch welcome screen — the Blood Request App poster shown ONCE per
 * fresh install (Android wipes app data on uninstall ⇒ shown again). The
 * poster's baked-in "Get Started" and "Sign In" controls have real buttons
 * overlaid on top so they actually work.
 *
 * Poster is 720 × 1080 (2:3) — hotspot offsets are percentages of the image.
 */
export default function WelcomePage() {
  const { t } = useLanguage()
  const navigate = useNavigate()

  // Already welcomed (or signed in) — never show this again.
  if (isWelcomeSeen()) {
    return <Navigate to={isLoggedIn() ? '/' : '/hospital/login'} replace />
  }

  const go = (path) => {
    markWelcomeSeen()
    navigate(path, { replace: true })
  }

  return (
    <div className="relative h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full overflow-x-hidden overflow-y-auto bg-white">
      <div
        className="absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          width: 'max(100vw, calc(100dvh * 720 / 1080))',
          aspectRatio: '720 / 1080',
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
          style={{ left: '21%', top: '83.5%', width: '58%', height: '6.7%' }}
        />

        {/* Real hotspot over "Already have an account? Sign In" */}
        <button
          type="button"
          onClick={() => go('/hospital/login')}
          aria-label={t('welcome.signIn')}
          className="absolute touch-manipulation rounded-full transition active:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700"
          style={{ left: '28%', top: '90%', width: '44%', height: '5%' }}
        />
      </div>
    </div>
  )
}
