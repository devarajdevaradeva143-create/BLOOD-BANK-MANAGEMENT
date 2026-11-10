import { isNativeApp } from '../lib/platform'
import NativeLogin from './HospitalLogin.native'
import WebLogin from './HospitalLogin.web'

/**
 * Web (browser) keeps the legacy login page; the Capacitor app
 * gets the mobile-first redesigned page.
 */
export default function HospitalLogin(props) {
  return isNativeApp() ? <NativeLogin {...props} /> : <WebLogin {...props} />
}
