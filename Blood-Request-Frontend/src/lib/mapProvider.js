// Google-only map mode (OSM removed per product decision).
// Key illana fallback — Google script load panna mudiyadhu,
// so OSM-ku switch panna badhila clear notice kaatuvom.
const PROVIDER_KEY = 'tnbb-map-provider'

// Office location shown on the contact page (same as before).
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
  // OSM removed — provider always 'google'.
}

export default { storedMapProvider, storeMapProvider, getGoogleMapsKey }
