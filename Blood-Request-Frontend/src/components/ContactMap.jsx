import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api'
import { useLanguage } from '../context/useLanguage'
import { OFFICE_CENTER, OFFICE_ZOOM, getGoogleMapsKey } from '../lib/mapProvider'

function MissingKeyNotice() {
  const { t } = useLanguage()
  return (
    <div className="flex w-full flex-col items-center gap-2 bg-slate-50 px-6 py-12 text-center dark:bg-slate-900">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {t('map.keyMissingTitle')}
      </p>
      <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
        {t('map.keyMissing')}
      </p>
    </div>
  )
}

function GoogleMapInner({ heightClass, apiKey }) {
  const { t } = useLanguage()
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'contact-gmap',
    googleMapsApiKey: apiKey,
  })

  if (loadError) {
    return <MissingKeyNotice />
  }

  if (!isLoaded) {
    return (
      <div className="flex w-full items-center justify-center gap-2 bg-slate-50 px-6 py-12 dark:bg-slate-900">
        <span className="text-sm text-slate-500">{t('map.googleLoading')}</span>
      </div>
    )
  }

  return (
    <GoogleMap
      mapContainerClassName={`w-full ${heightClass}`}
      center={OFFICE_CENTER}
      zoom={OFFICE_ZOOM}
    >
      <MarkerF position={OFFICE_CENTER} title={t('contact.mapTitle')} />
    </GoogleMap>
  )
}

export default function ContactMap({ heightClass = 'h-64' }) {
  const apiKey = getGoogleMapsKey()

  // Debug only: key value-a log panna matom, iruka/illaya mattum (Vite inject check).
  if (import.meta.env.DEV) {
    console.info('[map] google key present:', apiKey ? true : false)
  }

  // Key illana Google script-a load panna mudiyadhu — notice kaatuvom.
  if (!apiKey) {
    return <MissingKeyNotice />
  }

  return <GoogleMapInner heightClass={heightClass} apiKey={apiKey} />
}
