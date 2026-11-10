// Google-only map mode.
// If the key is missing we cannot load the Google script, so we show a clear
// notice instead of silently degrading to a different provider.
const PROVIDER_KEY = 'tnbb-map-provider'

// Office location shown on the contact page.
export const OFFICE_CENTER = { lat: 13.081, lng: 80.2694 }
export const OFFICE_ZOOM = 15

export function getGoogleMapsKey() {
  const raw = import.meta.env.VITE_GOOGLE_MAPS_KEY
  const key = String(raw ?? '').trim()
  return key.length > 0 ? key : ''
}

export function storedMapProvider() {
  return 'google'
}

export function storeMapProvider() {
  /* provider always 'google' */
}

export default { storedMapProvider, storeMapProvider, getGoogleMapsKey }
